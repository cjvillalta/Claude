// load.mjs [MB/s-bits down] [ms latency]: how long until the title, until the first board, and how much was fetched, on a phone connection. A cold visit
import { createRequire } from 'module';
const require = createRequire('/opt/node22/lib/node_modules/');
const { chromium } = require('playwright');
const down = +(process.argv[2] || 9),
  lat = +(process.argv[3] || 60),
  slow = +(process.argv[4] || 4);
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
await c.send('Network.enable');
await c.send('Network.setCacheDisabled', { cacheDisabled: true });
await c.send('Network.emulateNetworkConditions', {
  offline: false,
  latency: lat,
  downloadThroughput: down * 125000,
  uploadThroughput: down * 40000,
});
await c.send('Emulation.setCPUThrottlingRate', { rate: slow });
const got = [];
const t0 = Date.now();
c.on('Network.responseReceived', e =>
  got.push({ id: e.requestId, u: e.response.url.replace(/.*longfire\//, ''), t: Date.now() - t0 }),
);
c.on('Network.loadingFinished', e => {
  const q = got.find(q => q.id === e.requestId);
  if (q) {
    q.kb = e.encodedDataLength / 1024;
    q.end = Date.now() - t0;
  }
});
p.on('pageerror', e => console.log('PAGE ERROR', e.message));
await p.goto('http://127.0.0.1:8123/longfire/index.html', { waitUntil: 'commit' });
const mark = async (name, f) => {
  await p.waitForFunction(f, null, { timeout: 40000, polling: 50 });
  const t = Date.now() - t0,
    d = got.filter(q => q.end);
  console.log(
    name.padEnd(28),
    (t / 1000).toFixed(1) + ' s',
    d.length,
    'files',
    Math.round(d.reduce((s, q) => s + q.kb, 0)),
    'KB',
  );
};
await mark('code is running', () => globalThis.LF && LF.app && LF.scene && LF.scene.canvas);
await mark('first story picture or title', () => {
  const t = document.querySelector('#title'),
    s = document.querySelector('#tale');
  return (t && getComputedStyle(t).display !== 'none') || (s && !s.hidden);
});
await mark('first place painted', () => LF.place.ready('shore'));
await mark('everybody on the board', () => LF.scene.figs.size && [...LF.scene.figs.values()].every(f => f.ready));
await p.waitForTimeout(2500);
got.sort((a, b) => (b.kb || 0) - (a.kb || 0));
console.log(
  'largest:',
  got
    .slice(0, 14)
    .map(q => `${q.u} ${Math.round(q.kb)} KB at ${(q.end / 1000).toFixed(1)}`)
    .join('\n         '),
);
console.log(
  'all in the first seconds:',
  got.length,
  'files',
  Math.round(got.reduce((s, q) => s + (q.kb || 0), 0)),
  'KB',
);
await b.close();
