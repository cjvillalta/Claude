/* phone.js: the real doors, for the phone builds only (tools/build.mjs puts this file in). It talks to the phone through Capacitor. */
(() => {
  const LF = globalThis.LF,
    C = globalThis.Capacitor,
    S = LF.services;
  if (!C?.isNativePlatform?.()) return;
  const [App, Haptics, Prefs, Age] = ['App', 'Haptics', 'Preferences', 'LongfireAge'].map(n => C.registerPlugin(n));
  S.haptic = kind => {
    Haptics.impact({ style: kind === 'heavy' ? 'HEAVY' : 'LIGHT' }).catch(() => {});
  };

  /* the bar at the bottom of an iPhone gets out of the way. On Android the same call would take the player's buttons, so it is left alone there */
  if (C.getPlatform() === 'ios')
    C.registerPlugin('SystemBars')
      .hide({ bar: 'NavigationBar' })
      .catch(() => {});

  /* the save is written twice: to the page's own storage, which a phone short of space may clear, and to the app's settings, which it won't */
  const KEY = 'longfire.save',
    load = LF.save.load,
    store = LF.save.store,
    clear = LF.save.clear;
  let kept = null;
  LF.save.ready = async () => {
    try {
      kept = JSON.parse((await Prefs.get({ key: KEY })).value || 'null');
    } catch {}
  };
  LF.save.load = () => {
    const here = load();
    return kept && (!here || (kept.seen || 0) > (here.seen || 0)) ? kept : here;
  };
  LF.save.store = s => {
    store(s);
    Prefs.set({ key: KEY, value: JSON.stringify(s) }).catch(() => {});
  };
  LF.save.clear = () => {
    kept = null;
    clear();
    Prefs.remove({ key: KEY }).catch(() => {});
  };

  /* asked once a start, where the law wants it asked. The answer switches hero sales and is kept nowhere */
  S.age = async () => {
    const a = await Age.ask();
    return a?.group || null;
  };

  /* Android's back button shuts whatever is open. With nothing open the game goes to the background, as other apps do */
  App.addListener('backButton', () => {
    if (!LF.ui.back()) App.minimizeApp();
  });
  App.addListener('appStateChange', ({ isActive }) => {
    if (!isActive && LF.app.S) LF.save.store(LF.app.S);
  });
})();
