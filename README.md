![Seneca](http://senecajs.org/files/assets/seneca-logo.png)
> A [Seneca.js](http://senecajs.org) plugin

# @seneca/allow

[![npm version](https://img.shields.io/npm/v/@seneca/allow.svg)](https://npmjs.com/package/@seneca/allow)
[![build](https://github.com/senecajs/seneca-allow/actions/workflows/build.yml/badge.svg)](https://github.com/senecajs/seneca-allow/actions/workflows/build.yml)
[![Known Vulnerabilities](https://snyk.io/test/github/senecajs/seneca-allow/badge.svg)](https://snyk.io/test/github/senecajs/seneca-allow)

| ![Voxgig](https://www.voxgig.com/res/img/vgt01r.png) | This open source module is sponsored and supported by [Voxgig](https://www.voxgig.com). |
|---|---|

## Install

```sh
npm install @seneca/allow
```

## Quick Example

```js
require('seneca')()
  .use('@seneca/allow')
```

## More Examples

See [test/](test/) for more usage examples.

## Checks

The `check` option lists the patterns of the calls that are allowed, and
the `wrap` option the actions that are checked. A key of a check may be a
path into the message, such as `"a.b"`, or into the call's custom data,
such as `"custom$.principal.group"`.

A value of `*` asks only that the call has a value there: a string, a
number, a boolean, an object or an array. An exact value matches only the
same value of the same type: `level:1` allows the number `1` and not the
string `'1'`, which `level:"1"` allows. A glob, such as `team*`, matches
only strings. A check whose own value is an object or a list, or is
`null`, makes the plugin fail to load, which stops Seneca.

## Motivation

A [Seneca.js](http://senecajs.org) plugin.

## Support

If you're using this module and need help, you can:

- Post a [github issue](https://github.com/senecajs/seneca-allow/issues)
- Tweet to [@senecajs](http://twitter.com/senecajs)
- Ask on the [Gitter](https://gitter.im/senecajs/seneca)

## API

<!--START:options-->


## Options

* `check` : array
* `wrap` : array
* `debug` : boolean <i><small>false</small></i>


<!--END:options-->

<!--START:action-list-->


## Action Patterns



<!--END:action-list-->

## Contributing

The [Senecajs org](https://github.com/senecajs/) encourages open participation. If you feel you can help in any way, be it with documentation, examples, extra testing, or new features please get in touch.

### Running tests

The tests run on the Node.js test runner (`node:test`) with
`node:assert/strict`, on Node.js 24 or later (`.nvmrc` selects 24):

```sh
npm install
npm test
```

The tests are TypeScript. `npm test` compiles them with `src/` into
`dist-test/` with `tsc -p test`, runs them and prints a coverage report
of `src/`. Run the tests whose names match a pattern with
`TEST_PATTERN='wrap' npm run test-some`.

## Background

Part of the [Senecajs org](https://github.com/senecajs/).
