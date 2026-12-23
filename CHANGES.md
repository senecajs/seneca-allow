# Changes

## 2.0.0 2026-11-21

First entry of this change log. Earlier versions are on npm and in the
git history.

* Seneca 4: the peer dependency is `seneca` `^4.0.0` (was `>=3`).
  Seneca 3 users stay on `@seneca/allow@1`.
* Node.js 24 or later (`engines.node` `>=24`).
* The peer dependency `seneca-promisify` is removed. Seneca 4 has
  promises built in and deprecates the promisify plugin (D4). Do not
  load it.
* Fixed the entry point. 1.0.0 named `dist/Allow.js` and
  `dist/Allow.d.ts` as `main` and `types` but shipped `dist/allow.js`,
  so `require('@seneca/allow')` failed on case-sensitive file systems
  such as Linux. `main` and `types` now name `dist/allow.js` and
  `dist/allow.d.ts`, and the build output in `dist/` is committed.
* A `*` check matches a value that is an object or an array, as with
  Seneca 3. Seneca 4's router matches a pattern only to a string, a
  number or a boolean, so a check such as
  `role:user,"custom$.principal":*` denied every call whose principal was
  an object. Such a value now counts as present: a `*` check matches it,
  and an exact value or a glob does not.
* A check whose own value is a list, such as `ids:[1,2]`, makes the
  plugin fail to load, which stops Seneca. With Seneca 3 it matched the
  text `1,2`.
* Tests run on the Node.js test runner (`node:test`) with
  `node:assert/strict` instead of jest 29. They stay in TypeScript:
  `npm test` compiles them with `src/` into `dist-test/` (`tsc -p test`,
  ignored by git) and runs them. The 9 tests and their checks are the
  same. `toEqual` is `deepEqual`, which also checks keys whose value is
  `undefined` and null prototypes, so the expected results now list
  them. A denied call is checked with `assert.rejects` and the code
  `not_allowed`. `npm test` prints a coverage report of `src/`, as jest
  did, with no threshold. jest, `@types/jest`, esbuild, esbuild-jest,
  `jest.config.js` and the `test-watch` script are removed. The
  repository has an `.nvmrc` that selects Node.js 24.
* The values of a check keep their type, as pattern values do on Seneca 4.
  A check `level:1` allows a call with the number `1`, and denies one with
  the string `'1'`, which Seneca 3 allowed. Write `level:"1"` to allow the
  string. Look for checks with a number, `true` or `false` where the value
  comes from text, such as a header or a token claim. A glob matches only
  strings, and a check with a `null` value makes the plugin fail to load.
