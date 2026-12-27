/* browser.mjs: opens the game in a real browser, for the other scripts in this folder.
   It serves the files itself, so nothing else has to be running. It needs Chrome, and Playwright to press the buttons (npm ci brings it)
   CHROME=/path/to/chrome picks another browser. OUT=folder says where pictures go, otherwise a folder called longfire where the computer keeps its temporary files. */
import { execSync } from 'child_process';
import fs from 'fs';
import http from 'http';
import { createRequire } from 'module';
import os from 'os';
import path from 'path';
import { fileURLToPath } from 'url';

export const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
export const OUT = process.env.OUT || path.join(os.tmpdir(), 'longfire');
fs.mkdirSync(OUT, { recursive: true });

const TYPES = {
  html: 'text/html',
  js: 'text/javascript',
  css: 'text/css',
  webp: 'image/webp',
  png: 'image/png',
  mp3: 'audio/mpeg',
  woff2: 'font/woff2',
};
const serve = folder =>
  new Promise(ok => {
    const server = http.createServer((q, r) => {
      const f = path.join(folder, decodeURIComponent(new URL(q.url, 'http://here').pathname));
      if (!f.startsWith(folder) || !fs.existsSync(f) || !fs.statSync(f).isFile()) {
        r.writeHead(404).end();
        return;
      }
      r.writeHead(200, { 'Content-Type': TYPES[path.extname(f).slice(1)] || 'application/octet-stream' });
      fs.createReadStream(f).pipe(r);
    });
    server.listen(0, '127.0.0.1', () => ok(server));
  });

/* from this folder's packages, or from the ones that are there for the whole computer */
const playwright = () => {
  for (const folder of [ROOT, execSync('npm root -g', { encoding: 'utf8' }).trim()])
    for (const name of ['playwright-core', 'playwright'])
      try {
        return createRequire(folder + '/')(name);
      } catch {
        // not there, so look in the next place
      }
  throw new Error('Playwright is missing. Run npm ci first.');
};

/* size: the screen in css pixels. dots: real dots to a pixel. folder: www tries the phone version. early: a function that runs in the page before the game's own code, with args.
   faults collects everything that went wrong in the page; close() prints it and says how many kinds there were */
export async function open({ size = [390, 844], dots = 2, folder = '.', early, args, flags = [], wait = 900 } = {}) {
  const server = await serve(path.join(ROOT, folder)),
    chrome = process.env.CHROME || ['/usr/bin/google-chrome', '/usr/bin/chromium'].find(f => fs.existsSync(f)),
    browser = await playwright().chromium.launch({
      executablePath: chrome,
      args: ['--no-sandbox', '--disable-gpu', ...flags],
    }),
    context = await browser.newContext({
      viewport: { width: size[0], height: size[1] },
      deviceScaleFactor: dots,
      hasTouch: true,
      isMobile: true,
    }),
    page = await context.newPage(),
    faults = new Map(),
    fault = s => faults.set(s, (faults.get(s) || 0) + 1),
    url = `http://127.0.0.1:${server.address().port}/index.html`;
  page.on('pageerror', e =>
    fault(
      String(e.stack || e)
        .split('\n')
        .slice(0, 4)
        .join(' < '),
    ),
  );
  page.on('response', r => {
    if (r.status() >= 400 && !r.url().endsWith('favicon.ico')) fault(`${r.status()} ${r.url()}`);
  });
  page.on('request', r => {
    if (!/^(http:\/\/127\.0\.0\.1|data:|blob:)/.test(r.url())) fault(`asked for something outside: ${r.url()}`);
  });
  if (early) await page.addInitScript(early, args);
  const start = async () => {
    await page.goto(url);
    await page.waitForFunction(() => globalThis.LF?.app?.S);
    await page.waitForTimeout(wait);
  };
  if (wait >= 0) await start();
  const close = async () => {
    await browser.close();
    server.close();
    for (const [k, n] of faults) console.log(`FAULT, ${n} times: ${k}`);
    return faults.size;
  };
  return { page, context, browser, url, faults, close };
}

/* only the board: no scenes, no notes, no title over it, and the picture keeps its sharpness however slow this computer is */
export const quiet = page =>
  page.evaluate(() => {
    const A = LF.app;
    A.tune = () => {};
    A.placing = false;
    LF.tale.due = () => [];
    LF.tale.end();
    LF.ui.notes.length = 0;
    if (!document.querySelector('#sheet').hidden) LF.ui.close();
    for (const id of ['title', 'note']) document.querySelector('#' + id).style.display = 'none';
    A.S.told = new Proxy({}, { get: () => 1, set: () => true });
  });

/* the band stands before this stage, as if everything up to it had been played, with at least so many heroes */
export const stand = (page, stage, heroes = 0) =>
  page.evaluate(
    async ([stage, heroes]) => {
      const A = LF.app,
        S = A.S,
        G = LF.game;
      for (let n = S.best + 1; n < stage; n++) {
        S.best = n;
        if (LF.cairn(n).boss && !S.bosses[n]) G.bossFirst(S, n);
        if (n % 50 === 0 && n <= 200 && !S.choices[LF.cairn(n).hall.id]) G.choose(S, LF.cairn(n).hall.id, 'settle');
      }
      G.join(S);
      for (const id of LF.heroOrder) if (Object.keys(S.heroes).length < heroes && !S.heroes[id]) G.verse(S, id, 3);
      S.stage = stage;
      S.best = S.runBest = stage - 1;
      S.tally.clears = Math.max(S.tally.clears, stage);
      while (G.feed(S));
      for (const id in S.heroes) S.heroes[id].lv = Math.min(G.cap(S), stage + 3);
      G.forgeAll(S);
      S.auto = true;
      G.autoBoard(S);
      LF.tale.catchUp(S);
      A.placing = false;
      A.enter(true);
      A.changed();
      LF.ui.build();
      LF.ui.notes.length = 0;
      await LF.sail.warm(stage);
      for (let i = 0; i < 80; i++) {
        if (LF.place.ready(LF.cairn(stage).place.realm) && [...LF.scene.figs.values()].every(f => f.ready)) break;
        await new Promise(r => setTimeout(r, 100));
      }
    },
    [stage, heroes],
  );

/* many pictures on one sheet, half size. Returns where it lies */
export async function sheet(g, name, shots, columns = 4) {
  const page = await g.context.newPage(),
    w = g.page.viewportSize().width / 2;
  await page.setViewportSize({ width: Math.round((w + 6) * Math.min(columns, shots.length)), height: 400 });
  await page.setContent(
    `<!doctype html><meta name="viewport" content="width=device-width"><style>body{margin:0;background:#000;display:flex;flex-wrap:wrap;gap:6px;align-items:start}img{width:${w}px;display:block}</style>${shots.map(s => `<img src="data:image/png;base64,${s.toString('base64')}">`).join('')}`,
  );
  const f = path.join(OUT, name + '.png');
  await page.screenshot({ path: f, fullPage: true });
  await page.close();
  return f;
}
