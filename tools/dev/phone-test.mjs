/* the phone build with a pretend phone behind it: plugins, back button, second copy of the save, age answers, no cheats */
import { createRequire } from 'module';
const { chromium } = createRequire('/opt/node22/lib/node_modules/')('playwright');
const wait = ms => new Promise(r => setTimeout(r, ms));
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--disable-gpu'] }),
  url = 'http://127.0.0.1:8123/longfire/www/index.html';
const open = async (group, prefs = {}) => {
  const c = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1 }),
    p = await c.newPage();
  p.bad = [];
  p.on('pageerror', e => p.bad.push(e.message));
  p.on('requestfailed', r => p.bad.push('failed ' + r.url()));
  p.on('request', r => {
    if (!r.url().startsWith('http://127.0.0.1') && !r.url().startsWith('data:') && !r.url().startsWith('blob:'))
      p.bad.push('outside ' + r.url());
  });
  /* the same three things the real bridge puts in the page: the list of plugins, a call that answers once and a call that keeps answering */
  await p.addInitScript(
    ([group, prefs]) => {
      window.seen = [];
      window.prefs = prefs;
      const on = {};
      window.press = (n, o = {}) => on[n]?.(o);
      window.androidBridge = {};
      const m = (name, rtype = 'promise') => ({ name, rtype });
      const calls = {
        App: {
          minimizeApp: async () => {
            seen.push('minimised');
          },
        },
        Haptics: {
          impact: async o => {
            seen.push('haptic ' + o.style);
          },
        },
        Preferences: {
          get: async o => ({ value: prefs[o.key] ?? null }),
          set: async o => {
            prefs[o.key] = o.value;
          },
          remove: async o => {
            delete prefs[o.key];
          },
        },
        LongfireAge: { ask: async () => (group ? { group } : {}) },
      };
      window.Capacitor = {
        PluginHeaders: [
          { name: 'App', methods: [m('addListener', 'callback'), m('removeListener', 'callback'), m('minimizeApp')] },
          { name: 'Haptics', methods: [m('impact')] },
          { name: 'Preferences', methods: [m('get'), m('set'), m('remove')] },
          { name: 'LongfireAge', methods: [m('ask')] },
        ],
        nativePromise: (p, k, o) => calls[p][k](o),
        nativeCallback: (p, k, o, f) => {
          if (k === 'addListener') on[o.eventName] = f;
          return Promise.resolve('1');
        },
      };
    },
    [group, prefs],
  );
  await p.goto(url);
  await wait(1500);
  return p;
};
const p = await open('minor');
console.log(
  'native',
  await p.evaluate(() => Capacitor.isNativePlatform()),
  'build',
  await p.evaluate(() => JSON.stringify(LF.build)),
  'cheats',
  await p.evaluate(() => typeof LF.tester + ' ' + typeof LF.app.jump),
  'minor',
  await p.evaluate(() => LF.services.minor),
  'sells',
  await p.evaluate(() => LF.services.sells()),
);
await p.evaluate(() => {
  LF.tale.end();
  LF.build.sales = true;
});
console.log('sells to a minor with sales on', await p.evaluate(() => LF.services.sells()));
await p.evaluate(() => {
  const S = LF.app.S;
  S.best = S.runBest = 37;
  S.stage = 38;
  S.tally.clears = 40;
  LF.save.store(S);
  LF.app.placing = false;
  LF.app.enter(true);
  LF.ui.build();
});
await wait(300);
const kept = await p.evaluate(() => prefs['longfire.save']);
console.log('second copy', kept.length, 'letters');
await p.evaluate(() => LF.ui.settings());
await wait(300);
console.log(
  'testing box',
  await p.evaluate(() => document.querySelector('#sheet').textContent.includes('For testing')),
);
await p.screenshot({ path: '/tmp/ph-1.png' });
await p.evaluate(() => press('backButton'));
await wait(200);
console.log('back shut the settings', await p.evaluate(() => document.querySelector('#sheet').hidden));
await p.evaluate(() => {
  LF.ui.open('band');
  press('backButton');
});
console.log('back shut the drawer', await p.evaluate(() => LF.ui.tab === null));
await p.evaluate(() => press('backButton'));
console.log(await p.evaluate(() => seen.join()));
/* a phone that cleared the page's storage */
const q = await open('adult', { 'longfire.save': kept });
console.log(
  'after the page storage was cleared: best',
  await q.evaluate(() => LF.app.S.best),
  'minor',
  await q.evaluate(() => LF.services.minor),
);
await q.screenshot({ path: '/tmp/ph-2.png' });
console.log('errors', JSON.stringify([...p.bad, ...q.bad]));
await b.close();
