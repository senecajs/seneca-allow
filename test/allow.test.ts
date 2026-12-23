
import { describe, test } from 'node:test'
import assert from 'node:assert/strict'

import Allow from '../src/allow'

import Seneca from 'seneca'
import SenecaMsgTest from 'seneca-msg-test'

import AllowMessages from './allow.messages'


// The values Seneca parses from a pattern string, such as a:{b:1} in
// 'x:1,a:{b:1}', are objects with a null prototype.
function np(obj: any) {
  return Object.assign(Object.create(null), obj)
}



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
    assert.equal('' + allowed, `
a=1 -> <true>
b=2, c=3 -> <true>`.trim())

    const check = seneca.export('Allow/check')

    assert.equal(check(allowed, { a: 1 }, {}), true)
    assert.equal(check(allowed, { a: 2 }, {}), false)
    assert.equal(check(allowed, { b: 2, c: 3 }, {}), true)
    assert.equal(check(allowed, { b: 2, c: 4 }, {}), false)
    assert.equal(check(allowed, { a: 1, b: 2, c: 4 }, {}), true)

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


    assert.deepEqual(await seneca.post('x:1,a:1'),
      { k: 11, a: 1, b: undefined, c: undefined })
    await assert.rejects(seneca.post('x:1,a:2'), { code: 'not_allowed' })

    assert.deepEqual(await seneca.post('y:2,a:1'),
      { k: 22, a: 1, b: undefined, c: undefined })
    assert.deepEqual(await seneca.post('y:2,b:2,c:3'),
      { k: 22, b: 2, c: 3, a: undefined })

    assert.deepEqual(await seneca.post('z:3,a:1'),
      { k: 33, a: 1, b: undefined, c: undefined })
    assert.deepEqual(await seneca.post('z:3,a:2'),
      { k: 33, a: 2, b: undefined, c: undefined })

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

    assert.deepEqual(await seneca.post('x:1,a:{b:1},c:{d:{e:2}}'),
      { k: 11, a: np({ b: 1 }), c: np({ d: np({ e: 2 }) }) })
    await assert.rejects(seneca.post('x:1,a:{b:1},c:{d:{e:3}}'),
      { code: 'not_allowed' })

    assert.deepEqual(await seneca.post('y:2,a:{b:1},c:{d:{e:2}}'),
      { k: 22, a: np({ b: 1 }), c: np({ d: np({ e: 2 }) }) })
    assert.deepEqual(await seneca.post('y:2,a:{b:1},c:{d:{e:3}}'),
      { k: 22, a: np({ b: 1 }), c: np({ d: np({ e: 3 }) }) })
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

    assert.deepEqual(await delegate.post('x:1,a:{b:1},c:{d:{e:2}}'),
      { k: 11, a: np({ b: 1 }), c: np({ d: np({ e: 2 }) }) })

    await assert.rejects(delegate.post('x:1,a:{b:1},c:{d:{e:3}}'),
      { code: 'not_allowed' })

    await assert.rejects(seneca.post('x:1,a:{b:1},c:{d:{e:2}}'),
      { code: 'not_allowed' })
    await assert.rejects(seneca.post('x:1,a:{b:1},c:{d:{e:3}}'),
      { code: 'not_allowed' })

    let denied = seneca.delegate({}, { custom: { foo: 8 } })
    await assert.rejects(denied.post('x:1,a:{b:1},c:{d:{e:2}}', { custom$: { foo: 9 } }),
      { code: 'not_allowed' })



    assert.deepEqual(await delegate.post('y:2,a:{b:1},c:{d:{e:2}}'),
      { k: 22, a: np({ b: 1 }), c: np({ d: np({ e: 2 }) }) })
    assert.deepEqual(await delegate.post('y:2,a:{b:1},c:{d:{e:3}}'),
      { k: 22, a: np({ b: 1 }), c: np({ d: np({ e: 3 }) }) })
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
    assert.deepEqual(await principal.post('role:user'), { k: 'user' })
    await assert.rejects(seneca.post('role:user'),
      { code: 'not_allowed' })

    assert.deepEqual(await seneca.post('role:post', { tags: ['a', 'b'] }),
      { k: 'post' })
    assert.deepEqual(await seneca.post('role:post', { tags: [] }),
      { k: 'post' })
    assert.deepEqual(await seneca.post('role:post', { tags: 'a' }),
      { k: 'post' })
    await assert.rejects(seneca.post('role:post'),
      { code: 'not_allowed' })
    await assert.rejects(seneca.post('role:post', { tags: null }),
      { code: 'not_allowed' })

    // An exact value or a glob matches only a string, a number or a
    // boolean, never an object or an array.
    assert.deepEqual(await seneca.post('role:note', { owner: 'alice' }),
      { k: 'note' })
    await assert.rejects(seneca.post('role:note', { owner: { name: 'alice' } }),
      { code: 'not_allowed' })
    assert.deepEqual(await seneca.post('role:note', { group: 'admin' }),
      { k: 'note' })
    await assert.rejects(seneca.post('role:note', { group: ['admin'] }),
      { code: 'not_allowed' })

    const allowed = seneca.export('Allow/allowed')
    const check = seneca.export('Allow/check')
    assert.equal(check(allowed, { role: 'post', tags: { a: 1 } }, {}), true)
    assert.equal(check(allowed, { role: 'note', owner: ['alice'] }, {}), false)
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

    assert.deepEqual(await seneca.post('role:note', { group: 'admin' }),
      { k: 'note' })
    await assert.rejects(seneca.post('role:note', { group: {} }),
      { code: 'not_allowed' })
    await assert.rejects(seneca.post('role:note', { group: ['admin'] }),
      { code: 'not_allowed' })

    assert.deepEqual(await seneca.post('role:note', { kind: 'is-present' }),
      { k: 'note' })
    await assert.rejects(seneca.post('role:note', { kind: { a: 1 } }),
      { code: 'not_allowed' })

    assert.deepEqual(await seneca.post('role:note', { label: '' }),
      { k: 'note' })
    await assert.rejects(seneca.post('role:note', { label: [] }),
      { code: 'not_allowed' })

    // An object under '*' with every other value matching, and not
    // otherwise.
    assert.deepEqual(await seneca.post('role:note', { tag: ['a'], owner: 'alice' }),
      { k: 'note' })
    await assert.rejects(seneca.post('role:note', { tag: ['a'], owner: 'bob' }),
      { code: 'not_allowed' })
    await assert.rejects(seneca.post('role:note', { tag: ['a'], owner: { n: 'alice' } }),
      { code: 'not_allowed' })
  })


  test('typed-values', async () => {
    // A value of a check keeps its type, and a glob matches only strings.
    const seneca = Seneca({ legacy: false, log: 'silent' })
      .use(Allow, {
        check: ['role:a,level:1', 'role:b,level:"1"', 'role:c,level:1*'],
        wrap: ['role:*,x:1']
      })
      .message('role:a,x:1', async () => ({ k: 'a' }))
      .message('role:b,x:1', async () => ({ k: 'b' }))
      .message('role:c,x:1', async () => ({ k: 'c' }))
    await seneca.ready()

    const denied = { code: 'not_allowed' }
    assert.deepEqual(await seneca.post('role:a,x:1', { level: 1 }), { k: 'a' })
    await assert.rejects(seneca.post('role:a,x:1', { level: '1' }), denied)

    assert.deepEqual(await seneca.post('role:b,x:1', { level: '1' }), { k: 'b' })
    await assert.rejects(seneca.post('role:b,x:1', { level: 1 }), denied)

    assert.deepEqual(await seneca.post('role:c,x:1', { level: '12' }), { k: 'c' })
    await assert.rejects(seneca.post('role:c,x:1', { level: 12 }), denied)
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

    assert.deepEqual(await seneca.post('x:1,a:1'),
      { k: 11, a: 1, b: undefined, c: undefined })
    await assert.rejects(seneca.post('x:1,a:2'), { code: 'not_allowed' })
  })

})
