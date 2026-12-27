/* scene.js: draws the board, the road behind it and everyone standing there, seen from behind the band.
   The band is at the bottom and foes come down the road from the top. Units are screen pixels at phone width: always 390 wide, as tall as the screen allows.
   A square is [c, r]: c counts up the road (0 nearest the player), r counts across (0 on the left).
   It reads the fight (battle.units, battle.events) and never changes it. */
(() => {
  const LF = globalThis.LF,
    B = LF.Battle,
    TR = LF.tricks,
    VW = LF.vows,
    S = Math.sin,
    R = LF.road,
    V = R.V,
    { xAt, yAt, kAt } = R,
    { clamp, lerp, ease, pale } = LF.sums;
  const W = R.W,
    AHEAD = R.AHEAD,
    INK = '#24122c',
    BONE = '#fff8ea',
    FEET = 0.38; // FEET: how far into their square people stand
  const ARC = { barrel: 58, broth: 24, yrsa: 6, price: 6 }; // how high things fly on their way. Everything else: 16
  const TRIPS = new Set(['ride', 'carry', 'stride', 'dive', 'sit']); // ways of moving that only bosses' tricks know: view/tricks.js
  const SNOW = 54,
    DEG = Math.PI / 180,
    rise = q => 24 * (1 - (1 - Math.min(1, q.t / q.up)) ** 2); // how far a number has gone up by now

  const img = {},
    waiting = {};
  const load = src =>
    (waiting[src] ??= new Promise(ok => {
      const i = new Image();
      i.onload = () => {
        img[src] = i;
        ok(i);
      };
      i.onerror = () => {
        delete waiting[src];
        ok(null);
      };
      i.src = src;
    }));
  const forget = src => {
    delete waiting[src];
    delete img[src];
  };
  const films = {}; // id -> the sheet with all the frames of one figure
  async function sheet(id) {
    if (films[id]) return films[id];
    const q = LF.look.of(id);
    if (!q) {
      const i = await load(`assets/figures/${id}.webp`);
      return i ? (films[id] = i) : null;
    }
    const src = `assets/figures/${q.as}.webp`,
      i = await load(src);
    if (!i) return null;
    if (!films[id]) {
      LF.film[id] = q.make(LF.film[q.as]);
      films[id] = LF.look.dyed(i, q.dye);
      if (!films[q.as]) forget(src);
    }
    return films[id];
  }
  const realm = r => LF.place.load(r),
    air = r => LF.looks.air[r] || LF.looks.air.shore;
  const BAR = 42; // the bar with a boss's name ends so many css pixels below the line at the top
  /* where a figure stands on the ground when it holds square c, r. Big ones stand at the near edge of their box */
  const spot = (u, c, r) => [r + (u.h - 1) / 2 - 2, u.w > 1 ? c + 0.3 : c + FEET];
  const cellX = (c, r) => xAt(r - 2, c + FEET),
    footY = c => yAt(c + FEET);

  /* a number from 0 to 1, always the same for the same word */
  const lot = word => {
    let h = 2166136261;
    for (const q of word) h = Math.imul(h ^ q.charCodeAt(0), 16777619);
    return (((h ^ (h >>> 13)) >>> 0) % 1009) / 1008;
  };
  /* one figure on the board: remembers where it was and how it stood, so it moves smoothly between fights.
     who: a name of its own. By that no two of a kind breathe at the same time, walk in step or are quite the same height */
  class Figure {
    constructor(id, side, who = id) {
      this.id = id;
      this.side = side;
      this.X = 0;
      this.Z = 0;
      this.x = 0;
      this.y = 0;
      this.s = 1;
      this.face = side ? -1 : 1;
      this.ph = lot(who) * 6.28;
      this.flash = 0;
      this.shake = 0;
      this.hp = 1;
      this.lag = 1;
      this.alpha = 1;
      this.down = 0;
      this.lift = 0;
      this.k = 1;
      this.seed = lot(who + ' breathes') * 7;
      this.rate = 0.88 + 0.24 * lot(who + ' waits');
      this.tall = side && LF.foes[id] && !LF.foes[id].boss ? 0.96 + 0.08 * lot(who + ' grew') : 1;
    }
    /* can it be drawn yet? */
    get ready() {
      if (!this.film && films[this.id]) this.film = new LF.Film(this.id, this.side, films[this.id]);
      return !!this.film;
    }
  }

  const Scene = {
    W,
    AHEAD,
    cellX,
    footY,
    sheet,
    realm,
    load,
    Figure,
    figs: new Map(),
    fx: [],
    shots: [],
    now: 0,
    world: 0,
    place: null,
    warn: null,
    snow: [],
    drag: null,
    shakeT: 0,
    closeUp: null,
    calm: false,
    headUp: 0,
    day: 0,
    dock: 110,
    dockTo: 110,
    hud: 44,
    sharp: 3, // sharp: how many dots a point gets at the most (LF.app.tune)
    hold: 0, // seconds in which everybody stands still
    hidden: () => false, // is this somebody the player hasn't met yet?
    init(canvas) {
      this.canvas = canvas;
      this.c = canvas.getContext('2d');
      for (let i = 0; i < SNOW * 1.5; i++)
        this.snow.push({
          x: Math.random() * W,
          y: Math.random() * 800,
          z: 0.4 + Math.random() * 0.9,
          p: Math.random() * 6,
        });
      this.resize();
    },
    resize() {
      const box = this.canvas.getBoundingClientRect();
      if (!box.width) return;
      const dpr = Math.min(this.sharp, window.devicePixelRatio || 1);
      this.dpr = dpr;
      this.canvas.width = Math.round(box.width * dpr);
      this.canvas.height = Math.round(box.height * dpr);
      this.scale = box.width / W;
      this.H = box.height / this.scale;
      this.look();
    },
    /* css pixels covered by the line at the top and by the controls at the bottom; the board always sits between them */
    covers(top, bottom, now) {
      this.hudPx = top;
      this.dockPx = bottom;
      const s = this.scale || 1;
      this.hud = top / s;
      this.dockTo = bottom / s;
      if (now) this.dock = this.dockTo;
      this.look();
    },
    look() {
      R.setView(this.H || 700, this.hud, this.dock);
    },
    /* screen point (css pixels inside the canvas) to scene units and back */
    toScene(px, py) {
      return [px / this.scale, py / this.scale];
    },
    toScreen(x, y) {
      return [x * this.scale, y * this.scale];
    },
    cellAt(x, y) {
      if (y < V.top - 6 || y > V.bot + 22) return null;
      const [X, Z] = R.groundAt(x, y),
        r = Math.floor(X + 2.5),
        c = clamp(Math.floor(Z), 0, 6);
      return r < 0 || r > 4 ? null : [c, r];
    },
    frameSize(f) {
      return LF.Film.PX * f.s * V.fig * (f.tall || 1) * (this.drag?.id === f.id ? 1.08 : 1);
    }, // the frames carry each figure's own size
    /* who is under the finger: figures first (they are taller than their square), nearest to the viewer wins */
    heroAt(x, y) {
      let hit = null;
      for (const f of this.figs.values())
        if (
          !f.side &&
          f.film &&
          f.alpha > 0.5 &&
          !this.hidden(f) &&
          Math.abs(x - f.x) < 25 * f.s &&
          y < f.y + 9 &&
          y > this.headY(f) - 6 &&
          (!hit || f.y > hit.y)
        )
          hit = f;
      return hit && hit.id;
    },

    /* put a new fight on the board */
    show(battle, place, cairn) {
      this.woke = false;
      this.battle = battle;
      this.warn = this.closeUp = null;
      const keep = new Map(),
        was = this.figs;
      this.figs = keep;
      for (const u of battle.units) {
        const f = u.side ? null : was.get(u.id);
        if (f) {
          this.dress(f, u);
          keep.set(u.id, f);
        } else this.come(u);
      }
      this.pits = battle.holes.map(h => ({ c: h.c, r: h.r, open: 0 }));
      this.gold = battle.gold || [];
      this.shots = [];
      TR.reset(this);
      VW.reset(this);
      this.cairn = cairn;
      if (place) this.setPlace(place);
    },
    dress(f, u) {
      f.u = u;
      f.hp = f.lag = 1;
      f.flash = 0;
      f.boss = u.boss;
      f.k = u.side && !u.as ? LF.foes[u.id].size : 1;
      f.fell = 0;
      if (u.side) f.alpha = 1;
    },
    /* somebody new on the board. A changeling is drawn as the hero it copies */
    come(u) {
      const f = new Figure(u.as ? 'copy-' + u.as : u.id, u.side, u.id + (u.side ? u.uid : ''));
      [f.X, f.Z] = spot(u, u.c, u.r);
      if (!u.side) f.Z -= 4;
      this.dress(f, u);
      this.figs.set(u.side ? 'f' + u.uid : u.id, f);
      sheet(f.id);
      return f;
    },
    setPlace(p) {
      this.place = p;
      realm(p.realm);
    },
    /* a boss in a tale is drawn bigger every time she tells it. k: which telling */
    swell(k) {
      for (const f of this.figs.values()) if (f.boss) f.big = 1 + Math.min(0.04 * (k - 1), 0.44);
    },
    /* how large a boss is drawn: as large as he is, unless his head would be behind the bar with his name. That happens on small screens */
    fits(f) {
      const s = kAt(f.Z),
        high = 9 * s - (f.film ? f.film.top(LF.Film.PX * s * V.fig) : -330 * LF.Film.PX * s * V.fig);
      return Math.min(f.big || 1, Math.max(0.66, (yAt(f.Z) - V.hud - BAR / this.scale) / high));
    },
    /* pictures nobody needs any more are let go, so the phone's memory stays free. ids: figures still wanted. realms: places still wanted */
    tidy(ids, realms) {
      LF.place.keep(new Set([...realms, this.shown]));
      for (const id in films)
        if (!LF.heroes[id] && !ids.has(id) && ![...this.figs.values()].some(f => f.id === id)) {
          const lent = LF.film[id]?.lent;
          delete films[id];
          if (lent) delete LF.film[id];
          else forget(`assets/figures/${id}.webp`);
        }
    },
    /* the sheet of a figure, if it has come */
    picture: id => films[id],

    /* the eye goes closer to a boss when he is named and when he falls. near: by how much, till: when it goes back (seconds), last: he is falling, so time almost stands still at first */
    lookAt(f, near, till, last) {
      const [x, y] = this.chest(f, 40);
      this.closeUp = { x, y, near, till, last, t: 0 };
    },
    /* how fast time goes. It is less than 1 only for the last blow on a boss */
    get slow() {
      const q = this.closeUp;
      return !q?.last || this.calm ? 1 : Math.min(1, 0.14 + Math.max(0, q.t - 0.5) * 2.2);
    },

    /* time: tau is the fight clock in steps, with fractions. mode: 'march' | 'place' | 'fight' | 'won' | 'lost' | 'choice' */
    update(dt, mode, tau, part) {
      if (this.closeUp && (this.closeUp.t += dt * Math.max(1, this.speed * 0.6)) > this.closeUp.till + 0.7)
        this.closeUp = null;
      dt *= this.slow;
      this.now += dt;
      this.mode = mode;
      const t = this.now;
      this.part = part;
      if (Math.abs(this.dockTo - this.dock) > 0.3) {
        this.dock += (this.dockTo - this.dock) * Math.min(1, dt * 11);
        this.look();
      }
      if (this.battle) this.drain();
      TR.update(this, dt);
      VW.update(this, dt);
      if (mode === 'place' && this.mile > this.world)
        this.world =
          this.mile - this.world < 0.01 ? this.mile : this.world + (this.mile - this.world) * Math.min(1, dt * 7); // stopped on the way: the road glides on to the board
      const go = mode === 'march' ? ease(part) : 1;
      this.go = go;
      for (const f of this.figs.values()) {
        const u = f.u;
        if (!u || !f.ready) continue;
        let X,
          Z,
          pX = 0,
          pZ = 0;
        const held = this.drag?.id === f.id,
          inward = X => (X < -0.4 ? 1 : X > 0.4 ? -1 : f.side ? -1 : 1);
        f.lift = 0;
        f.sunk = 0;
        // what the figure is doing: act, how far it is (k), when the blow lands (hit), the view, the way to the target (rise: degrees above level)
        const m = {
          act: 'stand',
          k: t * f.rate + f.seed,
          hit: 0.46,
          view: f.side ? 'down' : 'up',
          rise: null,
          on: 0,
          far: false,
          moving: 0,
          held,
        };
        if (mode === 'march' || mode === 'place') {
          const [hX, hZ] = spot(u, u.homeC, u.homeR);
          if (f.side) {
            X = hX;
            Z = mode === 'place' ? f.Z + (hZ - f.Z) * Math.min(1, dt * 9) : hZ + (1 - go) * AHEAD;
          } else {
            const k = Math.min(1, dt * (mode === 'march' ? 3.2 : 12));
            X = f.X + (hX - f.X) * k;
            Z = f.Z + (hZ - f.Z) * k;
            if (held) f.lift = 12;
            m.moving =
              mode === 'march' ? 4 * part * (1 - part) * 1.5 : Math.hypot(hX - f.X, hZ - f.Z) > 0.06 && !held ? 1 : 0;
            if (mode === 'place') {
              m.view = 'down';
              m.act = held ? 'held' : 'front';
            }
          }
          f.face = inward(hX);
          f.alpha = Math.min(1, f.alpha + dt * 4);
          f.down = 0;
          // they see the band coming, and one after the other raises what they've brought
          if (f.side && mode === 'march' && !f.boss) {
            const p = (part - 0.66 - (0.14 * f.seed) / 7) / 0.18;
            if (p > 0 && p < 1) {
              m.act = 'brace';
              m.k = p;
              f.lift = 5 * S(p * Math.PI);
            }
          }
          const on = !this.still && !(this.hold > 0) && part > 0.04 && part < 0.96;
          if (!f.side && mode === 'march' && (on || hZ - Z > 0.15)) {
            f.ph += dt * (4 + 6.5 * Math.min(1, m.moving)) * 0.82;
            m.act = 'walk';
            m.k = f.ph;
          }
        } else {
          [X, Z] = spot(u, u.c, u.r);
          const a = u.act,
            v = u.target || (a?.v != null && this.battle.units[a.v]),
            g = v && this.fig(v.uid);
          if (g) {
            const dx = g.X - X;
            m.rise = Math.atan2(f.y - g.y, Math.abs(g.x - f.x) + 1) / DEG;
            if (!v.dead) {
              if (Math.abs(dx) > 0.45) f.face = Math.sign(dx);
              if (g.Z - Z > 0.5) m.view = 'up';
              else if (g.Z - Z < -0.5) m.view = 'down';
              else m.view = f.film.view || m.view;
            }
          }
          if (a && a.fc !== undefined && (a.k === 'walk' || a.k === 'leap' || a.k === 'oath' || a.k === 'shove')) {
            const end = a.k === 'oath' ? a.hit : a.end,
              p = clamp((tau - a.t0) / (end - a.t0), 0, 1),
              [aX, aZ] = spot(u, a.fc, a.fr),
              q = a.k === 'walk' ? p : ease(p);
            if (a.k === 'walk') {
              m.moving = 1;
              if (Math.abs(X - aX) > 0.3) f.face = Math.sign(X - aX);
              if (Math.abs(Z - aZ) > 0.3) m.view = Z > aZ ? 'up' : 'down';
            } else if (a.k !== 'shove' && (a.fc !== u.c || a.fr !== u.r)) {
              f.lift = S(p * Math.PI) * 46;
              if (a.k === 'leap') {
                m.act = 'leap';
                m.k = p;
              }
            }
            X = lerp(aX, X, q);
            Z = lerp(aZ, Z, q);
          } else if (a && TRIPS.has(a.k)) {
            const o = { X, Z };
            TR.moves(this, f, u, a, o, m, tau, dt, spot);
            ({ X, Z } = o);
          } else if (f.satOn) {
            const o = { X, Z };
            TR.after(this, f, o, dt);
            ({ X, Z } = o);
          }
          const phase =
            a && a.hit !== undefined
              ? tau < a.hit
                ? clamp((tau - a.t0) / (a.hit - a.t0), 0, 1) * m.hit
                : m.hit + clamp((tau - a.hit) / (a.end - a.hit), 0, 1) * (1 - m.hit)
              : 0;
          if (m.moving) {
            f.ph += dt * this.speed * 9.6;
            m.act = 'walk';
            m.k = f.ph;
          } else if (a?.k === 'strike') {
            m.act = 'strike';
            m.k = phase;
            m.far = u.reach > 2;
            if (g) {
              const far = Math.hypot(g.X - X, g.Z - Z) || 1;
              m.on = Math.min(1, phase / 0.18, (1 - phase) / 0.25);
              if (!m.far) {
                const d = Math.max(0, S(clamp((phase - 0.26) / 0.5, 0, 1) * Math.PI)) * Math.min(0.28, far * 0.28);
                pX = ((g.X - X) / far) * d;
                pZ = ((g.Z - Z) / far) * d;
              }
            }
          } else if (a?.k === 'trick') {
            m.act = 'slam';
            m.k = phase;
          } else if (a?.k === 'oath') {
            m.act = 'oath';
            m.k = phase;
            if (f.id !== 'yrsa' && f.id !== 'dagny') m.on = 0.6;
          }
          if (u.led && !u.dead && m.act === 'stand') {
            m.act = 'walk';
            f.ph += dt * this.speed * 5;
            m.k = f.ph;
            m.view = 'up';
            f.face = -1;
          }
          if (u.held && !u.dead) m.act = 'kneel';
          else if (u.asked > tau && !u.dead) m.act = 'stand';
          else if (u.stun > tau && !u.dead) {
            m.stun = true;
            f.shake = Math.max(f.shake, 0.3);
          } else if (f.ouch > 0 && m.act !== 'oath' && m.act !== 'slam' && !(m.act === 'strike' && m.k > 0.2))
            m.stun = true;
          f.ouch = Math.max(0, (f.ouch || 0) - dt * Math.max(1, this.speed || 1));
          if (u.dead) {
            f.fell += dt;
            m.dead = true;
            if (f.side) {
              f.alpha = u.riseAt ? 0.3 : clamp(1 - (f.fell - 0.12) * (f.boss ? 1.4 : 2.2), 0, 1);
              f.down = Math.min(1, f.down + dt * 4);
            } else {
              f.down = Math.min(1, f.down + dt * 5);
              f.alpha = clamp(1 - f.fell * 0.5, 0.5, 1);
            }
          } else {
            f.fell = 0;
            f.down = Math.max(0, f.down - dt * 5);
            f.alpha = Math.min(1, f.alpha + dt * 5);
          }
          if ((mode === 'won' || mode === 'choice') && !f.side && !u.dead) {
            const k = clamp(part * 1.4, 0, 1);
            f.lift = Math.abs(S(k * Math.PI * 2 + f.seed)) * 6 * (1 - k);
            m.act = 'cheer';
            m.view = 'down';
            m.rise = null;
            f.face = inward(X);
          }
          if (mode === 'lost' && !f.side) f.alpha = Math.max(0.6, 1 - part * 0.5);
          f.hp += (clamp(u.hp / u.max, 0, 1) - f.hp) * Math.min(1, dt * 18);
          f.lag += (f.hp - f.lag) * Math.min(1, dt * 3.5);
        }
        this.filmed(f, m, dt);
        f.X = X;
        f.Z = Z;
        if (f.boss) f.tall = this.fits(f);
        if (held) {
          f.x = this.drag.x;
          f.y = this.drag.y + 26;
          f.s = kAt(clamp(R.groundAt(f.x, f.y)[1], 0, 6));
        } else {
          f.s = kAt(Z + pZ);
          f.x = xAt(X + pX, Z + pZ);
          f.y = yAt(Z + pZ);
        }
        f.flash = Math.max(0, f.flash - dt * 7);
        f.shake = Math.max(0, f.shake - dt * 3);
      }
      for (const q of this.fx) q.t += dt;
      this.fx = this.fx.filter(q => q.t < q.life);
      if (mode === 'won' || mode === 'lost' || mode === 'choice')
        for (const q of this.shots) {
          q.t0 -= dt * 2.5;
          q.t1 -= dt * 2.5;
        } // the fight's clock has stopped, what is in the air still lands
      this.shots = this.shots.filter(q => tau < q.t1 && mode !== 'march' && mode !== 'place');
      if (this.warn && (tau > this.warn.until + 1 || mode === 'march' || mode === 'place')) this.warn = null;
      this.shakeT = Math.max(0, this.shakeT - dt);
    },
    /* pick the frames that go with what it is doing */
    filmed(f, m, dt) {
      const F = f.film;
      F.face(m.view, f.face);
      if (m.dead) F.play(f.side ? 'hurt' : 'kneel', 0);
      else if (m.stun) F.play('hurt', 0);
      else F.play(m.act, m.k, m.hit);
      if (F.has('down', 'sleep')) {
        f.nap = clamp(
          (f.nap ?? 1) + dt * (!this.woke && (this.mode === 'march' || this.mode === 'place') ? 3 : -2.4),
          0,
          1,
        );
        if (f.nap > 0) {
          const a = F.a;
          F.play('sleep', this.now);
          if (f.nap < 1) {
            F.b = a;
            F.m = 1 - f.nap;
          }
        }
      } // asleep until the fight, or until the story wakes him
      if (m.on > 0 && m.rise !== null && !m.stun && !m.dead) F.aim(m.rise, m.on * (m.far ? 0.35 : 0.75));
      F.step(dt * Math.max(1, this.mode === 'fight' ? this.speed || 1 : 1));
      if (f.u?.mead && this.mode === 'fight') F.roll += S(this.now * 3.4 + f.seed) * 0.16; // nobody stands straight after the dwarves' mead
    },
    fig(uid) {
      const u = this.battle.units[uid];
      return u && (this.figs.get(u.side ? 'f' + uid : u.id) || this.come(u));
    },
    chest(f, h = 52) {
      const K = this.frameSize(f),
        q = f.film?.at('chest', K) || [0, -180 * K];
      return [f.x + q[0], f.y - f.lift + q[1] - (h - 52) * K * 2.2];
    },
    /* a number jumps out beside whoever has been hit or helped, a little further away for as long as another number is still being read there.
       Whatever else reaches the same person within half a second is counted into the number that is already there. Otherwise nobody could read anything late in the game, when everybody strikes and heals at once */
    num(f, x, y, life, o) {
      const what = o.heal ? 'heal' : o.dot ? 'dot' : 'hit',
        write = q => {
          q.text = (q.heal ? '+' : '') + LF.short(q.n);
          q.w = q.text.length * (q.big ? 6.6 : q.dot ? 3.3 : 4.1);
          q.h = q.big ? 22 : 15;
          return q;
        },
        on = this.fx.find(q => q.kind === 'num' && q.f === f && q.what === what && q.t < 0.5);
      if (on) {
        on.n += o.n;
        on.big ||= o.big;
        on.more++;
        on.last = on.t;
        on.life = on.t + life;
        write(on);
        return;
      }
      const { w, h } = write(o);
      let best,
        least = 1e9;
      for (let i = 0; i < 12 && least; i++) {
        const at = o.heal ? [x + (Math.random() - 0.5) * 16 * i, y - i * 7] : this.numAt(f, x, y, i);
        let over = 0;
        for (const q of this.fx) {
          if (q.kind !== 'num' || q.life - q.t < 0.2) continue;
          const dx = w + q.w - Math.abs(q.x - at[0]),
            dy = (h + q.h) / 2 - Math.abs(q.y - rise(q) - at[1]);
          if (dx > 0 && dy > 0) over += dx * dy;
        }
        if (over < least) {
          least = over;
          best = at;
        }
      }
      this.add('num', ...best, life, { ...o, f, what, up: life, more: 0, last: -1 });
    },
    /* where a number starts. A boss is hit so often that the numbers would hide the face, so they rise beside it, left and right in turn. more: how many places were taken already */
    numAt(f, x, y, more) {
      const K = f.boss && f.film && this.frameSize(f),
        h = K && f.film.at('head', K),
        far = Math.min(2, 1 + more * 0.25);
      if (!h)
        return [
          x + (Math.random() - 0.5) * (f.boss ? 74 : 20) * f.k * far,
          y - 22 - Math.random() * (f.boss ? 30 : 6 + more * 4),
        ];
      const tall = Math.max(150, -f.film.top(K)),
        off = LF.foes[f.id]?.giant ? 64 + Math.random() * 40 * far : tall * (0.26 + Math.random() * 0.16 * far);
      this.numSide = -(this.numSide || 1);
      return [f.x + h[0] + this.numSide * off, f.y - f.lift + h[1] + 14 + Math.random() * tall * 0.16 * far];
    },
    /* where a throw or a shot leaves the figure */
    hand(f) {
      const K = this.frameSize(f),
        q = f.film?.at('tip', K) || f.film?.at('L', K);
      if (q) return [f.x + q[0], f.y - f.lift + q[1]];
      const [x, y] = this.chest(f, 58);
      return [x + f.face * 12, y];
    },
    add(kind, x, y, life, o) {
      if (this.fx.length < 90) this.fx.push(Object.assign({ kind, x, y, life, t: 0 }, o));
    },
    /* silver jumps out of whoever has fallen, and flies up to the purse. px, py: where the purse is, in css pixels. A boss leaves more of it.
       embers: how many of those he leaves too, and where they go */
    /* coins burst out at x, y on the board and fly to the purse at px, py on the screen */
    spill(x, y, n, px, py) {
      if (this.calm) return;
      const [X, Y] = this.toScene(px, py);
      for (let i = 0; i < n; i++) {
        const a = Math.random() * 6.283,
          far = 14 + Math.random() * 26;
        this.fx.push({
          kind: 'silver',
          t: -Math.random() * 0.2,
          life: 0.75 + Math.random() * 0.2,
          x,
          y,
          x1: x + Math.cos(a) * far,
          y1: y + S(a) * far * 0.45 - 8,
          X,
          Y,
          r: 6 + Math.random() * 2.5,
          a,
        });
      }
    },
    loot(px, py, embers) {
      if (this.calm) return;
      const [X, Y] = this.toScene(px, py),
        fallen = [...this.figs.values()].filter(f => f.side && f.u?.dead),
        each = clamp(Math.round(13 / (fallen.length || 1)), 2, 6);
      for (const f of fallen)
        for (let i = 0; i < (f.boss ? 18 : each); i++) {
          const a = Math.random() * 6.283,
            far = (12 + Math.random() * 20) * (f.boss ? 1.8 : 1);
          this.fx.push({
            kind: 'silver',
            t: -Math.random() * (f.boss ? 0.4 : 0.14),
            life: 0.7 + Math.random() * 0.16,
            x: f.x,
            y: f.y - 16,
            x1: f.x + Math.cos(a) * far,
            y1: f.y + S(a) * far * 0.35,
            X,
            Y,
            r: 6 + Math.random() * 2,
            a,
          });
        }
      const boss = embers && fallen.find(f => f.boss);
      if (!boss) return;
      const [EX, EY] = this.toScene(...embers.to),
        n = Math.min(9, embers.n);
      for (let i = 0; i < n; i++) {
        const a = (i / n) * 6.283 + 0.4;
        this.fx.push({
          kind: 'silver',
          glows: true,
          t: -0.5 - i * 0.07,
          life: 0.95,
          x: boss.x,
          y: boss.y - 40,
          x1: boss.x + Math.cos(a) * 46,
          y1: boss.y - 44 + S(a) * 26,
          X: EX,
          Y: EY,
          r: 8,
          a,
        });
      }
    },
    /* turn what happened in the fight into sparks, numbers and sounds */
    drain() {
      const ev = this.battle.events;
      if (!ev.length) return;
      const snd = this.sound || (() => {});
      for (const e of ev) {
        VW.event(this, e);
        if (e.k === 'hit') {
          const f = this.fig(e.v),
            s = this.fig(e.u);
          if (!f) continue;
          if (!e.dot) {
            f.flash = Math.max(f.flash, e.shared ? 0.3 : 0.9);
            f.shake = e.big ? 1 : 0.5;
            if (e.big && !f.boss) f.ouch = 0.26;
          }
          const [x, y] = this.chest(f),
            dx = f.x - (s?.x ?? f.x),
            dy = f.y - (s?.y ?? f.y),
            d = Math.hypot(dx, dy) || 1;
          if (!e.shared && !e.dot) {
            this.add('spark', x - (dx / d) * 7, y - (dy / d) * 9, e.big ? 0.34 : 0.22, {
              r: e.big ? 34 : 17,
              a: Math.random() * 3,
            });
            if (s?.film && s.u.reach <= 2)
              this.add('slash', x - (dx / d) * 12, y - (dy / d) * 12, 0.2, {
                r: (e.big ? 44 : 30) * f.s,
                a: Math.atan2(dy, dx) + (Math.random() - 0.5) * 0.7,
              });
          }
          this.num(f, x, y, 0.8, { n: e.n, foe: f.side, big: e.big, dot: e.dot });
          if (e.big) this.shakeT = Math.max(this.shakeT, 0.22);
          if (!e.dot) snd(e.big ? 'crit' : f.side ? 'hit' : 'hurt', f.x);
        } else if (e.k === 'heal') {
          const f = this.fig(e.v);
          if (f && !e.quiet && e.n > f.u.max * 0.025) {
            const [x, y] = this.chest(f, 80);
            this.num(f, x, y, 0.9, { n: e.n, heal: true });
            this.add('mend', f.x, f.y, 0.7, {});
          }
        } else if (e.k === 'shot') {
          const a = this.fig(e.u),
            b = this.fig(e.v);
          if (a && b) {
            const [x0, y0] = this.hand(a);
            this.shots.push({ x0, y0, b, t0: e.t, t1: e.at, kind: e.kind });
            snd('shot', a.x);
          }
        } else if (e.k === 'fall') {
          const f = this.fig(e.v);
          if (f) {
            const [x, y] = this.chest(f, 36);
            for (let i = 0; i < (f.boss ? 26 : 9); i++)
              this.add(
                'flake',
                x + (Math.random() - 0.5) * 30 * f.k,
                y + (Math.random() - 0.5) * 46 * f.k,
                0.7 + Math.random() * 0.6,
                {
                  vx: (Math.random() - 0.5) * 60,
                  vy: -20 - Math.random() * 50,
                  r: 2 + Math.random() * 5,
                  a: Math.random() * 6,
                  ink: f.side,
                },
              );
            snd(f.side ? 'fall' : 'down', f.x);
            if (f.boss) {
              this.shakeT = 0.7;
              snd('heavy', f.x);
              if (!f.u.riseAt && !this.battle.units.some(u => u.side && u.boss && !u.dead)) {
                f.flash = 1;
                this.lookAt(f, 0.1, 0.8, true);
                this.add('glory', x, y, 1.5, {});
                this.add('ring', f.x, f.y, 0.9, { col: '#ffd48a', r: 110 });
              }
            }
          }
        } else if (e.k === 'hole') {
          const p = this.pits.find(q => q.c === e.c && q.r === e.r),
            f = this.fig(e.u);
          if (p) p.open = 1;
          if (f) {
            f.alpha = 0.1;
            f.down = 0;
            this.add('ring', cellX(e.c, e.r), footY(e.c), 0.7, { col: '#bfe6f4', r: 40 });
            for (let i = 0; i < 8; i++) this.puff(e.c, e.r);
          }
          snd('fall', cellX(e.c, e.r));
        } else if (TR.event(this, e, snd)) continue;
        else if (e.k === 'shut') {
          const p = this.pits.find(q => q.c === e.c && q.r === e.r);
          if (p) p.shut = 1;
          this.add('ring', cellX(e.c, e.r), footY(e.c), 0.6, { col: '#ffe2a0', r: 30 });
          snd('place', cellX(e.c, e.r));
        } else if (e.k === 'rise') {
          const f = this.fig(e.u);
          if (f) {
            f.alpha = 0.2;
            f.down = 1;
            this.add('ring', f.x, f.y, 0.6, { col: '#7cc4dc', r: 30 });
          }
        } else if (e.k === 'warn') {
          this.warn = e;
          e.from = e.t;
          const f = this.fig(e.u);
          if (f) this.say(f, e.says, '#8c2a22', 1.6);
          snd('warn');
        } else if (e.k === 'broken') {
          this.warn = null;
          const f = this.fig(e.u);
          if (f) this.say(f, 'Stopped', '#3a6a64', 1);
        } else if (e.k === 'trick') this.trick(e, snd);
        else if (e.k === 'oath') {
          const f = this.fig(e.u),
            h = LF.heroes[f.id],
            first = VW.begin(this, f);
          this.say(f, h.oath.says, h.field[0], 1.5, true);
          snd(f.id, f.x, first ? 1 : 0.5);
          this.onOath?.(f.id);
          if (this.battle.units.some(u => u.boss)) this.hold = 0.12;
        } else if (e.k === 'net') snd('net');
        else if (e.k === 'slam') {
          const f = this.fig(e.u);
          if (!f) continue;
          this.add('crack', f.x, f.y, 0.8, { r: 74 });
          this.shakeT = 0.4;
          for (let i = 0; i < 12; i++)
            this.add('flake', f.x + (Math.random() - 0.5) * 60, f.y - 4, 0.6, {
              vx: (Math.random() - 0.5) * 160,
              vy: -70 - Math.random() * 60,
              r: 2 + Math.random() * 4,
              a: 0,
              dust: true,
            });
          snd('heavy', f.x);
        } else if (e.k === 'leap') snd('leap');
        else if (e.k === 'block') {
          const w = this.battle.wall?.cells?.[0];
          if (w) this.add('spark', cellX(...w), footY(w[0]) - 18, 0.22, { r: 13, a: 1 });
          snd('block', w ? cellX(...w) : W / 2);
        } else if (e.k === 'table') {
          snd('heavy');
          for (const [c, r] of e.cells) for (let i = 0; i < 4; i++) this.puff(c, r);
        } else if (e.k === 'barrel') {
          const a = this.fig(e.u);
          if (a) {
            const [x0, y0] = this.hand(a);
            this.shots.push({ x0, y0, x1: cellX(e.c, e.r), y1: footY(e.c) - 8, t0: e.t, t1: e.at, kind: 'barrel' });
          }
          snd('shot');
        } else if (e.k === 'blaze') snd('feed');
        else if (e.k === 'half') {
          const f = this.fig(e.v);
          if (f) this.add('ring', f.x, f.y, 0.5, { col: '#efe6d2', r: 20 });
        } else if (e.k === 'broth') {
          const a = this.fig(e.u),
            f = this.fig(e.v);
          if (f) {
            if (a && a !== f) {
              const [x0, y0] = this.hand(a);
              this.shots.push({ x0, y0, b: f, t0: e.t, t1: e.t + 0.34, kind: 'broth' });
            }
            this.add('mend', f.x, f.y, 0.8, { warm: true, t: a === f ? 0 : -0.34 });
          }
        }
      }
      ev.length = 0;
    },
    puff(c, r) {
      this.add('flake', cellX(c, r) + (Math.random() - 0.5) * 40, footY(c) - 2, 0.5, {
        vx: (Math.random() - 0.5) * 90,
        vy: -40 - Math.random() * 60,
        r: 2 + Math.random() * 3,
        a: 0,
        dust: true,
      });
    },
    trick(e, snd) {
      this.warn = null;
      if (TR.land(this, e, snd)) return;
      const f = this.fig(e.u);
      snd('heavy');
      this.shakeT = 0.45;
      this.warn = null;
      if (e.kind === 'half') {
        const v = this.fig(e.v);
        if (v) {
          this.add('ring', v.x, v.y, 0.7, { col: '#ffd48a', r: 44 });
          this.say(v, 'Half', '#8c5a1c', 1.2);
        }
        return;
      }
      if (e.kind === 'spear' && f) this.add('lance', 0, 0, 0.4, { X: e.cells[0][1] - 2, Z: f.Z });
      if (e.kind === 'sweep') this.add('arc', 0, 0, 0.42, { Z: e.cells[0][0] + FEET });
      if (e.kind === 'breath') this.add('gust', 0, 0, 0.9, {});
      if (e.kind !== 'rise') for (const [c, r] of e.cells) for (let i = 0; i < 3; i++) this.puff(c, r);
    },
    say(f, text, col, life, own) {
      this.fx = this.fx.filter(q => q.kind !== 'say' || q.f !== f);
      this.fx.push({ kind: 'say', f, text, col, life, t: 0, own });
    },

    /* ---------- drawing ---------- */
    draw() {
      const c = this.c,
        s = this.dpr * this.scale;
      if (!s) return;
      c.setTransform(1, 0, 0, 1, 0, 0);
      c.fillStyle = '#2a1c3a';
      c.fillRect(0, 0, this.canvas.width, this.canvas.height);
      const shk = this.calm ? 0 : this.shakeT,
        sx = shk ? S(this.now * 71) * 5 * shk : 0,
        sy = shk ? S(this.now * 93) * 4 * shk : 0,
        eye = !this.calm && this.closeUp,
        z = eye
          ? 1 + eye.near * ease(Math.min(1, eye.t / 0.22)) * (1 - ease(clamp((eye.t - eye.till) / 0.7, 0, 1)))
          : 1;
      c.setTransform(
        s * z,
        0,
        0,
        s * z,
        (sx + (eye ? eye.x * (1 - z) : 0)) * s,
        (sy + (eye ? eye.y * (1 - z) : 0)) * s,
      );
      c.imageSmoothingQuality = 'high';
      if (LF.place.ready(this.place?.realm)) this.shown = this.place.realm;
      const r = this.shown,
        art = r && LF.place.ready(r);
      if (art) {
        LF.place.sky(
          c,
          r,
          clamp(this.along || 0, 0, 1),
          this.battle?.units.some(u => u.id === 'fenrir') ? null : { now: this.now, up: this.headUp },
          s,
          ease(this.day),
        );
        LF.place.ground(c, r, this.world, this.mile - this.world + 8.6, s, ease(this.day));
        LF.place.ripples(c, r, this.world, this.now);
      } else {
        c.fillStyle = '#2a1c3a';
        c.fillRect(0, 0, W, V.H);
      }
      this.board(c);
      VW.floor(this, c);
      const list = [...this.figs.values()].filter(f => f.ready && f.alpha > 0.01 && !this.hidden(f)),
        top = f => this.drag?.id === f.id;
      // far things first: roadside, cairns, people, walls and fires share one order
      const all = [];
      if (art) this.painted(all, c, r, s);
      TR.standing(this, all, c);
      VW.standing(this, all, c);
      for (const f of list)
        if (!top(f)) {
          this.shadow(c, f);
          all.push([
            R.groundAt(f.x, Math.max(f.y, V.top - 1))[1] > 7 || f.y < V.top ? f.Z : R.groundAt(f.x, f.y)[1],
            () => this.figure(c, f),
          ]);
        }
      const b = this.battle;
      if (b && this.mode === 'fight') {
        if (b.wall && b.wall.till > this.tau) {
          const cells = this.tableAt(b.wall);
          all.push([Math.max(...cells.map(q => q[0])) + 0.6, () => this.wall(c, cells)]);
        }
        for (const q of b.fires || [])
          for (const [k, l] of q.cells)
            for (const [x, z, s] of [
              [-0.24, 0.62, 19],
              [0.2, 0.42, 30],
            ])
              all.push([k + z, () => this.fire(c, xAt(l - 2 + x, k + z), yAt(k + z) + 6, s * kAt(k), k + l * 2 + z)]);
      }
      all.sort((a, z) => z[0] - a[0]);
      for (const q of all) q[1]();
      for (const f of list)
        if (top(f)) {
          this.landing(c);
          this.shadow(c, f);
          this.figure(c, f);
        }
      for (const q of this.shots) this.shot(c, q);
      this.effects(c, true);
      if (art) this.weather(c);
      if (z > 1) {
        // it gets darker around him
        const g = c.createRadialGradient(eye.x, eye.y, 100, eye.x, eye.y, 460);
        g.addColorStop(0, 'rgba(20,6,32,0)');
        g.addColorStop(1, `rgba(20,6,32,${(0.72 * (z - 1)) / eye.near})`);
        c.fillStyle = g;
        c.fillRect(-20, -20, W + 40, this.H + 40);
      }
      for (const f of list)
        if (this.mode === 'fight' || this.mode === 'won' || this.mode === 'lost') this.bars(c, f);
        else if (!f.side && this.mode === 'place') this.tag(c, f, list);
      this.effects(c, false);
      LF.magpie.draw(c);
      if (eye?.last && eye.t < 0.16) {
        c.fillStyle = `rgba(255,246,224,${0.5 * (1 - eye.t / 0.16)})`;
        c.fillRect(-20, -20, W + 40, this.H + 40);
      }
    },
    /* what stands along a painted road: trees and rocks, a cairn at every board, a fire at both its far corners, a gate before a boss. Whatever stands past the board is behind everybody,
     so it is kept as layers, with only the far fires drawn anew between them. The rest goes into `all`, to be sorted in between the fighters. A thing is [how far up the road, draw, does it move] */
    painted(all, c, r, s) {
      const P = LF.place,
        now = this.now,
        w = this.world,
        set = at => at !== null && at !== undefined && !isNaN(at),
        here = [this.before, this.mile, this.mile + AHEAD],
        things = [],
        lit = [];
      for (const [n, X, Z, flip, size] of R.pieces(r, w)) things.push([Z, x => P.piece(x, r, n, X, Z, flip, size)]);
      if (P.art(r).gate) {
        const Z = this.mile - w + 8.6;
        things.push([Z, x => P.gate(x, r, Z)]);
      }
      for (const [on, X, Z] of R.cairns(w, this.before, this.mile, this.mode === 'won' || this.mode === 'choice')) {
        const k = kAt(Z),
          x = xAt(X, Z),
          y = yAt(Z);
        things.push([Z, x => P.piece(x, r, 'cairn', X, Z)]);
        if (on)
          lit.push(
            [Z + 0.001, () => P.glow(c, x, y, 60 * k, 0.45)],
            [Z - 0.001, () => P.flame(c, x, y - 66 * k * V.fig, 62 * k * V.fig, now, 3)],
          );
      }
      for (const at of here)
        if (set(at))
          for (const q of [-1, 1]) {
            const Z = at - w + 5.2,
              X = q < 0 && P.water(r) ? -2.86 : q * 2.98;
            if (Z > -3 && Z < 22) things.push([Z + 0.01, x => P.brazier(x, r, X, Z, now, q + 2), !P.cold(r)]);
          }
      // a gate at the far end of every fifth board
      if (this.cairn)
        for (const [i, at] of here.entries())
          if ((this.cairn - 1 + i) % 5 === 0 && set(at))
            things.push([at - w + 8.4, x => P.piece(x, r, 'gate', 0, at - w + 8.4)]);
      const far = things.filter(q => q[0] >= 7).sort((a, z) => z[0] - a[0]);
      for (let i = 0, n = 0; i < far.length;) {
        if (far[i][2]) {
          far[i++][1](c);
          continue;
        }
        const from = i;
        while (i < far.length && !far[i][2]) i++;
        const some = far.slice(from, i);
        P.still(
          c,
          'beyond' + n++,
          [r, w.toFixed(3), this.before, this.mile, this.cairn, some.length],
          s,
          -8,
          V.top + 12,
          x => {
            for (const q of some) q[1](x);
          },
        );
      }
      for (const [Z, draw] of lit)
        if (Z >= 7) draw();
        else all.push([Z, draw]);
      for (const [Z, draw] of things) if (Z < 7 && Z > -4) all.push([Z, () => draw(c)]);
    },
    /* a small standing flame */
    fire(c, x, y, s, seed) {
      if (LF.place.flame(c, x, y + s * 0.3, s * 2.9, this.now, seed)) return;
      const t = this.now * 9 + seed * 2.1;
      for (const [col, m, h] of [
        ['#8c2f14', 1.15, 1.2],
        ['#e8742c', 0.92, 1],
        ['#ffd48a', 0.5, 0.58],
      ]) {
        const w = s * m,
          H = s * 2.1 * h * (0.86 + 0.14 * S(t * 1.3 + m * 5)),
          l = S(t + m * 3) * s * 0.26;
        c.fillStyle = col;
        c.beginPath();
        c.moveTo(x - w * 0.7, y);
        c.quadraticCurveTo(x - w, y - H * 0.42, x + l * 0.5 - w * 0.16, y - H * 0.6);
        c.quadraticCurveTo(x + l * 0.3, y - H * 0.8, x + l, y - H);
        c.quadraticCurveTo(x + w * 0.5 + l * 0.3, y - H * 0.62, x + w * 0.84, y - H * 0.36);
        c.quadraticCurveTo(x + w * 0.8, y, x, y + 1);
        c.fill();
      }
    },
    /* Hakon's table on its edge. With a giant right in front of him it has no square to stand on, and he holds it up close */
    tableAt(w) {
      if (w.cells.length) return w.cells;
      const { c, r } = this.battle.units.find(u => u.uid === w.by);
      return [r - 1, r, r + 1].filter(q => q >= 0 && q < 5).map(q => [c + 0.23, q]);
    },
    wall(c, cells) {
      const cs = cells.slice().sort((a, b) => a[1] - b[1]),
        Z = cs[0][0] + 0.62,
        k = kAt(Z) * V.fig,
        x0 = xAt(cs[0][1] - 2.46, Z),
        x1 = xAt(cs[cs.length - 1][1] - 1.54, Z),
        up = clamp((this.tau - this.battle.wall.from) / 2.2, 0, 1),
        y = yAt(Z),
        h = 58 * k * (up + 0.22 * S(up * Math.PI)); // it comes up with a bang and settles
      c.fillStyle = 'rgba(18,8,24,.34)';
      c.beginPath();
      c.ellipse((x0 + x1) / 2, y + 2, (x1 - x0) / 2 + 8, 9 * k, 0, 0, 7);
      c.fill();
      c.fillStyle = INK;
      c.beginPath();
      c.roundRect(x0 - 2.5, y - h - 2.5, x1 - x0 + 5, h + 5, 5);
      c.fill();
      // four long planks, seen from below
      for (let i = 0; i < 4; i++) {
        const t = y - h + (i * h) / 4;
        c.fillStyle = ['#c08d57', '#a87a48', '#96693c', '#835a33'][i];
        c.fillRect(x0, t + 0.8, x1 - x0, h / 4 - 1.2);
        c.fillStyle = 'rgba(58,28,20,.35)';
        c.fillRect(x0 + ((i * 37) % 60) + 12, t + h * 0.12, 34, 1.2);
        c.fillRect(x1 - ((i * 53) % 70) - 48, t + h * 0.16, 28, 1.2);
      }
      c.fillStyle = 'rgba(255,240,206,.75)';
      c.fillRect(x0 + 2, y - h + 0.6, x1 - x0 - 4, 1.8);
      // the crosspieces with their nails, and two of the legs sticking out
      for (const p of [0.16, 0.84]) {
        const x = lerp(x0, x1, p);
        c.fillStyle = INK;
        c.fillRect(x - 7 * k, y - h * 0.94, 14 * k, h * 0.88);
        c.fillStyle = '#6d4525';
        c.fillRect(x - 5.4 * k, y - h * 0.92, 10.8 * k, h * 0.84);
        c.fillStyle = INK;
        c.beginPath();
        c.arc(x, y - h * 0.5, 8.6 * k, 0, 7);
        c.fill();
        c.fillStyle = '#d3a267';
        c.beginPath();
        c.arc(x, y - h * 0.5, 6.8 * k, 0, 7);
        c.fill();
        c.strokeStyle = 'rgba(94,54,28,.8)';
        c.lineWidth = 1;
        c.beginPath();
        c.arc(x, y - h * 0.5, 3.6 * k, 0, 7);
        c.stroke();
        c.fillStyle = '#f0d9a8';
        for (const q of [0.8, 0.2]) {
          c.beginPath();
          c.arc(x, y - h * q, 1.7 * k, 0, 7);
          c.fill();
        }
      }
    },
    weather(c) {
      const L = air(this.place.realm),
        b = this.now % 11,
        back = b > 9.6 ? S(((b - 9.6) / 1.4) * Math.PI) * (L.gust ?? 0.3) : 0,
        move = this.mode === 'march' ? 4 * this.part * (1 - this.part) : 0,
        dt = Math.min(0.05, this.now - (this.wt || this.now)),
        H = V.H,
        end = H - this.dock + 6,
        fall = L.fall ?? 26,
        side = L.side ?? 14,
        big = L.size || 1,
        up = fall < 0;
      this.wt = this.now;
      c.fillStyle = L.snow || '#ffffff';
      for (const p of this.snow.slice(0, Math.round(SNOW * (L.many || 1)))) {
        p.x += (-side * p.z + (p.x - W / 2) * 0.5 * move + back * 120 * p.z + S(this.now * 1.4 + p.p) * 6) * dt * 1.2;
        p.y += (fall + (up ? 40 : 120) * move) * p.z * dt;
        if (p.y > end) {
          p.y = -8;
          p.x = Math.random() * W;
        } else if (p.y < -10) {
          p.y = end;
          p.x = Math.random() * W;
        }
        if (p.x < -4) p.x += W + 8;
        if (p.x > W + 4) p.x -= W + 8;
        const z = (0.6 + p.z * 0.9) * big,
          on = L.glow ? 0.5 + 0.5 * S(this.now * (1.1 + p.z) + p.p * 9) : 1;
        c.globalAlpha = (0.3 + 0.45 * p.z) * on;
        if (L.glow) {
          c.globalAlpha *= 0.3;
          c.beginPath();
          c.arc(p.x, p.y, z * 3.2, 0, 7);
          c.fill();
          c.globalAlpha = Math.min(1, 0.3 + 0.8 * p.z) * on;
        }
        c.beginPath();
        c.ellipse(p.x, p.y, z, z * (fall > 50 ? 3.4 : 1 + move * 1.4), 0, 0, 7);
        c.fill();
      }
      c.globalAlpha = 1;
    },
    /* one square as a path */
    quad(c, k, r, inset = 0) {
      const y0 = yAt(k + 1) + inset,
        y1 = yAt(k) - inset;
      c.beginPath();
      c.moveTo(xAt(r - 2.5, k + 1) + inset, y0);
      c.lineTo(xAt(r - 1.5, k + 1) - inset, y0);
      c.lineTo(xAt(r - 1.5, k) - inset, y1);
      c.lineTo(xAt(r - 2.5, k) + inset, y1);
      c.closePath();
    },
    /* the tafl board scratched into the snow */
    board(c) {
      const on = this.mode === 'march' ? clamp((this.part - 0.72) / 0.28, 0, 1) : 1,
        arrange = this.mode === 'place';
      if (on <= 0) return;
      c.save();
      c.lineCap = 'round';
      if (arrange) {
        const p = 0.5 + 0.5 * S(this.now * 3);
        for (let r = 0; r < 5; r++)
          for (let k = 0; k < 7; k++) {
            if (k === 3) continue;
            const over = this.drag?.cell && this.drag.cell[0] === k && this.drag.cell[1] === r;
            this.quad(c, k, r);
            c.fillStyle =
              k > 3
                ? `rgba(120,24,60,${0.1 + ((k + r) % 2) * 0.05})`
                : over
                  ? 'rgba(255,214,130,.62)'
                  : `rgba(255,232,190,${0.13 + 0.07 * p + ((k + r) % 2) * 0.07})`;
            c.fill();
          }
      }
      if (!arrange)
        for (let r = 0; r < 5; r++)
          for (let k = 0; k < 7; k++)
            if ((k + r) % 2 === 0) {
              this.quad(c, k, r);
              c.fillStyle = `rgba(255,232,206,${0.085 * on})`;
              c.fill();
            }
      for (const [k, r] of this.gold)
        this.coin(c, k, r, on * clamp((this.now - (this.gilt?.get(k + ',' + r) ?? -9)) * 3, 0, 1));
      for (const p of this.pits) this.pit(c, p, on);
      TR.under(this, c);
      // the High Seat: a golden knot
      const held =
        this.battle?.units.some(u => !u.dead && u.side === 0 && u.c === 3 && u.r === 2) && this.mode === 'fight';
      this.quad(c, 3, 2, 1);
      c.fillStyle = held
        ? `rgba(255,206,110,${(0.42 + 0.08 * S(this.now * 5)) * on})`
        : `rgba(255,214,140,${0.2 * on})`;
      c.fill();
      c.save();
      c.translate(W / 2, (yAt(4) + yAt(3)) / 2);
      c.scale(kAt(3.5) * V.fig, kAt(3.5) * V.fig * 0.68);
      c.strokeStyle = `rgba(${held ? '255,244,206' : '250,206,120'},${(held ? 0.95 : 0.85) * on})`;
      c.lineWidth = 1.7;
      for (let i = 0; i < 8; i++) {
        c.beginPath();
        c.ellipse(0, -11, 5.2, 10, 0, 0, 7);
        c.stroke();
        c.rotate(Math.PI / 4);
      }
      c.beginPath();
      c.arc(0, 0, 5, 0, 7);
      c.stroke();
      c.restore();
      TR.ground(this, c, on);
      if (this.warn) {
        const w = this.warn,
          [fill, line] = TR.hue(w.kind),
          k = clamp((this.tau - w.from) / (w.until - w.from), 0, 1),
          blink = 0.5 + 0.5 * S(this.now * 18);
        for (const [a, r] of TR.lit(this, w)) {
          this.quad(c, a, r, 1);
          c.fillStyle = `rgba(${fill},${0.24 + 0.3 * k + 0.1 * blink * k})`;
          c.fill();
          c.save();
          c.clip();
          c.strokeStyle = `rgba(${line},${0.35 + 0.4 * k})`;
          c.lineWidth = 2;
          c.beginPath();
          const X = cellX(a, r),
            Y = footY(a);
          for (let i = -7; i < 8; i++) {
            c.moveTo(X + i * 11 - 34, Y + 34);
            c.lineTo(X + i * 11 + 34, Y - 56);
          }
          c.stroke();
          c.restore();
        }
      }
      // the lines, and a stud where they cross
      c.strokeStyle = `rgba(92,40,70,${0.28 * on})`;
      c.lineWidth = 3;
      this.lines(c);
      c.strokeStyle = `rgba(243,193,104,${0.86 * on})`;
      c.lineWidth = 1.35;
      this.lines(c);
      c.fillStyle = `rgba(255,222,150,${on})`;
      c.beginPath();
      for (let k = 0; k <= 7; k++)
        for (let i = 0; i <= 5; i++) {
          const x = xAt(i - 2.5, k),
            y = yAt(k),
            q = 2 * kAt(k);
          c.moveTo(x + q, y);
          c.arc(x, y, q, 0, 7);
        }
      c.fill();
      c.restore();
    },
    /* a hole in the ice. Something is under it until somebody stands on it, or until it has come out */
    pit(c, p, on) {
      const k = kAt(p.c + 0.5),
        x = xAt(p.r - 2, p.c + 0.5),
        y = (yAt(p.c) + yAt(p.c + 1)) / 2,
        w = V.cell * k * 0.43,
        h = (yAt(p.c) - yAt(p.c + 1)) * 0.42,
        t = this.now;
      c.save();
      c.globalAlpha = on;
      c.fillStyle = 'rgba(240,250,255,.85)';
      c.beginPath();
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * 6.283,
          q = 1.1 + 0.1 * S(i * 5.3 + p.r * 3 + p.c);
        c.lineTo(x + Math.cos(a) * w * q, y + S(a) * h * q);
      }
      c.fill();
      const g = c.createRadialGradient(x, y + h * 0.3, 0, x, y, w);
      g.addColorStop(0, '#0a1626');
      g.addColorStop(0.7, '#12314a');
      g.addColorStop(1, '#2f7088');
      c.fillStyle = g;
      c.beginPath();
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * 6.283,
          q = 0.95 + 0.07 * S(i * 5.3 + p.r * 3 + p.c);
        c.lineTo(x + Math.cos(a) * w * q, y + S(a) * h * q);
      }
      c.fill();
      if (!p.open && !p.shut) {
        c.fillStyle = 'rgba(214,242,252,.8)';
        for (let i = 0; i < 4; i++) {
          const a = (t * 0.55 + i * 0.27 + p.r * 0.13) % 1;
          c.globalAlpha = on * S(a * Math.PI) * 0.9;
          c.beginPath();
          c.arc(x + S(i * 2.4 + p.c) * w * 0.5, y + h * 0.3 - a * h * 0.8, (1.2 + (i % 3)) * k, 0, 7);
          c.fill();
        }
        const b = clamp(S(t * 1.3 + p.r) * 1.4 - 0.4, 0, 1);
        c.globalAlpha = on * b;
        c.fillStyle = '#dff6ff';
        for (const s of [-1, 1]) {
          c.beginPath();
          c.ellipse(x + s * w * 0.16, y, 2.4 * k, 1.7 * k, 0, 0, 7);
          c.fill();
        }
      }
      c.restore();
    },
    /* cursed gold: a square that pays, and then takes it back */
    coin(c, k, r, on) {
      const x = cellX(k, r),
        y0 = yAt(k + 1),
        y1 = yAt(k),
        t = this.now,
        seed = k * 7 + r;
      c.save();
      this.quad(c, k, r, 1);
      const g = c.createLinearGradient(x - 40, y0, x + 40, y1),
        s = (t * 0.22 + seed * 0.17) % 1.6;
      g.addColorStop(0, `rgba(214,140,28,${0.72 * on})`);
      g.addColorStop(clamp(s - 0.3, 0, 1), `rgba(240,178,52,${0.78 * on})`);
      g.addColorStop(clamp(s, 0, 1), `rgba(255,242,170,${0.92 * on})`);
      g.addColorStop(clamp(s + 0.3, 0, 1), `rgba(240,178,52,${0.78 * on})`);
      g.addColorStop(1, `rgba(200,122,20,${0.72 * on})`);
      c.fillStyle = g;
      c.fill();
      c.clip();
      for (let i = 0; i < 9; i++) {
        const p = R.rnd(seed * 31 + i, 7),
          q = R.rnd(seed * 31 + i, 8),
          z = kAt(k + 1 - q),
          X = xAt(r - 2.5 + 0.1 + p * 0.8, k + 1 - q),
          Y = lerp(y0, y1, q);
        c.globalAlpha = on;
        c.fillStyle = '#a4640c';
        c.beginPath();
        c.ellipse(X, Y + 1.4 * z, 5 * z, 2.8 * z, 0, 0, 7);
        c.fill();
        c.fillStyle = i % 3 ? '#f8c84a' : '#ffe489';
        c.beginPath();
        c.ellipse(X, Y, 5 * z, 2.8 * z, 0, 0, 7);
        c.fill();
      }
      c.restore();
      const a = (t * 0.8 + seed * 0.37) % 2.2;
      if (a < 1) {
        const X = x + (R.rnd(seed, Math.floor((t * 0.8 + seed * 0.37) / 2.2) % 9) - 0.5) * 40,
          Y = lerp(y0, y1, 0.5),
          z = S(a * Math.PI) * 6;
        c.save();
        c.globalAlpha = on;
        c.fillStyle = '#fffbe0';
        c.translate(X, Y);
        c.beginPath();
        for (let i = 0; i < 8; i++) {
          const q = (i / 8) * 6.283,
            l = i % 2 ? z * 0.22 : z;
          c.lineTo(Math.cos(q) * l, S(q) * l);
        }
        c.fill();
        c.restore();
      }
    },
    lines(c) {
      c.beginPath();
      for (let i = 0; i <= 5; i++) {
        c.moveTo(xAt(i - 2.5, 0), yAt(0));
        c.lineTo(xAt(i - 2.5, 7), yAt(7));
      }
      for (let k = 0; k <= 7; k++) {
        c.moveTo(xAt(-2.5, k), yAt(k));
        c.lineTo(xAt(2.5, k), yAt(k));
      }
      c.stroke();
    },
    /* while arranging, mark where the hero in hand would land */
    landing(c) {
      const d = this.drag;
      if (!d?.cell || d.cell[0] > 2) return;
      const x = cellX(...d.cell),
        y = footY(d.cell[0]);
      c.strokeStyle = '#fff0cf';
      c.lineWidth = 2.4;
      c.beginPath();
      c.ellipse(x, y, 23, 9, 0, 0, 7);
      c.stroke();
    },
    shadow(c, f) {
      const K = (this.frameSize(f) / LF.Film.PX) * (LF.film[f.id].wide || 1) * (f.boss ? f.k : 1),
        g = 1 / (1 + f.lift * 0.02);
      for (const [w, a] of [
        [31, 0.15],
        [24, 0.2],
      ]) {
        c.fillStyle = `rgba(44,18,60,${a * f.alpha * g})`;
        c.beginPath();
        c.ellipse(f.x - 2 * K, f.y + 3 * K, w * K * g, w * 0.4 * K * g, -0.06, 0, 7);
        c.fill();
      }
    },
    figure(c, f) {
      const sh = f.shake > 0.02 && !this.calm ? S(this.now * 60 + f.seed) * f.shake * 2.4 : 0,
        K = this.frameSize(f),
        fall = f.down && f.side ? f.down * 0.32 * f.film.flip : 0,
        deep = f.sunk > 0.01;
      if (this.picked === f.id) {
        c.strokeStyle = '#ffe9b8';
        c.lineWidth = 2.6;
        c.beginPath();
        c.ellipse(f.x, f.y, 27 * f.s, 10 * f.s, 0, 0, 7);
        c.stroke();
      }
      if (deep) {
        c.save();
        c.beginPath();
        c.rect(f.x - 200, f.y - 500, 400, 505);
        c.clip();
      } // half under the ground: nothing shows below it
      this.anger(c, f);
      VW.behind(this, c, f);
      f.film.roll += fall;
      f.film.draw(
        c,
        f.x + sh,
        f.y - f.lift + (f.side ? f.down * 8 : 0) + f.sunk * 330 * K,
        K,
        f.alpha,
        f.flash * (f.film.huge ? 0.1 : f.boss ? 0.3 : 0.8),
      );
      f.film.roll -= fall;
      if (deep) c.restore();
      TR.feet(this, c, f);
      this.marks(c, f);
      VW.front(this, c, f);
    },
    /* most bosses hit harder with every second. It shows: red light behind them and on the ground, swelling with each beat, and sparks that fly off */
    anger(c, f) {
      const b = this.battle;
      if (!f.boss || !b?.swells || this.mode !== 'fight' || !f.u || f.u.dead) return;
      const second = this.tau / LF.Battle.STEPS,
        whole = Math.floor(second),
        much = clamp((Math.log(b.swells) * whole) / 1.8, 0, 1); // 1.8: six times as strong as at the start
      if (!much) return;
      const beat = this.calm ? 0 : (1 - (second - whole)) ** 3,
        [, , w, h] = LF.film[f.id].down.idle1,
        tall = f.y - this.headY(f),
        wide = (tall * w) / h,
        grow = 0.62 + 0.14 * much + 0.07 * beat,
        a = (0.3 + 0.7 * much) * (0.8 + 0.2 * beat) * f.alpha;
      const light = (x, y, rx, ry, a) => {
        const g = c.createRadialGradient(0, 0, 0, 0, 0, 1);
        g.addColorStop(0, `rgba(255,70,34,${a})`);
        g.addColorStop(0.6, `rgba(255,50,30,${a * 0.62})`);
        g.addColorStop(1, 'rgba(255,30,30,0)');
        c.save();
        c.globalCompositeOperation = 'lighter';
        c.translate(x, y);
        c.scale(rx, ry);
        c.fillStyle = g;
        c.fillRect(-1, -1, 2, 2);
        c.restore();
      };
      light(f.x, f.y - tall * 0.5, wide * grow + 26, tall * grow + 26, a * 0.75);
      light(f.x, f.y, wide * 0.7, 46 * f.s, a * 0.6);
      if (f.beat === whole) return;
      f.beat = whole;
      for (let i = 0; i < 4 + 9 * much; i++) {
        const side = Math.random() * 2 - 1;
        this.add(
          'cinder',
          f.x + side * wide * 0.5,
          f.y - tall * (0.1 + 0.8 * Math.random()),
          0.8 + Math.random() * 0.7,
          { vx: side * 30, vy: -36 - Math.random() * 50, r: 1.6 + Math.random() * 2.2 },
        );
      }
    },
    /* what a fighter carries besides itself: a pledge, fire, ice, a net */
    marks(c, f) {
      const u = f.u;
      if (this.mode === 'fight' && u && !u.dead) {
        TR.marks(this, c, f);
        if (u.pledge > this.tau || u.toughTill > this.tau) VW.shell(this, c, f);
        if (u.burn) this.fire(c, f.x + S(this.now * 3 + f.seed) * 6, f.y - 26 * f.s, 9 * f.s, f.seed);
        if (u.slowTill > this.tau) {
          c.fillStyle = 'rgba(190,232,244,.9)';
          for (let i = 0; i < 3; i++) {
            const a = this.now * 2 + i * 2.1;
            c.fillRect(f.x + Math.cos(a) * 15, f.y - 12 - i * 14 + S(a) * 4, 3, 3);
          }
        }
        if (u.hasteTill > this.tau && !u.side) VW.haste(this, c, f);
        if (u.mend?.length) {
          c.fillStyle = 'rgba(255,236,206,.8)';
          for (let i = 0; i < 2; i++) {
            const a = (this.now * 0.8 + i * 0.5) % 1;
            c.globalAlpha = 1 - a;
            c.beginPath();
            c.arc(f.x - 8 + i * 15 + S(a * 7) * 3, f.y - 40 - a * 40, 2.6, 0, 7);
            c.fill();
          }
          c.globalAlpha = 1;
        }
      }
    },
    headY(f) {
      const K = this.frameSize(f);
      return f.y - f.lift + (f.film ? f.film.top(K) : -330 * K) - 9 * f.s;
    },
    bars(c, f) {
      const u = f.u;
      if (!u || u.dead || u.boss) return;
      const w = 40 * Math.max(0.8, f.s),
        x = f.x - w / 2,
        y = this.headY(f) - 6,
        foe = f.side,
        bar = (col, a, h, k) => {
          if (k <= 0.01) return;
          c.fillStyle = col;
          c.beginPath();
          c.roundRect(x, y + a, Math.max(h, w * Math.min(1, k)), h, h / 2);
          c.fill();
        };
      c.globalAlpha = f.alpha;
      c.fillStyle = 'rgba(27,15,32,.92)';
      c.beginPath();
      c.roundRect(x - 1.4, y - 1.4, w + 2.8, foe ? 6.2 : 9.2, 3.1);
      c.fill();
      bar('#fff1d6', 0, 3.4, f.lag);
      bar(foe ? '#e2523f' : f.hp < 0.35 ? '#f0a83c' : '#84cc7e', 0, 3.4, f.hp);
      c.fillStyle = 'rgba(255,255,255,.28)';
      c.fillRect(x + 1, y + 0.4, Math.max(0, w * f.hp - 2), 1);
      if (u.shield > 0) bar('#d8f1ff', 0, 1.6, u.shield / u.max);
      if (!foe) {
        bar('#47335a', 4.7, 2.2, 1);
        if (u.charge >= 100) {
          c.shadowColor = '#ffd98f';
          c.shadowBlur = 6 * this.dpr;
        }
        bar(u.charge >= 100 ? '#fff3c4' : '#ebc06e', 4.7, 2.2, u.charge / 100);
        c.shadowBlur = 0;
        if (u.star > 1)
          for (let i = 0; i < u.star; i++) {
            const a = f.x + (i - (u.star - 1) / 2) * 7;
            c.fillStyle = INK;
            c.beginPath();
            c.moveTo(a, y - 8.6);
            c.lineTo(a + 4, y - 4.6);
            c.lineTo(a, y - 0.6);
            c.lineTo(a - 4, y - 4.6);
            c.fill();
            c.fillStyle = '#ffd48a';
            c.beginPath();
            c.moveTo(a, y - 7);
            c.lineTo(a + 2.4, y - 4.6);
            c.lineTo(a, y - 2.2);
            c.lineTo(a - 2.4, y - 4.6);
            c.fill();
          }
      }
      c.globalAlpha = 1;
    },
    /* the name under somebody's feet while the board is being arranged. Across the chest of whoever stands in front it would read like theirs, so there it's left out. Whoever has been picked has it over their head */
    tag(c, f, all) {
      if (this.drag?.id === f.id) return;
      const h = LF.heroes[f.id];
      if (!h) return;
      c.font = '800 13.5px Grenze, Georgia, serif';
      c.textAlign = 'center';
      const up = this.picked === f.id,
        y = up ? this.headY(f) - 4 : f.y + 15,
        wide = c.measureText(h.short).width / 2;
      if (
        !up &&
        all.some(
          g => g !== f && !g.side && Math.abs(g.x - f.x) < wide + 15 * g.s && this.headY(g) < y - 3 && g.y > y - 6,
        )
      )
        return;
      c.lineWidth = 3.4;
      c.lineJoin = 'round';
      c.strokeStyle = '#2a1430';
      c.strokeText(h.short, f.x, y);
      c.fillStyle = BONE;
      c.fillText(h.short, f.x, y);
    },
    shot(c, q) {
      const k = clamp((this.tau - q.t0) / (q.t1 - q.t0), 0, 1),
        [x1, y1] = q.b ? this.chest(q.b) : [q.x1, q.y1],
        x = lerp(q.x0, x1, k),
        arc = ARC[q.kind] ?? 16,
        y = lerp(q.y0, y1, k) - S(k * Math.PI) * arc,
        dx = x1 - q.x0,
        dy = y1 - q.y0 - Math.cos(k * Math.PI) * arc * Math.PI,
        a = Math.atan2(dy, dx);
      if ((arc && q.kind !== 'hook' && q.kind !== 'thyra') || q.kind === 'yrsa' || q.kind === 'price') {
        c.save();
        c.lineCap = 'round';
        c.globalCompositeOperation = 'lighter';
        const cold = q.kind === 'dagny' || q.kind === 'flame',
          hot = q.kind === 'eldrid' || q.kind === 'barrel' || q.kind === 'wyrm',
          from = Math.max(0, k - 0.5);
        for (const [w, al] of [
          [5, 0.22],
          [1.8, 0.75],
        ]) {
          const g = c.createLinearGradient(lerp(q.x0, x1, from), lerp(q.y0, y1, from), x, y),
            col = cold ? '190,232,255' : hot ? '255,150,60' : q.kind === 'broth' ? '255,208,110' : '255,240,205';
          g.addColorStop(0, `rgba(${col},0)`);
          g.addColorStop(1, `rgba(${col},${al})`);
          c.strokeStyle = g;
          c.lineWidth = w;
          c.beginPath();
          for (let i = 0; i <= 8; i++) {
            const p = lerp(from, k, i / 8);
            c.lineTo(lerp(q.x0, x1, p), lerp(q.y0, y1, p) - S(p * Math.PI) * arc);
          }
          c.stroke();
        }
        c.restore();
      }
      c.save();
      c.translate(x, y);
      if (q.kind === 'flame') {
        c.fillStyle = INK;
        c.beginPath();
        c.arc(0, 0, 7.5, 0, 7);
        c.fill();
        c.fillStyle = '#7cc4dc';
        c.beginPath();
        c.arc(0, 0, 6, 0, 7);
        c.fill();
        c.fillStyle = '#eefaf6';
        c.beginPath();
        c.arc(1, -1, 2.8, 0, 7);
        c.fill();
        c.globalAlpha = 0.5;
        c.fillStyle = '#2f6f9c';
        for (let i = 1; i < 4; i++) {
          c.beginPath();
          c.arc(-Math.cos(a) * i * 7, -S(a) * i * 7, 5 - i, 0, 7);
          c.fill();
        }
      } else if (q.kind === 'wyrm') {
        // what a dragon throws: a ball of fire with a tail of smaller ones
        for (let i = 3; i >= 0; i--) this.fire(c, -Math.cos(a) * i * 9, 7 - S(a) * i * 9, 11 - i * 2.2, i + 1);
        LF.place.glow(c, 0, 0, 44, 0.8);
      } else if (q.kind === 'dagny') {
        c.fillStyle = 'rgba(191,227,238,.35)';
        c.beginPath();
        c.arc(0, 0, 9, 0, 7);
        c.fill();
        c.fillStyle = '#e8fbff';
        c.beginPath();
        c.moveTo(0, -6);
        c.lineTo(3.4, 0);
        c.lineTo(0, 6);
        c.lineTo(-3.4, 0);
        c.fill();
      } else if (q.kind === 'barrel') {
        // the whole keg of tar, end over end, already alight
        this.fire(c, -Math.cos(a) * 7, 6 - S(a) * 7, 11, 1);
        c.rotate(this.now * 13);
        c.strokeStyle = INK;
        c.lineWidth = 2.6;
        c.lineJoin = 'round';
        c.beginPath();
        c.moveTo(-13, -8);
        c.quadraticCurveTo(0, -13, 13, -8);
        c.lineTo(13, 8);
        c.quadraticCurveTo(0, 13, -13, 8);
        c.closePath();
        c.stroke();
        const g = c.createLinearGradient(0, -11, 0, 11);
        g.addColorStop(0, '#a87746');
        g.addColorStop(0.5, '#7a5130');
        g.addColorStop(1, '#3f2718');
        c.fillStyle = g;
        c.fill();
        c.lineWidth = 0.9;
        c.strokeStyle = 'rgba(42,20,28,.7)';
        for (const y of [-4, 1, 5]) {
          c.beginPath();
          c.moveTo(-13, y * 0.8);
          c.quadraticCurveTo(0, y * 1.3, 13, y * 0.8);
          c.stroke();
        }
        c.fillStyle = '#dcc296';
        for (const x of [-10, -3.4, 6.6]) c.fillRect(x, -10.6 + Math.abs(x) * 0.1, 3, 21.2 - Math.abs(x) * 0.2);
        c.fillStyle = '#1d1418';
        c.beginPath();
        c.arc(0, 0, 3, 0, 7);
        c.fill();
      } else if (q.kind === 'eldrid') {
        // a clay pot of tar with a burning rag in its neck
        this.fire(c, 0, -3, 5.5, 1);
        const g = c.createRadialGradient(-2, 0, 1, 0, 2, 8);
        g.addColorStop(0, '#ead3b8');
        g.addColorStop(0.6, '#b39579');
        g.addColorStop(1, '#6d5344');
        c.fillStyle = INK;
        c.beginPath();
        c.arc(0, 3, 7.4, 0, 7);
        c.fill();
        c.fillStyle = g;
        c.beginPath();
        c.arc(0, 3, 6, 0, 7);
        c.fill();
        c.fillStyle = '#231a20';
        c.beginPath();
        c.arc(0, 3, 6, Math.PI * 1.12, Math.PI * 1.88);
        c.quadraticCurveTo(3, 3, 1.4, 0.6);
        c.quadraticCurveTo(-1, 5, -2.6, 0.8);
        c.closePath();
        c.fill();
        c.fillRect(-2.4, -5, 4.8, 3);
      } else if (q.kind === 'mead') TR.horn(c, this.now * 11);
      else if (q.kind === 'broth') {
        for (const [d, r] of [
          [0, 4.6],
          [7, 3.2],
          [13, 2],
        ]) {
          const x = -Math.cos(a) * d,
            y = -S(a) * d;
          c.fillStyle = 'rgba(94,52,20,.8)';
          c.beginPath();
          c.arc(x, y, r + 1.3, 0, 7);
          c.fill();
          c.fillStyle = '#f2b04a';
          c.beginPath();
          c.arc(x, y, r, 0, 7);
          c.fill();
          c.fillStyle = '#fff0c2';
          c.beginPath();
          c.arc(x - r * 0.3, y - r * 0.3, r * 0.4, 0, 7);
          c.fill();
        }
      } else if (q.kind === 'hook' || q.kind === 'thyra') {
        c.rotate(this.now * 22);
        c.strokeStyle = INK;
        c.lineWidth = 5;
        c.beginPath();
        c.moveTo(-8, 0);
        c.lineTo(6, 0);
        c.arc(6, -4, 4, Math.PI / 2, -Math.PI * 0.7, true);
        c.stroke();
        c.strokeStyle = '#c9cbbd';
        c.lineWidth = 2.2;
        c.stroke();
      } else {
        const big = q.kind === 'price',
          L = big ? 30 : 20;
        c.rotate(a);
        if (big) VW.trail(c);
        c.strokeStyle = INK;
        c.lineWidth = big ? 5 : 3.6;
        c.beginPath();
        c.moveTo(-L, 0);
        c.lineTo(0, 0);
        c.stroke();
        c.strokeStyle = big ? '#eefbff' : '#d8c69c';
        c.lineWidth = big ? 2.4 : 1.6;
        c.stroke();
        c.fillStyle = INK;
        c.beginPath();
        c.moveTo(8, 0);
        c.lineTo(-3, -5);
        c.lineTo(-3, 5);
        c.fill();
        c.fillStyle = '#8c3428';
        c.fillRect(-L - 2, -3, 6, 6);
      }
      c.restore();
    },
    effects(c, low) {
      const T = ['glory', 'spark', 'slash', 'ring', 'crack', 'arc', 'lance', 'gust', 'mend', ...TR.LOW, ...VW.LOW];
      // words go on top of the numbers
      const list = low ? this.fx : this.fx.slice().sort((a, b) => (a.kind === 'say') - (b.kind === 'say')),
        said = [];
      for (const q of list) {
        const k = q.t / q.life,
          out = 1 - k;
        if (q.t < 0 || T.includes(q.kind) !== low) continue;
        c.save();
        if (TR.effect(this, c, q, k, out) || VW.effect(this, c, q, k, out)) {
          c.restore();
          continue;
        }
        if (q.kind === 'cinder') {
          c.globalCompositeOperation = 'lighter';
          const x = q.x + q.vx * q.t + S(q.t * 9 + q.r * 5) * 3,
            y = q.y + q.vy * q.t;
          for (const [r, a] of [
            [q.r * 2.6, 0.3],
            [q.r, 1],
          ]) {
            c.globalAlpha = Math.min(1, out * 2) * a;
            c.fillStyle = a === 1 ? '#ffd08a' : '#ff5a2a';
            c.beginPath();
            c.arc(x, y, r, 0, 7);
            c.fill();
          }
        } else if (q.kind === 'glory') {
          // light breaks out of a boss as he falls
          const R = 100 + 260 * (1 - out ** 3),
            a = Math.min(1, q.t / 0.02) * out ** 1.3,
            g = c.createRadialGradient(0, 0, 0, 0, 0, R);
          g.addColorStop(0, `rgba(255,226,170,${0.55 * a})`);
          g.addColorStop(0.35, `rgba(255,190,96,${0.36 * a})`);
          g.addColorStop(1, 'rgba(255,140,60,0)');
          c.translate(q.x, q.y);
          c.globalCompositeOperation = 'lighter';
          c.fillStyle = g;
          c.beginPath();
          c.arc(0, 0, R * 0.8, 0, 7);
          c.fill();
          c.rotate(q.t * 0.5);
          c.beginPath();
          for (let i = 0; i < 14; i++) {
            const at = (i / 14) * 6.283 + S(i * 5.3) * 0.12,
              wide = 0.075 + 0.045 * S(i * 2.7),
              far = R * (i % 2 ? 1 : 0.72);
            c.moveTo(0, 0);
            c.lineTo(Math.cos(at - wide) * far, S(at - wide) * far);
            c.lineTo(Math.cos(at + wide) * far, S(at + wide) * far);
          }
          c.fill();
        } else if (q.kind === 'spark') {
          c.translate(q.x, q.y);
          c.rotate(q.a);
          const R = q.r * (0.5 + 0.6 * Math.sqrt(k));
          c.globalCompositeOperation = 'lighter';
          const g = c.createRadialGradient(0, 0, 0, 0, 0, R * 1.1);
          g.addColorStop(0, `rgba(255,226,150,${0.75 * out})`);
          g.addColorStop(1, 'rgba(255,170,80,0)');
          c.fillStyle = g;
          c.beginPath();
          c.arc(0, 0, R * 1.1, 0, 7);
          c.fill();
          c.globalCompositeOperation = 'source-over';
          c.globalAlpha = Math.min(1, out * 1.6);
          c.fillStyle = '#fffbe9';
          c.beginPath();
          for (let i = 0; i < 16; i++) {
            const a = (i / 16) * Math.PI * 2,
              r = i % 2 ? R * 0.16 : R * (i % 4 ? 0.55 : 1.05);
            c.lineTo(Math.cos(a) * r, S(a) * r);
          }
          c.fill();
        } else if (q.kind === 'slash') {
          c.translate(q.x, q.y);
          c.rotate(q.a);
          c.scale((q.r / 40) * (0.8 + 0.3 * k), q.r / 40);
          c.globalCompositeOperation = 'lighter';
          for (const [col, w] of [
            ['rgba(255,190,90,.55)', 13],
            ['rgba(255,248,220,.95)', 5],
          ]) {
            c.globalAlpha = out;
            c.fillStyle = col;
            c.beginPath();
            const a0 = -1.15 + k * 0.9,
              a1 = 1.15;
            c.arc(-34, 0, 40, a0, a1);
            c.arc(-34 - w * 0.7, 0, 40 + w * 0.1, a1, a0, true);
            c.fill();
          }
        } else if (q.kind === 'ring') {
          c.globalAlpha = out;
          c.strokeStyle = q.col;
          c.lineWidth = 5 * out + 1;
          c.beginPath();
          c.ellipse(q.x, q.y, q.r * (0.3 + k), q.r * (0.3 + k) * 0.3, 0, 0, 7);
          c.stroke();
        } else if (q.kind === 'mend') {
          // a warm light at the feet and small bright leaves going up
          const col = q.warm ? '255,190,84' : '158,232,140';
          c.globalCompositeOperation = 'lighter';
          const g = c.createRadialGradient(q.x, q.y / 0.4, 2, q.x, q.y / 0.4, 34);
          g.addColorStop(0, `rgba(${col},${0.6 * out})`);
          g.addColorStop(1, `rgba(${col},0)`);
          c.save();
          c.scale(1, 0.4);
          c.fillStyle = g;
          c.beginPath();
          c.arc(q.x, q.y / 0.4, 34, 0, 7);
          c.fill();
          c.restore();
          c.globalCompositeOperation = 'source-over';
          for (let i = 0; i < 7; i++) {
            const a = i * 2.4 + q.x,
              r = (4.6 - (i % 3)) * Math.min(1, k * 7) * (0.45 + 0.55 * out),
              x = q.x + Math.cos(a + k * 1.4) * (17 - i),
              y = q.y - 6 - k * 50 - i * 6;
            c.globalAlpha = Math.min(1, out * 1.6);
            c.fillStyle = `rgb(${col})`;
            c.beginPath();
            c.moveTo(x, y - r * 1.7);
            c.quadraticCurveTo(x + r, y - r * 0.3, x, y + r * 1.3);
            c.quadraticCurveTo(x - r, y - r * 0.3, x, y - r * 1.7);
            c.fill();
            c.fillStyle = '#fffbe6';
            c.beginPath();
            c.arc(x, y, r * 0.38, 0, 7);
            c.fill();
          }
        } else if (q.kind === 'crack') {
          c.globalAlpha = out;
          c.translate(q.x, q.y);
          c.scale(1, 0.36);
          c.strokeStyle = INK;
          c.lineWidth = 4;
          c.beginPath();
          for (let i = 0; i < 9; i++) {
            const a = (i / 9) * 6.283 + 0.3,
              R = q.r * (0.4 + 0.6 * Math.min(1, k * 5)) * (i % 2 ? 0.7 : 1);
            c.moveTo(Math.cos(a) * 8, S(a) * 8);
            c.lineTo(Math.cos(a + 0.16) * R * 0.5, S(a + 0.16) * R * 0.5);
            c.lineTo(Math.cos(a) * R, S(a) * R);
          }
          c.stroke();
          c.strokeStyle = '#fff3d6';
          c.lineWidth = 5 * out;
          c.beginPath();
          c.arc(0, 0, q.r * (0.3 + k), 0, 7);
          c.stroke();
        } else if (q.kind === 'arc') {
          c.globalAlpha = out;
          const y = yAt(q.Z),
            w = xAt(2.7, q.Z) - W / 2,
            a0 = Math.PI * (1 - clamp(k * 1.5 - 0.5, 0, 1)),
            a1 = Math.PI * (1 - clamp(k * 1.7, 0, 1));
          for (const [col, lw] of [
            [INK, 24],
            ['#fff3d6', 17],
          ]) {
            c.strokeStyle = col;
            c.lineWidth = lw * out;
            c.beginPath();
            c.ellipse(W / 2, y - 24, w, 36, 0, a1, a0);
            c.stroke();
          }
        } else if (q.kind === 'lance') {
          c.globalAlpha = out;
          const Z = lerp(q.Z, -2.5, Math.min(1, k * 2.2)),
            x0 = xAt(q.X, q.Z),
            y0 = yAt(q.Z) - 40,
            x1 = xAt(q.X, Z),
            y1 = yAt(Z) - 30,
            w = 9 * out;
          c.fillStyle = 'rgba(255,246,220,.85)';
          c.beginPath();
          c.moveTo(x0 - w, y0);
          c.lineTo(x0 + w, y0);
          c.lineTo(x1 + 1, y1);
          c.lineTo(x1 - 1, y1);
          c.fill();
          for (const [col, lw] of [
            [INK, 6],
            ['#e8eef0', 3],
          ]) {
            c.strokeStyle = col;
            c.lineWidth = lw;
            c.beginPath();
            c.moveTo(x1, y1);
            c.lineTo(lerp(x1, x0, 0.3), lerp(y1, y0, 0.3) - 20);
            c.stroke();
          }
        } else if (q.kind === 'gust') {
          c.globalAlpha = S(k * Math.PI) * 0.75;
          c.strokeStyle = '#fff6e4';
          c.lineWidth = 2.2;
          c.beginPath();
          for (let i = 0; i < 20; i++) {
            const x = 8 + ((i * 83) % 374),
              h = V.H - this.dock,
              y = ((i * 131 + k * 760) % (h + 160)) - 80,
              o = (x - W / 2) * 0.1;
            c.moveTo(x, y);
            c.quadraticCurveTo(x - 7, y + 36, x + o, y + 84);
          }
          c.stroke();
        } else if (q.kind === 'flake') {
          const x = q.x + q.vx * q.t,
            y = q.y + q.vy * q.t + (q.dust ? 260 : 40) * q.t * q.t;
          c.globalAlpha = out;
          c.fillStyle = q.dust ? air(this.place?.realm).dust : q.ink ? INK : '#8f7a57';
          c.translate(x, y);
          c.rotate(q.a + q.t * 5);
          c.beginPath();
          c.moveTo(-q.r, 0);
          c.lineTo(0, -q.r * 0.6);
          c.lineTo(q.r, 0);
          c.lineTo(0, q.r * 0.5);
          c.fill();
        } else if (q.kind === 'silver') {
          // a hop out of the snow, and then in a curve up to the purse
          const hop = clamp(q.t / 0.26, 0, 1),
            fly = clamp((q.t - 0.28) / (q.life - 0.28), 0, 1) ** 1.7,
            one = 1 - fly,
            bx = lerp(q.x1, q.X, 0.2),
            by = lerp(q.y1, q.Y, 0.8),
            x = fly ? one * one * q.x1 + 2 * one * fly * bx + fly * fly * q.X : lerp(q.x, q.x1, hop),
            y = fly
              ? one * one * q.y1 + 2 * one * fly * by + fly * fly * q.Y
              : lerp(q.y, q.y1, hop) - S(hop * Math.PI) * 26,
            r = q.r * (1 - 0.3 * fly),
            turn = 0.25 + 0.75 * Math.abs(Math.cos(q.t * 10 + q.a));
          c.translate(x, y);
          if (q.glows) {
            const g = c.createRadialGradient(0, 0, 0, 0, 0, r * 2.4);
            g.addColorStop(0, 'rgba(255,214,120,.95)');
            g.addColorStop(0.35, 'rgba(255,140,50,.7)');
            g.addColorStop(1, 'rgba(255,90,30,0)');
            c.globalCompositeOperation = 'lighter';
            c.fillStyle = g;
            c.beginPath();
            c.arc(0, 0, r * 2.4, 0, 7);
            c.fill();
            c.globalCompositeOperation = 'source-over';
            c.fillStyle = '#fff3cd';
            c.beginPath();
            c.arc(0, 0, r * (0.42 + 0.08 * S(q.t * 30 + q.a)), 0, 7);
            c.fill();
            c.restore();
            continue;
          }
          for (const [col, w, h, s] of [
            [INK, r * turn + 1.4, r + 1.4, 0],
            ['#eef5f7', r * turn, r, 0],
            ['#8da2ad', r * turn * 0.72, r * 0.72, 0],
            ['#d3e0e5', r * turn * 0.52, r * 0.52, 0.5],
          ]) {
            c.fillStyle = col;
            c.beginPath();
            c.ellipse(s, s, w, h, 0, 0, 7);
            c.fill();
          }
        } else if (q.kind === 'num') {
          const y = q.y - rise(q);
          c.globalAlpha = k > 0.6 ? (1 - k) / 0.4 : 1;
          const z =
            ((q.big ? 27 : q.heal ? 18 : q.dot ? 13 : 16) + Math.min(4, q.more)) *
            (q.t < 0.1 ? 0.7 + q.t * 4 : 1.1 - Math.min(0.1, q.t - 0.1)) *
            (1 + 0.16 * Math.max(0, 1 - (q.t - q.last) / 0.16)); // it jumps a little whenever it goes up
          c.font = `900 ${z}px Grenze, Georgia, serif`;
          c.textAlign = 'center';
          c.lineJoin = 'round';
          c.lineWidth = q.big ? 5 : 3.8;
          c.strokeStyle = q.heal ? '#14463c' : '#2a1430';
          c.strokeText(q.text, q.x, y);
          c.fillStyle = q.heal ? '#c8ffdc' : q.foe ? (q.big ? '#ffd257' : '#fff8ea') : '#ffb09a';
          c.fillText(q.text, q.x, y);
        } else if (q.kind === 'say') {
          const f = q.f,
            a = Math.min(1, q.t * 9, (q.life - q.t) * 5);
          // below a note, so that nobody misses what a boss is about to do. Asked a few times a second, because a note may come while they speak
          if (!(q.asked > q.t)) {
            q.asked = q.t + 0.2;
            q.lid = Math.max(q.lid || 0, LF.ui.lid() / this.scale + 15);
          }
          c.globalAlpha = Math.max(0, a);
          c.font = `700 ${q.own ? 14 : 13}px Grenze, Georgia, serif`;
          const w = c.measureText(q.text).width + 18,
            x = clamp(f.x - w / 2, 5, W - w - 5),
            at = Math.max(
              q.lid,
              V.hud + 20,
              LF.foes[f.id]?.giant ? V.hud + (BAR + 7) / this.scale : this.headY(f) - (f.boss ? 32 : 18),
            ),
            light = pale(q.col),
            pop = 1 + (1 - Math.min(1, q.t * 7)) * 0.3;
          // when two speak at once, the second one's words go above the first one's
          if (q.over === undefined) {
            const taken = y => said.some(o => Math.abs(o.y - y) < 23 && o.x < x + w && x < o.x + o.w);
            q.over = 0;
            while (q.over < 96 && taken(at - q.over)) q.over += 12;
            if (at - q.over < Math.max(q.lid, V.hud + 14)) q.over = 0;
          }
          const y = at - q.over;
          said.push({ x, y, w });
          c.translate(x + w / 2, y);
          c.scale(pop, pop);
          c.fillStyle = q.col;
          c.beginPath();
          c.roundRect(-w / 2, -11, w, 22, 11);
          c.fill();
          if (!light) {
            c.fillStyle = 'rgba(30,12,30,.34)';
            c.fill();
          }
          c.strokeStyle = 'rgba(245,204,124,.9)';
          c.lineWidth = 1.2;
          c.stroke();
          c.fillStyle = light ? '#2a1430' : '#fff8e8';
          c.textAlign = 'center';
          c.fillText(q.text, 0, 4.4);
        }
        c.restore();
      }
    },
  };
  /* 1,234 stays exact; bigger numbers are shortened */
  const UNITS = ['', 'K', 'M', 'B', 'T', 'Qa', 'Qi', 'Sx', 'Sp', 'Oc'];
  /* large numbers the short way: 14.5K, 1.43M. brief: where there's hardly any room, 15K and 1.4M */
  LF.short = (n, brief) => {
    n = Math.max(0, n);
    if (n < (brief ? 1000 : 10000)) return Math.round(n).toLocaleString('en-US');
    const e = Math.min(UNITS.length - 1, Math.floor(Math.log10(n) / 3)),
      v = n / 1000 ** e,
      digits = (v < 10 ? 2 : v < 100 ? 1 : 0) - (brief ? 1 : 0);
    return v.toFixed(Math.max(0, digits)) + UNITS[e];
  };
  LF.scene = Scene;
})();
