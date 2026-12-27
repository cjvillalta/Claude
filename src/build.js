/* build.js: which build this is. tools/build.mjs writes another copy of this file for the phones.
   pace: 'fast' lets a tester see the whole first hall in about twenty minutes. The stores get 'full'.
   sales: hero sales, one switch for all of them. In the browser the shop is only for show and nothing is charged. */
globalThis.LF = globalThis.LF || {};
LF.build = { version: '0.9.0', kind: 'browser', pace: 'fast', sales: true };
