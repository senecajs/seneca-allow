"use strict";
/* Copyright © 2021-2023 Richard Rodger, MIT License. */
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const hoek_1 = __importDefault(require("@hapi/hoek"));
// Default options.
const defaults = {
    check: [],
    wrap: [],
    debug: false,
};
// The text that stands in the subject for a value that is an object or an
// array. Seneca's router matches a check only to a string, a number or a
// boolean, so such a value, a principal object for one, would match no
// check, not even '*'. Put in as this text, it is present to the router,
// and check() then allows it only under a check that has '*' there.
const PRESENT = '\u0000seneca-allow:present';
function Allow(options) {
    const seneca = this;
    const Patrun = seneca.util.Patrun;
    const Jsonic = seneca.util.Jsonic;
    const allowed = new Patrun({ gex: true });
    // The same checks, each with itself as its data, to tell which checks a
    // call that has an object or an array value matches.
    const checks = new Patrun({ gex: true });
    let checkpats = options.check;
    let keypaths = [];
    for (let i = 0; i < checkpats.length; i++) {
        let pat = Jsonic(checkpats[i]);
        allowed.add(pat, true);
        checks.add(pat, pat);
        keypaths = keypaths.concat(Object.keys(pat));
    }
    let wraps = options.wrap;
    if (options.debug) {
        console.log('ALLOW-CHECK');
        console.dir(checkpats, { depth: null });
        console.log('ALLOW-KEYPATHS');
        console.dir(keypaths, { depth: null });
        console.log('ALLOW-WRAPS');
        console.dir(wraps, { depth: null });
        console.log('ALLOW-PATRUN');
        console.log(allowed.toString());
    }
    for (let i = 0; i < wraps.length; i++) {
        let wrap = Jsonic(wraps[i]);
        seneca.wrap(wrap, allowCheck);
    }
    function allowCheck(msg, done, meta) {
        let pass = check(allowed, msg, meta);
        if (pass) {
            return this.prior(msg, done);
        }
        else {
            if (options.debug) {
                console.log('ALLOW-NOT', meta, msg);
            }
            return seneca.fail('not_allowed');
        }
    }
    function check(allowed, msg, meta) {
        let candidate = {};
        // The key paths whose value is an object or an array.
        let objects = [];
        for (let keypath of keypaths) {
            let value = keypath.startsWith('custom$.') ?
                hoek_1.default.reach(meta.custom, keypath.substring(8)) :
                hoek_1.default.reach(msg, keypath);
            if (null != value && 'object' === typeof value) {
                candidate[keypath] = PRESENT;
                objects.push(keypath);
            }
            else {
                candidate[keypath] = value;
            }
        }
        // An object or an array is allowed only under a check that has '*'
        // there, or nothing: never by an exact value or a glob, even one that
        // matches the text PRESENT, such as '?*'.
        let result = 0 === objects.length ? allowed.find(candidate) :
            checks.find(candidate, false, true).some((pat) => objects.every((keypath) => undefined === pat[keypath] || '*' === pat[keypath]));
        if (options.debug) {
            console.log('ALLOW-CANDIDATE', candidate, result, meta, msg);
        }
        return !!result;
    }
    return {
        exports: {
            check,
            allowed
        }
    };
}
Object.assign(Allow, { defaults });
// Prevent name mangling
Object.defineProperty(Allow, 'name', { value: 'Allow' });
exports.default = Allow;
if ('undefined' !== typeof module) {
    module.exports = Allow;
}
//# sourceMappingURL=allow.js.map