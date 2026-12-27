// still.mjs <outdir> <stage> ...: the painted land behind the board with nobody on it, at one fixed moment, so two versions of the code can be compared dot by dot
import { createRequire } from 'module';
import fs from 'fs';
const require = createRequire('/opt/node22/lib/node_modules/');
const { chromium } = require('playwright');
const [, , out, ...stages] = process.argv;
fs.mkdirSync(out, { recursive: true });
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
await p.waitForTimeout(900);
await p.evaluate(() => {
  LF.app.tune = () => {};
  LF.tale.due = () => [];
  LF.tale.end();
  LF.app.placing = false;
  const S = LF.app.S;
  S.auto = true;
  for (const h of LF.halls) S.choices[h.id] = 'settle';
  LF.scene.weather = () => {};
});
for (const q of stages) {
  const [n, how] = q.split(':');
  const url = await p.evaluate(
    async ([n, how]) => {
      const A = LF.app,
        S = A.S,
        G = LF.game,
        Sc = LF.scene;
      if (A.go) A.loop = A.go;
      A.go = A.loop;
      A.loop = () => {};
      LF.ui.notes.length = 0;
      S.best = S.runBest = n;
      S.stage = n;
      S.tally.clears = 50;
      S.fire = 1;
      G.autoBoard(S);
      A.enter(true);
      A.changed();
      const C = LF.cairn(n);
      await LF.place.load(C.place.realm);
      const t0 = performance.now();
      while (!LF.place.ready(C.place.realm) && performance.now() - t0 < 8000) await new Promise(r => setTimeout(r, 50));
      Sc.dock = Sc.dockTo;
      Sc.look();
      Sc.figs.clear();
      Sc.fx = [];
      Sc.shots = [];
      Sc.shakeT = 0;
      Sc.now = 12.34;
      Sc.day = 0;
      Sc.warn = null;
      Sc.along = (C.step + 1) / 10;
      Sc.mode = how === 'won' ? 'won' : how === 'march' ? 'march' : 'fight';
      Sc.part = how === 'march' ? 0.5 : 1;
      Sc.world = Sc.mile - (how === 'march' ? 4.37 : 0);
      Sc.before = Sc.mile - Sc.AHEAD;
      if (how === 'shake') Sc.shakeT = 0.6;
      Sc.battle.units.forEach(u => {
        u.dead = true;
      });
      Sc.draw();
      Sc.draw();
      Sc.draw();
      return Sc.canvas.toDataURL('image/png');
    },
    [+n, how],
  );
  fs.writeFileSync(`${out}/${n}${how ? '-' + how : ''}.png`, Buffer.from(url.split(',')[1], 'base64'));
}
await b.close();
