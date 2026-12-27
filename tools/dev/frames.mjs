// frames.mjs [stage ...]: how long the code of one picture takes on a processor four times slower than this one (update and draw, without the graphics chip's part)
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
  p = await ctx.newPage(),
  c = await ctx.newCDPSession(p);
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
  window.T = { u: [], d: [] };
  const wrap = (o, k, l) => {
    const f = o[k];
    o[k] = function (...a) {
      const t = performance.now(),
        r = f.apply(this, a);
      l.push(performance.now() - t);
      return r;
    };
  };
  wrap(LF.scene, 'update', T.u);
  wrap(LF.scene, 'draw', T.d);
  if (LF.sail.draw) wrap(LF.sail, 'draw', (T.s = []));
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
  }, n);
  await p.waitForTimeout(2600);
  await c.send('Emulation.setCPUThrottlingRate', { rate: 4 });
  await p.evaluate(() => {
    for (const k in T) T[k].length = 0;
  });
  await p.waitForTimeout(3000);
  console.log(
    'stage',
    n,
    await p.evaluate(
      () =>
        Object.entries(T)
          .map(([k, l]) => {
            const s = l.slice().sort((a, b) => a - b);
            return `${{ u: 'update', d: 'draw', s: 'map' }[k]} ${(s[s.length >> 1] || 0).toFixed(1)} ms, slow ones ${(s[Math.floor(s.length * 0.95)] || 0).toFixed(1)}`;
          })
          .join('   ') +
        '   ' +
        (T.d.length / 3).toFixed(0) +
        ' pictures a second here',
    ),
  );
  await c.send('Emulation.setCPUThrottlingRate', { rate: 1 });
}
await b.close();
