// node play.mjs url outprefix W H "script.js"  : runs the page, executes async steps, saves pictures
import { createRequire } from 'module';
import fs from 'fs';
const require = createRequire('/opt/node22/lib/node_modules/');
const { chromium } = require('playwright');
const [, , url, out, w = '390', h = '760', script] = process.argv;
const b = await chromium.launch({
  executablePath: '/usr/bin/google-chrome',
  args: ['--no-sandbox', '--disable-gpu'],
  proxy: { server: process.env.HTTPS_PROXY, bypass: '127.0.0.1,localhost' },
});
const ctx = await b.newContext({
  viewport: { width: +w, height: +h },
  deviceScaleFactor: 2,
  hasTouch: true,
  isMobile: true,
});
const p = await ctx.newPage();
let errs = 0;
p.on('console', m => {
  if (['error', 'warning'].includes(m.type()) && !/404/.test(m.text()))
    console.log('[console]', m.type(), m.text().slice(0, 300));
});
p.on('pageerror', e => {
  if (errs++ < 6) console.log('[pageerror]', String(e.stack || e).slice(0, 700));
});
await p.goto(url);
let n = 0;
const shot = async name => {
  await p.screenshot({ path: `${out}-${name ?? n++}.png` });
};
const wait = ms => p.waitForTimeout(ms);
await new Function('p', 'shot', 'wait', 'ctx', 'return (async()=>{' + fs.readFileSync(script, 'utf8') + '})()')(
  p,
  shot,
  wait,
  ctx,
);
await b.close();
