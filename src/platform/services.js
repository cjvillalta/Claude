/* services.js: the doors to the outside, with stand-ins behind them. The phone build puts the real ones in (platform/phone.js), and nothing else in the game changes. */
(() => {
  const LF = globalThis.LF,
    KEY = 'longfire.log',
    MOST = 400;
  let fresh = false;
  const read = () => {
    try {
      const l = JSON.parse(localStorage.getItem(KEY) || '[]');
      return Array.isArray(l) ? l : [];
    } catch {
      return [];
    }
  };
  LF.services = {
    /* what happened in the game. It stays on this device, and a tester can copy it from Settings */
    events: read(),
    track(name, o) {
      this.events.push({ at: Date.now(), name, ...o });
      if (this.events.length > MOST) this.events.splice(0, this.events.length - MOST);
      fresh = true;
    },
    keep() {
      if (!fresh) return;
      fresh = false;
      try {
        localStorage.setItem(KEY, JSON.stringify(this.events));
      } catch {}
    },
    forget() {
      this.events.length = 0;
      try {
        localStorage.removeItem(KEY);
      } catch {}
    },
    notify() {},
    haptic(kind) {
      try {
        navigator.vibrate?.(kind === 'heavy' ? 24 : 9);
      } catch {}
    },
    async copy(text) {
      try {
        await navigator.clipboard.writeText(text);
        return true;
      } catch {
        return false;
      }
    },
    /* a picture handed to whatever the phone or browser shares with */
    file: (blob, name) => new File([blob], name, { type: blob.type }),
    async canShare(blob, name) {
      try {
        return !!navigator.canShare?.({ files: [this.file(blob, name)] });
      } catch {
        return false;
      }
    },
    async share(blob, name) {
      try {
        await navigator.share({ files: [this.file(blob, name)] });
        return true;
      } catch {
        return false;
      }
    },
    /* the age group the store gives where the law asks for it: 'adult', 'minor', or null where nobody has to ask. Used for the one thing below, never saved and never sent */
    age: async () => null,
    minor: false,
    /* one switch for every hero sale */
    sells() {
      return LF.build.sales && !this.minor;
    },
    /* prices come from the store in the player's own money. In a browser they are the dollar prices, and nothing is charged */
    shop: { real: false, price: id => null, buy: async id => ({ ok: true, test: true }), owned: async () => [] },
  };
  /* anything that breaks goes into the test report */
  const broke = (what, at) => {
    const e = LF.services.events;
    if (e.filter(x => x.name === 'error').length < 20)
      LF.services.track('error', { what: String(what).slice(0, 200), at });
  };
  addEventListener('error', e => broke(e.message, `${(e.filename || '').split('/').pop()}:${e.lineno}`));
  addEventListener('unhandledrejection', e => broke(e.reason?.message || e.reason, 'promise'));
})();
