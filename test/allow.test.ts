

import Allow from '../src/allow'

import Seneca from 'seneca'
import SenecaMsgTest from 'seneca-msg-test'

import AllowMessages from './allow.messages'



describe('allow', () => {

  test('happy', async () => {
    const seneca = Seneca({ legacy: false }).test().use(Allow)
    await seneca.ready()
  })

  test('messages', async () => {
    const seneca = Seneca({ legacy: false }).test().use(Allow)
    await (SenecaMsgTest(seneca, AllowMessages)())
  })


  test('allow', async () => {
    const seneca = Seneca({ legacy: false })
      .test()
      .use(Allow, {
        check: [
          { a: 1 },
          { b: 2, c: 3 }
        ]
      })
    await seneca.ready()

    const allowed = seneca.export('Allow/allowed')
    expect('' + allowed).toEqual(`
a=1 -> <true>
b=2, c=3 -> <true>`.trim())

    const check = seneca.export('Allow/check')

    expect(check(allowed, { a: 1 }, {})).toBe(true)
    expect(check(allowed, { a: 2 }, {})).toBe(false)
    expect(check(allowed, { b: 2, c: 3 }, {})).toBe(true)
    expect(check(allowed, { b: 2, c: 4 }, {})).toBe(false)
    expect(check(allowed, { a: 1, b: 2, c: 4 }, {})).toBe(true)

  })


  test('wrap', async () => {
    const seneca = Seneca({ legacy: false, log: 'silent' })
      // .test() 
      .use(Allow, {
        check: [
          { a: 1 },
          { b: 2, c: 3 }
        ],
        wrap: [
          { x: 1 },
          { y: 2 },
        ]
      })
      .message('x:1', async (m: any) => ({ k: 11, a: m.a, b: m.b, c: m.c, }))
      .message('y:2', async (m: any) => ({ k: 22, a: m.a, b: m.b, c: m.c, }))
      .message('z:3', async (m: any) => ({ k: 33, a: m.a, b: m.b, c: m.c, }))
    await seneca.ready()

    // console.log(seneca.find('x:1'))


    expect(await seneca.post('x:1,a:1')).toEqual({ k: 11, a: 1 })
    await expect(seneca.post('x:1,a:2')).rejects.toMatchObject({ code: 'not_allowed' })

    expect(await seneca.post('y:2,a:1')).toEqual({ k: 22, a: 1 })
    expect(await seneca.post('y:2,b:2,c:3'))
      .toEqual({ k: 22, b: 2, c: 3, a: undefined })

    expect(await seneca.post('z:3,a:1')).toEqual({ k: 33, a: 1 })
    expect(await seneca.post('z:3,a:2')).toEqual({ k: 33, a: 2 })

  })


  test('wrap-path', async () => {
    const seneca = Seneca({ legacy: false, log: 'silent' })
      // .test()
      .use(Allow, {
        check: [
          '"a.b":1,"c.d.e":2',
        ],
        wrap: [
          'x:1',
        ]
      })
      .message('x:1', async (m: any) => ({ k: 11, a: m.a, c: m.c, }))
      .message('y:2', async (m: any) => ({ k: 22, a: m.a, c: m.c, }))
    await seneca.ready()

    expect(await seneca.post('x:1,a:{b:1},c:{d:{e:2}}'))
      .toEqual({ k: 11, a: { b: 1 }, c: { d: { e: 2 } } })
    await expect(seneca.post('x:1,a:{b:1},c:{d:{e:3}}'))
      .rejects.toMatchObject({ code: 'not_allowed' })

    expect(await seneca.post('y:2,a:{b:1},c:{d:{e:2}}'))
      .toEqual({ k: 22, a: { b: 1 }, c: { d: { e: 2 } } })
    expect(await seneca.post('y:2,a:{b:1},c:{d:{e:3}}'))
      .toEqual({ k: 22, a: { b: 1 }, c: { d: { e: 3 } } })
  })


  test('wrap-custom', async () => {
    const seneca = Seneca({ legacy: false, log: 'silent' })
      // .test()
      .use(Allow, {
        check: [
          '"a.b":1,"c.d.e":2,"custom$.foo":9',
        ],
        wrap: [
          'x:1',
        ]
      })
      .message('x:1', async (m: any) => ({ k: 11, a: m.a, c: m.c, }))
      .message('y:2', async (m: any) => ({ k: 22, a: m.a, c: m.c, }))
    await seneca.ready()


    let delegate = seneca.delegate({}, { custom: { foo: 9 } })

    expect(await delegate.post('x:1,a:{b:1},c:{d:{e:2}}'))
      .toEqual({ k: 11, a: { b: 1 }, c: { d: { e: 2 } } })

    await expect(delegate.post('x:1,a:{b:1},c:{d:{e:3}}'))
      .rejects.toMatchObject({ code: 'not_allowed' })

    await expect(seneca.post('x:1,a:{b:1},c:{d:{e:2}}'))
      .rejects.toMatchObject({ code: 'not_allowed' })
    await expect(seneca.post('x:1,a:{b:1},c:{d:{e:3}}'))
      .rejects.toMatchObject({ code: 'not_allowed' })

    let denied = seneca.delegate({}, { custom: { foo: 8 } })
    await expect(denied.post('x:1,a:{b:1},c:{d:{e:2}}', { custom$: { foo: 9 } }))
      .rejects.toMatchObject({ code: 'not_allowed' })



    expect(await delegate.post('y:2,a:{b:1},c:{d:{e:2}}'))
      .toEqual({ k: 22, a: { b: 1 }, c: { d: { e: 2 } } })
    expect(await delegate.post('y:2,a:{b:1},c:{d:{e:3}}'))
      .toEqual({ k: 22, a: { b: 1 }, c: { d: { e: 3 } } })
  })


  test('present', async () => {
    const seneca = Seneca({ legacy: false, log: 'silent' })
      .use(Allow, {
        check: [
          'role:user,"custom$.principal":*',
          'role:post,tags:*',
          'role:note,owner:alice',
          'role:note,group:"a*"',
        ],
        wrap: [
          'role:user',
          'role:post',
          'role:note',
        ]
      })
      .message('role:user', async (m: any) => ({ k: 'user' }))
      .message('role:post', async (m: any) => ({ k: 'post' }))
      .message('role:note', async (m: any) => ({ k: 'note' }))
    await seneca.ready()

    // An object or an array is present, so a '*' check matches it.
    let principal = seneca.delegate({}, { custom: { principal: { id: 'p1' } } })
    expect(await principal.post('role:user')).toEqual({ k: 'user' })
    await expect(seneca.post('role:user'))
      .rejects.toMatchObject({ code: 'not_allowed' })

    expect(await seneca.post('role:post', { tags: ['a', 'b'] }))
      .toEqual({ k: 'post' })
    expect(await seneca.post('role:post', { tags: [] }))
      .toEqual({ k: 'post' })
    expect(await seneca.post('role:post', { tags: 'a' }))
      .toEqual({ k: 'post' })
    await expect(seneca.post('role:post'))
      .rejects.toMatchObject({ code: 'not_allowed' })
    await expect(seneca.post('role:post', { tags: null }))
      .rejects.toMatchObject({ code: 'not_allowed' })

    // An exact value or a glob matches only a string, a number or a
    // boolean, never an object or an array.
    expect(await seneca.post('role:note', { owner: 'alice' }))
      .toEqual({ k: 'note' })
    await expect(seneca.post('role:note', { owner: { name: 'alice' } }))
      .rejects.toMatchObject({ code: 'not_allowed' })
    expect(await seneca.post('role:note', { group: 'admin' }))
      .toEqual({ k: 'note' })
    await expect(seneca.post('role:note', { group: ['admin'] }))
      .rejects.toMatchObject({ code: 'not_allowed' })

    const allowed = seneca.export('Allow/allowed')
    const check = seneca.export('Allow/check')
    expect(check(allowed, { role: 'post', tags: { a: 1 } }, {})).toBe(true)
    expect(check(allowed, { role: 'note', owner: ['alice'] }, {})).toBe(false)
  })


  test('present-only-under-star', async () => {
    // A glob or an exact value never allows an object or an array, even
    // one that would match the text that stands for it.
    const seneca = Seneca({ legacy: false, log: 'silent' })
      .use(Allow, {
        check: [
          'role:note,group:"?*"',
          'role:note,kind:"*present"',
          'role:note,label:""',
          'role:note,tag:*,owner:alice',
        ],
        wrap: ['role:note']
      })
      .message('role:note', async (m: any) => ({ k: 'note' }))
    await seneca.ready()

    expect(await seneca.post('role:note', { group: 'admin' }))
      .toEqual({ k: 'note' })
    await expect(seneca.post('role:note', { group: {} }))
      .rejects.toMatchObject({ code: 'not_allowed' })
    await expect(seneca.post('role:note', { group: ['admin'] }))
      .rejects.toMatchObject({ code: 'not_allowed' })

    expect(await seneca.post('role:note', { kind: 'is-present' }))
      .toEqual({ k: 'note' })
    await expect(seneca.post('role:note', { kind: { a: 1 } }))
      .rejects.toMatchObject({ code: 'not_allowed' })

    expect(await seneca.post('role:note', { label: '' }))
      .toEqual({ k: 'note' })
    await expect(seneca.post('role:note', { label: [] }))
      .rejects.toMatchObject({ code: 'not_allowed' })

    // An object under '*' with every other value matching, and not
    // otherwise.
    expect(await seneca.post('role:note', { tag: ['a'], owner: 'alice' }))
      .toEqual({ k: 'note' })
    await expect(seneca.post('role:note', { tag: ['a'], owner: 'bob' }))
      .rejects.toMatchObject({ code: 'not_allowed' })
    await expect(seneca.post('role:note', { tag: ['a'], owner: { n: 'alice' } }))
      .rejects.toMatchObject({ code: 'not_allowed' })
  })


  test('debug', async () => {
    const seneca = Seneca({ legacy: false })
      .test()
      .quiet()
      .use(Allow, {
        debug: true,
        check: [
          { a: 1 },
        ],
        wrap: [
          { x: 1 },
        ]
      })
      .message('x:1', async (m: any) => ({ k: 11, a: m.a, b: m.b, c: m.c, }))

    await seneca.ready()

    expect(await seneca.post('x:1,a:1')).toEqual({ k: 11, a: 1 })
    await expect(seneca.post('x:1,a:2')).rejects.toMatchObject({ code: 'not_allowed' })
  })

})

