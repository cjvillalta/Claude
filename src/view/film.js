/* film.js: figures made of filmed frames. Every hero and foe in the painted style is drawn from these.
   A frame is a picture cut from the figure's sheet, placed against the ground point under the body. Film pixels are 190 to the metre.
   A sheet marked `flicker` (a flame) goes round its six walking frames while it stands still.
   Two views: `up` is seen from behind, walking up the board. `down` faces the player.
   LF.film (data/film.js, written by tools/pack-film.py) says where each frame sits. */
(() => {
  const LF = globalThis.LF,
    S = Math.sin,
    { clamp, lerp, ease } = LF.sums,
    D = Math.PI / 180;
  const PX = 0.425; // scene units for one film pixel at the near edge of the board
  const WALK = ['walk1', 'walk2', 'walk3', 'walk4', 'walk5', 'walk6'];
  const ROUND = ['turn1', 'turn2', 'turn3']; // a hero between `up` and `down`, a step each
  /* which way a frame leans on the screen when it is not mirrored, and how steep its blow runs (degrees above level, facing right) */
  const LEAN = { up: { side: 1, rise: 47 }, down: { side: 1, rise: -72 }, foe: { side: -1, rise: -65 } };

  class Film {
    constructor(id, side, img) {
      this.id = id;
      this.side = side;
      this.img = img;
      this.data = LF.film[id];
      this.view = side ? 'down' : 'up';
      this.a = 'idle1';
      this.b = null;
      this.m = 0;
      this.flip = 1;
      this.turn = 0;
      this.roll = 0;
      this.sx = this.sy = 1;
      this.old = null;
      const d = this.data.down,
        q = d?.idle1;
      this.rooted = !!d && !d.walk1 && !this.data.up;
      this.huge = !!q && q[2] / (this.data.k || 1) > 700;
    }
    has(view, name) {
      return !!(this.data[view] && (!name || this.data[view][name]));
    }
    get way() {
      return this.view === 'up' ? LEAN.up : this.side ? LEAN.foe : LEAN.down;
    }
    /* the best frame there is for this name */
    frame(name, view = this.view) {
      const v = this.data[view] || this.data.up || this.data.down;
      return v[name] || v[ELSE[name]] || v.idle1 || v.front1 || Object.values(v)[0];
    }
    /* turn to another view or side, on the spot. Heroes go through pictures of themselves halfway round. Everyone else narrows a little and changes in the middle. Whoever has no walking pictures is too big to turn */
    face(view, dir) {
      if (this.rooted) {
        this.view = 'down';
        return;
      }
      if (!this.has(view))
        view = this.has('up') && !this.has('down') ? 'up' : this.has('down') && !this.has('up') ? 'down' : this.view;
      const way = view === 'up' ? LEAN.up : this.side ? LEAN.foe : LEAN.down,
        flip = dir * way.side;
      if (view === this.view && flip === this.flip) return;
      if (this.shown) {
        this.old = { view: this.view, flip: this.flip, a: this.a };
        this.turn = 1;
        this.steps =
          view === this.view || !this.has('up', 'turn1') ? [] : ROUND.map(n => [n, view === 'down' ? this.flip : flip]);
        if (view === 'up') this.steps.reverse();
      }
      this.view = view;
      this.flip = flip;
    }
    /* choose the frames for what the figure is doing. k: 0 to 1 through a blow (hit: where it lands), or the walking phase, or the time */
    play(act, k, hit) {
      this.roll = 0;
      this.sx = this.sy = 1;
      this.b = null;
      this.m = 0;
      if (act === 'walk') {
        const n = ((((k / (2 * Math.PI)) * 6) % 6) + 6) % 6;
        this.a = WALK[Math.floor(n)];
        this.sy = 1 + 0.012 * Math.cos((n / 6) * 4 * Math.PI);
        return;
      }
      if (act === 'stand' && this.data.flicker) {
        this.a = WALK[Math.floor(k * 9) % 6];
        this.sy = 1 + 0.012 * S(k * 7);
        return;
      }
      if (act === 'stand' || act === 'front') {
        const n = act === 'front' && this.view === 'down' && this.has('down', 'front1') ? 'front' : 'idle',
          w = 0.5 - 0.5 * Math.cos(k * 2.3);
        this.a = n + 1;
        this.b = n + 2;
        this.m = w;
        this.sy = 1 + 0.007 * S(k * 2.3);
        return;
      }
      if (act === 'brace') {
        const m = Math.min(1, k / 0.13, (1 - k) / 0.13);
        this.a = m < 1 ? 'idle1' : 'wind';
        this.b = m < 1 ? 'wind' : null;
        this.m = m;
        this.sy = 1 + 0.035 * S(k * Math.PI);
        return;
      }
      if (act === 'sleep') {
        this.a = 'sleep';
        this.sy = 1 + 0.009 * S(k * 1.15);
        this.sx = 1 + 0.004 * S(k * 1.15 + 0.5);
        return;
      }
      if (act === 'leap') {
        this.a = this.has(this.view, 'leap') ? 'leap' : 'hit';
        return;
      }
      if (act === 'cheer') {
        this.a = this.has(this.view, 'cheer') ? 'cheer' : 'idle1';
        return;
      }
      if (act === 'hurt') {
        this.a = 'hurt';
        this.roll = -3 * this.flip * this.way.side * D;
        return;
      }
      if (act === 'kneel') {
        this.a = this.has(this.view, 'kneel') ? 'kneel' : 'hurt';
        return;
      }
      if (act === 'held') {
        this.a = this.view === 'down' && this.has('down', 'front1') ? 'front1' : 'idle1';
        this.roll = S(k * 5.5) * 5 * D;
        return;
      }
      const [w, h] = act === 'oath' ? ['oath1', 'oath2'] : act === 'slam' ? ['slam1', 'slam2'] : ['wind', 'hit'],
        after = act === 'strike' ? 0.2 : 0.55,
        s = this.flip * this.way.side,
        mix = act === 'strike' ? 0.14 : 0.05;
      if (k < hit * mix) {
        this.a = 'idle1';
        this.b = w;
        this.m = k / (hit * mix);
      } else if (k < hit * 0.94) {
        const q = (k / hit - mix) / (0.94 - mix);
        this.a = w;
        this.roll = -s * 3.2 * ease(q) * D;
        this.sy = 1 - 0.03 * ease(q);
        this.sx = 1 + 0.02 * ease(q);
        if (act !== 'strike' && q > 0.3) this.roll += S(q * 40) * 0.5 * D;
      } else if (k < hit + (1 - hit) * after) {
        const q = clamp((k - hit) / ((1 - hit) * after), 0, 1);
        this.a = h;
        this.sy = 1 + 0.06 * (1 - q) ** 2;
        this.sx = 1 - 0.035 * (1 - q) ** 2;
        this.roll = s * 3 * (1 - q) * D;
      } else if (k < hit + (1 - hit) * (after + 0.35)) this.a = 'after';
      else {
        this.a = 'after';
        this.b = 'idle1';
        this.m = clamp((k - hit - (1 - hit) * (after + 0.35)) / ((1 - hit) * 0.2), 0, 1);
      }
    }
    /* lean the whole figure towards where the blow goes. angle: degrees above level, seen on the screen */
    aim(angle, k = 1) {
      const way = this.way,
        d = clamp(way.rise - angle, -70, 70);
      this.roll += this.flip * way.side * d * 0.3 * k * D;
    }
    step(dt) {
      if (this.turn > 0 && (this.turn = Math.max(0, this.turn - dt * (this.steps.length ? 5 : 8))) <= 0.5)
        this.old = null; // fifteen pictures a second
      this.shown = true;
    }
    /* a named place on the figure (L, R, tip, head, chest), in scene units from the ground point */
    at(name, K) {
      const q = this.frame(this.a)[6]?.[name];
      if (!q) return null;
      const x = q[0] * this.flip * K,
        y = q[1] * K,
        c = Math.cos(this.roll),
        s = S(this.roll);
      return [x * c - y * s, x * s + y * c];
    }
    top(K) {
      const q = this.frame(
        this.view === 'down' && this.has('down', 'front1') && this.a.startsWith('front') ? 'front1' : 'idle1',
      );
      const p = q[6];
      return (p?.head && (p.L || p.R) ? p.head[1] : q[5]) * K;
    }
    draw(c, x, y, K, alpha, flash) {
      const n = this.turn > 0 ? this.steps.length : 0,
        step = n ? this.steps[Math.min(n - 1, Math.floor((1 - this.turn) * n))] : null,
        o = step ? { view: 'up', a: step[0], flip: step[1] } : this.turn > 0.5 ? this.old : null,
        view = o ? o.view : this.view,
        flip = o ? o.flip : this.flip,
        w = this.turn > 0 && !step ? 0.72 + 0.28 * Math.abs(1 - 2 * (1 - this.turn)) : 1,
        k = this.data.k || 1;
      const put = (name, a) => {
        const q = this.frame(name, view);
        if (a < 1) c.globalAlpha = a;
        c.drawImage(this.img, q[0], q[1], q[2], q[3], q[4], q[5], q[2] / k, q[3] / k);
      };
      c.save();
      c.translate(x, y);
      if (this.roll) c.rotate(this.roll);
      c.scale(K * flip * w * this.sx, K * this.sy);
      put(o ? o.a : this.a, alpha);
      if (this.b && !o && this.m > 0.02) put(this.b, alpha * this.m);
      if (flash > 0.05) {
        c.globalCompositeOperation = 'lighter';
        put(o ? o.a : this.a, Math.min(0.85, flash) * alpha);
      }
      c.restore();
      c.globalAlpha = 1;
    }
  }
  const ELSE = {
    hit: 'after',
    after: 'hit',
    wind: 'idle1',
    oath1: 'wind',
    oath2: 'hit',
    slam1: 'wind',
    slam2: 'hit',
    leap: 'hit',
    kneel: 'hurt',
    hurt: 'idle1',
    cheer: 'front1',
    front1: 'idle1',
    front2: 'idle2',
    idle2: 'idle1',
    idle1: 'front1',
  };
  LF.Film = Film;
  LF.Film.PX = PX;
})();
