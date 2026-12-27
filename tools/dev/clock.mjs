/* clock.mjs: a clock of the game's own, for the scripts that play faster than life. Handed to open() as `early`.
   Afterwards the page has V: V.step(ms) lets that much time pass, V.sleep(ms) puts the phone away for so long, V.really(f, ms) is a timer of the real world */

/* runs before the game: timers, pictures and the date all follow one clock, and that clock moves only when it is told to. It goes on from one start of the game to the next */
export const clock = () => {
  const V = (window.V = {
    now: 1000,
    base: +(localStorage.getItem('play.clock') || Date.now()),
    dark: false,
    timers: [],
    frames: [],
    id: 1,
    really: setTimeout.bind(window),
  });
  const add = (f, ms, args, every) => {
    V.timers.push({ id: ++V.id, at: V.now + Math.max(0, +ms || 0), f, args, every });
    return V.id;
  };
  window.setTimeout = (f, ms, ...args) => add(f, ms, args);
  window.setInterval = (f, ms, ...args) => add(f, ms, args, Math.max(4, ms));
  window.clearTimeout = window.clearInterval = id => {
    V.timers = V.timers.filter(t => t.id !== id);
  };
  window.requestAnimationFrame = f => {
    V.frames.push({ id: ++V.id, f });
    return V.id;
  };
  window.cancelAnimationFrame = id => {
    V.frames = V.frames.filter(r => r.id !== id);
  };
  performance.now = () => V.now;
  Object.defineProperty(document, 'hidden', { get: () => V.dark });
  /* the phone lies dark for this long. Its timers sleep too */
  V.sleep = ms => {
    V.dark = true;
    document.dispatchEvent(new Event('visibilitychange'));
    V.now += ms;
    for (const t of V.timers) t.at += ms;
    V.dark = false;
    document.dispatchEvent(new Event('visibilitychange'));
  };
  const Real = Date;
  window.Date = class extends Real {
    constructor(...a) {
      super(...(a.length ? a : [V.base + V.now]));
    }
    static now() {
      return V.base + V.now;
    }
  };
  const run = (f, ...a) => {
    try {
      f(...a);
    } catch (e) {
      V.really(() => {
        throw e; // so the browser reports it like any other
      });
    }
  };
  V.step = ms => {
    for (const end = V.now + ms; V.now < end;) {
      V.now += 1000 / 60;
      for (;;) {
        const t = V.timers.filter(t => t.at <= V.now).sort((a, b) => a.at - b.at)[0];
        if (!t) break;
        if (t.every) t.at += t.every;
        else V.timers.splice(V.timers.indexOf(t), 1);
        run(t.f, ...t.args);
      }
      const list = V.frames;
      V.frames = [];
      for (const { f } of list) run(f, V.now);
    }
  };
};
