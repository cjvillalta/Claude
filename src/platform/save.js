/* save.js: one save, kept on this device and, where the page has an account behind it, in the player's own private copy too. */
(() => {
  const KEY = 'longfire.save',
    LF = globalThis.LF;
  let cloud = null,
    busy = false,
    next = null,
    usable = false;
  const read = () => {
    try {
      return JSON.parse(localStorage.getItem(KEY) || 'null');
    } catch {
      return null;
    }
  };
  const push = async () => {
    if (!cloud || !usable || busy || !next) return;
    busy = true;
    const s = next;
    next = null;
    try {
      await cloud.set({ json: s, at: Date.now() });
    } catch {}
    busy = false;
    if (next) setTimeout(push, 4000);
  };
  LF.save = {
    load: read,
    /* the account copy: used only if it is further along than this device's */
    async connect() {
      try {
        if (!window.claude?.use) return null;
        const [db, user] = await Promise.all([claude.use('db'), claude.use('user')]);
        if (!db || !user) return null;
        const id = await user.id();
        if (!id) return null;
        cloud = db.doc(`data/users/${id}/save`);
        const got = await cloud.get();
        usable = !got.metadata?.fromCache;
        const d = got.exists ? got.data() : null;
        return d?.json ? JSON.parse(d.json) : null;
      } catch {
        cloud = null;
        return null;
      }
    },
    store(S) {
      S.seen = Date.now();
      const s = JSON.stringify(S);
      try {
        localStorage.setItem(KEY, s);
      } catch {}
      LF.services.keep();
      next = s;
      push();
    },
    clear() {
      try {
        localStorage.removeItem(KEY);
      } catch {}
    },
    code: S => btoa(unescape(encodeURIComponent(JSON.stringify(S)))),
    fromCode: c => {
      try {
        return JSON.parse(decodeURIComponent(escape(atob(c.trim()))));
      } catch {
        return null;
      }
    },
  };
})();
