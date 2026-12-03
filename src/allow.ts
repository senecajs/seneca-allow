/* Copyright © 2021-2023 Richard Rodger, MIT License. */


import Hoek from '@hapi/hoek'



type Options = {
  debug: boolean
  check: any[],
  wrap: any[],
}

// Default options.
const defaults = {
  check: [],
  wrap: [],
  debug: false,
}


export type AllowOptions = Partial<Options>


// The text that stands in the subject for a value that is an object or an
// array. Seneca's router matches a check only to a string, a number or a
// boolean, so such a value, a principal object for one, would match no
// check, not even '*'. Put in as this text, it is present to the router,
// and check() then allows it only under a check that has '*' there.
const PRESENT = '\u0000seneca-allow:present'



function Allow(this: any, options: any) {
  const seneca: any = this
  const Patrun = seneca.util.Patrun
  const Jsonic = seneca.util.Jsonic
  const allowed = new Patrun({ gex: true })

  // The same checks, each with itself as its data, to tell which checks a
  // call that has an object or an array value matches.
  const checks = new Patrun({ gex: true })

  let checkpats: any[] = options.check
  let keypaths: string[] = []
  for (let i = 0; i < checkpats.length; i++) {
    let pat = Jsonic(checkpats[i])
    allowed.add(pat, true)
    checks.add(pat, pat)
    keypaths = keypaths.concat(Object.keys(pat))
  }

  let wraps: any[] = options.wrap

  if (options.debug) {
    console.log('ALLOW-CHECK')
    console.dir(checkpats, { depth: null })
    console.log('ALLOW-KEYPATHS')
    console.dir(keypaths, { depth: null })
    console.log('ALLOW-WRAPS')
    console.dir(wraps, { depth: null })
    console.log('ALLOW-PATRUN')
    console.log(allowed.toString())
  }

  for (let i = 0; i < wraps.length; i++) {
    let wrap = Jsonic(wraps[i])
    seneca.wrap(wrap, allowCheck)
  }

  function allowCheck(this: any, msg: any, done: any, meta: any) {
    let pass = check(allowed, msg, meta)
    if (pass) {
      return this.prior(msg, done)
    }
    else {
      if (options.debug) {
        console.log('ALLOW-NOT', meta, msg)
      }
      return seneca.fail('not_allowed')
    }
  }


  function check(allowed: typeof Patrun, msg: any, meta: any): boolean {
    let candidate: any = {}

    // The key paths whose value is an object or an array.
    let objects: string[] = []

    for (let keypath of keypaths) {
      let value = keypath.startsWith('custom$.') ?
        Hoek.reach(meta.custom, keypath.substring(8)) :
        Hoek.reach(msg, keypath)
      if (null != value && 'object' === typeof value) {
        candidate[keypath] = PRESENT
        objects.push(keypath)
      }
      else {
        candidate[keypath] = value
      }
    }

    // An object or an array is allowed only under a check that has '*'
    // there, or nothing: never by an exact value or a glob, even one that
    // matches the text PRESENT, such as '?*'.
    let result = 0 === objects.length ? allowed.find(candidate) :
      checks.find(candidate, false, true).some((pat: any) =>
        objects.every((keypath) =>
          undefined === pat[keypath] || '*' === pat[keypath]))
    if (options.debug) {
      console.log('ALLOW-CANDIDATE', candidate, result, meta, msg)
    }
    return !!result
  }


  return {
    exports: {
      check,
      allowed
    }
  }
}



Object.assign(Allow, { defaults })

// Prevent name mangling
Object.defineProperty(Allow, 'name', { value: 'Allow' })

export default Allow

if ('undefined' !== typeof module) {
  module.exports = Allow
}
