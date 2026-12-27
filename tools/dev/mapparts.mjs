// mapparts.mjs [stage ...]: what one picture of the ship map spends its time on, part by part
import { createRequire } from 'module';
const require = createRequire('/opt/node22/lib/node_modules/');
const { chromium } = require('playwright');
const b = await chromium.launch({
  executablePath: '/usr/bin/google-chrome',
  args: ['--no-sandbox', '--disable-gpu'],
  proxy: { server: process.env.HTTPS_PROXY, bypass: '127.0.0.1,localhost' },
});
const ctx = await b.newContext({
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 3,
    hasTouch: true,
    isMobile: true,
  }),
  p = await ctx.newPage();
p.on('pageerror', e => console.log('PAGE ERROR', e.message));
await p.goto('http://127.0.0.1:8123/longfire/index.html');
await p.waitForTimeout(1200);
await p.evaluate(() => {
  LF.app.tune = () => {};
  LF.tale.due = () => [];
  LF.tale.end();
  LF.app.placing = false;
  const S = LF.app.S;
  S.auto = true;
  for (const h of LF.halls) S.choices[h.id] = 'settle';
  window.T = {};
  const wrap = (o, k, name) => {
    const f = o[k];
    if (!f) {
      console.log('no', k);
      return;
    }
    o[k] = function (...a) {
      const c = LF.sail.c,
        t = performance.now(),
        r = f.apply(this, a);
      c.getImageData(0, 0, 1, 1);
      (T[name] ??= []).push(performance.now() - t);
      return r;
    };
  };
  for (const k of [
    'water',
    'course',
    'landmarks',
    'cairn',
    'names',
    'vessel',
    'foam',
    'wolf',
    'fly',
    'clouds',
    'edges',
    'draw',
  ])
    wrap(LF.sail, k, k);
});
for (const n of process.argv.slice(2).map(Number)) {
  await p.evaluate(n => {
    const A = LF.app,
      S = A.S,
      G = LF.game;
    LF.ui.notes.length = 0;
    for (const id of LF.heroOrder) if (n > 60 && !S.heroes[id]) G.verse(S, id, 3);
    S.best = S.runBest = n;
    S.stage = n;
    S.tally.clears = 50;
    S.fire = 1;
    G.autoBoard(S);
    A.enter(true);
    A.changed();
    LF.sail.warm(n);
  }, n);
  await p.waitForTimeout(2500);
  await p.evaluate(() => {
    LF.sail.voyage ? 0 : 0;
    document.querySelector('#where')?.click();
  });
  await p.waitForTimeout(1500);
  const on = await p.evaluate(() => {
    if (!LF.sail.open) {
      const k = Object.getOwnPropertyNames(LF.sail).filter(q => typeof LF.sail[q] === 'function');
      return k.join(' ');
    }
    return LF.sail.phase;
  });
  await p.evaluate(() => {
    for (const k in T) delete T[k];
  });
  await p.waitForTimeout(2500);
  console.log(
    'stage',
    n,
    on,
    await p.evaluate(() => {
      const d = T.draw?.length || 1;
      return Object.entries(T)
        .map(([k, l]) => [k, l.reduce((a, b) => a + b, 0) / d, l.length / d])
        .sort((a, b) => b[1] - a[1])
        .map(([k, t, m]) => `${k} ${t.toFixed(1)}${m > 1.2 ? ' (' + m.toFixed(0) + ')' : ''}`)
        .join('  ');
    }),
  );
  await p.evaluate(() => {
    if (LF.sail.open) LF.sail.leave();
  });
  await p.waitForTimeout(500);
}
await b.close();
