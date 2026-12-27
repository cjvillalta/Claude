/* phone.mjs: plays the phone version with a pretend phone behind it. Make that version first: npm run www
   It tries the back button, the second copy of the save, the buzz, the three age answers and the bar of an iPhone, and sees to it that no test shortcut got in. Ends with a fault when something is not as it should be */
import { open } from './browser.mjs';

/* the same things the real bridge puts in the page: the list of plugins, a call that answers once and a call that keeps answering */
const bridge = ({ kind, group, prefs }) => {
  const heard = (window.heard = []),
    on = {},
    calls = {
      App: { minimizeApp: async () => heard.push('minimised') },
      Haptics: { impact: async o => heard.push('buzz ' + o.style) },
      SystemBars: { hide: async o => heard.push('hid ' + o.bar) },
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
    },
    once = name => ({ name, rtype: 'promise' }),
    often = name => ({ name, rtype: 'callback' });
  window.prefs = prefs;
  window.press = (name, o = {}) => on[name]?.(o);
  if (kind === 'ios') window.webkit = { messageHandlers: { bridge: { postMessage() {} } } };
  else window.androidBridge = { postMessage() {} };
  window.Capacitor = {
    PluginHeaders: Object.entries(calls).map(([name, c]) => ({
      name,
      methods: [
        ...Object.keys(c).map(once),
        ...(name === 'App' ? [often('addListener'), often('removeListener')] : []),
      ],
    })),
    nativePromise: (plugin, call, o) => calls[plugin][call](o),
    nativeCallback: (plugin, call, o, f) => {
      if (call === 'addListener') on[o.eventName] = f;
      return Promise.resolve('1');
    },
  };
};
let wrong = 0;
const check = (what, ok) => {
  if (!ok) wrong++;
  console.log(`${ok ? 'yes ' : 'NO  '} ${what}`);
};
const phone = (kind, group, prefs = {}) =>
  open({ folder: 'www', dots: 1, early: bridge, args: { kind, group, prefs }, wait: 1500 });

/* an Android phone, and somebody under age */
const a = await phone('android', 'minor'),
  see = f => a.page.evaluate(f);
check('the game knows it is on a phone', await see(() => Capacitor.isNativePlatform() && LF.build.kind === 'phone'));
check('no test shortcut got in', await see(() => !LF.tester && !LF.app.jump));
check('full pace', await see(() => LF.build.pace !== 'fast'));
check('the store said: a minor', await see(() => LF.services.minor === true));
await see(() => {
  LF.tale.end();
  LF.build.sales = true;
});
check('nothing is sold to a minor', await see(() => !LF.services.sells()));
await see(() => {
  const S = LF.app.S;
  S.best = S.runBest = 37;
  S.stage = 38;
  S.tally.clears = 40;
  LF.save.store(S);
  LF.app.placing = false;
  LF.app.enter(true);
  LF.ui.build();
});
await a.page.waitForTimeout(300);
const kept = await see(() => prefs['longfire.save']);
check('there is a second copy of the save', JSON.parse(kept || '{}').best === 37);
await see(() => LF.ui.settings());
await a.page.waitForTimeout(300);
check('no box for testing in Settings', !(await a.page.textContent('#sheet')).includes('For testing'));
await see(() => press('backButton'));
await a.page.waitForTimeout(200);
check('back shuts Settings', await see(() => document.querySelector('#sheet').hidden));
await see(() => {
  LF.ui.open('band');
  press('backButton');
});
check('back shuts a drawer', await see(() => LF.ui.tab === null));
await see(() => press('backButton'));
await see(() => LF.services.haptic('heavy'));
check('back with nothing open leaves the game to the phone', await see(() => heard.includes('minimised')));
check('the phone buzzes', await see(() => heard.includes('buzz HEAVY')));
check('Android keeps its buttons', await see(() => !heard.some(h => h.startsWith('hid'))));

/* a phone that cleared the page's storage, and an adult */
const b = await phone('android', 'adult', { 'longfire.save': kept });
check('the second copy brings the save back', await b.page.evaluate(() => LF.app.S.best === 37));
check('the store said: an adult', await b.page.evaluate(() => LF.services.minor === false));

/* an iPhone, where nobody has to ask for an age */
const c = await phone('ios', null);
check('an iPhone hides its bar', await c.page.evaluate(() => heard.includes('hid NavigationBar')));
check('no age, no limits', await c.page.evaluate(() => LF.services.minor === false));

for (const g of [a, b, c]) wrong += await g.close();
console.log(wrong ? `${wrong} things are not as they should be` : 'All as it should be.');
process.exit(wrong ? 1 : 0);
