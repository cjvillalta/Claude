/* memory.mjs 1 60 160 200: how much room the pictures and canvases take once they are unpacked, at a few stages and then on the ship map. Counts what is still there after a clean-up */
import { open, quiet, stand } from './browser.mjs';

const watch = () => {
  const seen = (window.seen = []),
    Real = window.Image,
    make = document.createElement.bind(document);
  window.Image = function (...a) {
    const i = new Real(...a);
    seen.push(new WeakRef(i));
    return i;
  };
  window.Image.prototype = Real.prototype;
  document.createElement = (tag, ...a) => {
    const e = make(tag, ...a);
    if (tag === 'canvas') seen.push(new WeakRef(e));
    return e;
  };
};
const g = await open({ dots: 3, early: watch, flags: ['--js-flags=--expose-gc'] }),
  { page } = g;
const count = () =>
  page.evaluate(async () => {
    for (let i = 0; i < 4; i++) {
      gc();
      await new Promise(r => setTimeout(r, 60));
    }
    const by = {},
      add = (k, w, h) => (by[k] = (by[k] || 0) + (w * h * 4) / 1048576);
    for (const e of seen.map(q => q.deref()).filter(Boolean))
      if (e instanceof HTMLCanvasElement) add('canvases', e.width, e.height);
      else if (e.naturalWidth) add(e.src.match(/assets\/(\w+)\//)?.[1] || 'other', e.naturalWidth, e.naturalHeight);
    for (const c of document.querySelectorAll('canvas')) add('on the page', c.width, c.height);
    const mb = n => Math.round(n) + ' MB',
      all = Object.values(by).reduce((a, b) => a + b);
    return `${mb(all)}: ${Object.entries(by)
      .sort((a, b) => b[1] - a[1])
      .map(([k, n]) => `${k} ${mb(n)}`)
      .join(', ')}`;
  });
await quiet(page);
for (const n of process.argv.slice(2).map(Number)) {
  await stand(page, n, n > 60 ? 12 : 0);
  await page.waitForTimeout(3500);
  console.log(`stage ${n}: ${await count()}`);
}
await page.evaluate(() => document.querySelector('#where').click());
await page.waitForTimeout(2500);
console.log(`on the ship map: ${await count()}`);
process.exit((await g.close()) ? 1 : 0);
