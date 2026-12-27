/* speed.mjs: where the time goes.
   speed.mjs start                a first visit on a phone connection: how long until the title, until the board, and how much was fetched. MBIT=9 DELAY=60 SLOW=4 (times slower than this computer)
   speed.mjs fight 22 60 200      how long the code of one picture of the fight takes on a processor four times slower than this one
   speed.mjs parts 22 60 200      the same picture part by part. It is drawn without a graphics chip, so a time stands for how many dots that part covers
   speed.mjs map 22 60 200        one picture of the ship map part by part */
import { open, quiet, stand } from './browser.mjs';

const [what = 'start', ...stages] = process.argv.slice(2),
  E = process.env,
  g = await open({ dots: 3, wait: what === 'start' ? -1 : 900 }),
  { page } = g,
  wait = ms => page.waitForTimeout(ms),
  phone = await g.context.newCDPSession(page);

if (what === 'start') {
  const slow = +(E.SLOW || 4),
    speed = +(E.MBIT || 9),
    got = new Map(),
    began = Date.now(),
    now = () => Date.now() - began;
  await phone.send('Network.enable');
  await phone.send('Network.setCacheDisabled', { cacheDisabled: true });
  await phone.send('Network.emulateNetworkConditions', {
    offline: false,
    latency: +(E.DELAY || 60),
    downloadThroughput: speed * 125000,
    uploadThroughput: speed * 40000,
  });
  await phone.send('Emulation.setCPUThrottlingRate', { rate: slow });
  phone.on('Network.responseReceived', e => got.set(e.requestId, { url: new URL(e.response.url).pathname, kb: 0 }));
  phone.on('Network.loadingFinished', e => {
    const q = got.get(e.requestId);
    if (q) Object.assign(q, { kb: e.encodedDataLength / 1024, at: now() });
  });
  await page.goto(g.url, { waitUntil: 'commit' });
  const mark = async (name, f) => {
    await page.waitForFunction(f, null, { timeout: 60000, polling: 50 });
    const at = now(),
      done = [...got.values()].filter(q => q.at),
      kb = Math.round(done.reduce((s, q) => s + q.kb, 0));
    console.log(`${name.padEnd(24)} ${(at / 1000).toFixed(1)} s, ${done.length} files, ${kb} KB`);
  };
  await mark('the code runs', () => globalThis.LF?.scene?.canvas);
  await mark('a title or a scene', () => {
    const [title, tale] = ['#title', '#tale'].map(q => document.querySelector(q));
    return (title && getComputedStyle(title).display !== 'none') || (tale && !tale.hidden);
  });
  await mark('the first place', () => LF.place.ready('shore'));
  await mark('everybody on the board', () => LF.scene.figs.size && [...LF.scene.figs.values()].every(f => f.ready));
  await wait(2500);
  const all = [...got.values()].sort((a, b) => b.kb - a.kb);
  console.log(`${all.length} files and ${Math.round(all.reduce((s, q) => s + q.kb, 0))} KB by then. The largest:`);
  for (const q of all.slice(0, 12))
    console.log(`  ${q.url} ${Math.round(q.kb)} KB, there after ${(q.at / 1000).toFixed(1)} s`);
} else {
  await quiet(page);
  /* measures every call. ink: waits until what was drawn is really there */
  await page.evaluate(what => {
    window.T = {};
    const time = (o, keys, ink) => {
      for (const k of keys.split(' ')) {
        const f = o[k];
        o[k] = function (...a) {
          const t = performance.now(),
            r = f.apply(this, a);
          ink?.c.getImageData(0, 0, 1, 1);
          (T[k] ??= []).push(performance.now() - t);
          return r;
        };
      }
    };
    if (what === 'fight') time(LF.scene, 'update draw');
    if (what === 'parts') {
      time(LF.place, 'sky ground ripples still piece brazier gate flame glow', LF.scene);
      time(LF.scene, 'board figure shadow weather effects bars draw', LF.scene);
    }
    if (what === 'map')
      time(LF.sail, 'water course landmarks cairn names vessel foam wolf fly clouds edges draw', LF.sail);
  }, what);
  for (const n of stages.map(Number)) {
    await stand(page, n, 12);
    if (what === 'map') await page.evaluate(() => document.querySelector('#where').click());
    await wait(2500);
    if (what === 'fight') await phone.send('Emulation.setCPUThrottlingRate', { rate: 4 });
    await page.evaluate(() => {
      for (const k in T) delete T[k];
    });
    await wait(3000);
    const told = await page.evaluate(what => {
      const pictures = T.draw?.length || 1;
      if (what === 'fight')
        return Object.entries(T)
          .map(([k, l]) => {
            l.sort((a, b) => a - b);
            return `${k} ${l[l.length >> 1].toFixed(1)} ms, slow ones ${l[Math.floor(l.length * 0.95)].toFixed(1)}`;
          })
          .join('   ');
      return Object.entries(T)
        .map(([k, l]) => ({ k, ms: l.reduce((a, b) => a + b) / pictures, times: l.length / pictures }))
        .sort((a, b) => b.ms - a.ms)
        .map(q => `${q.k} ${q.ms.toFixed(1)}${q.times > 1.2 ? ` (${q.times.toFixed(0)} times)` : ''}`)
        .join('  ');
    }, what);
    console.log(`stage ${n}: ${told}`);
    await phone.send('Emulation.setCPUThrottlingRate', { rate: 1 });
    if (what === 'map') {
      await page.evaluate(() => LF.sail.leave());
      await wait(700);
    }
  }
}
process.exit((await g.close()) ? 1 : 0);
