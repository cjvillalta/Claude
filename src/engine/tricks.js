/* tricks.js: what a boss does besides hitting. The numbers (first, every, power, seconds) are in the boss's own data.
   aim: what lights up, either squares ({ cells }) or heroes, whose square goes with them ({ who }). Null when there is nothing to do yet: the boss looks again a second later.
   land: what happens a second and a half later. n is the damage of one blow of the trick, v the hero it is about, `on` tells who stands on a lit square.
   `this` is always the fight (battle.js). Nothing in here is left to chance, so the same two sides always end the same way. */
(() => {
  const LF = globalThis.LF,
    B = LF.Battle,
    { COLS, ROWS, SEAT, dist } = B,
    sec = B.sec,
    DIRS = B.DIRS;
  const at = x => [x.c, x.r],
    row = c => Array.from({ length: ROWS }, (_, r) => [c, r]),
    file = r => Array.from({ length: COLS }, (_, c) => [c, r]);
  const nearest = (u, list) => list.reduce((a, b) => (dist(u, b) < dist(u, a) ? b : a)),
    most = (list, f) => list.reduce((a, b) => (f(b) > f(a) ? b : a));
  const sideBySide = (x, y) => Math.abs(x.c - y.c) + Math.abs(x.r - y.r) === 1; // right beside, before or behind. Across a corner doesn't count
  const inside = ([c, r]) => c >= 0 && c < COLS && r >= 0 && r < ROWS;
  /* the free square next to v that u reaches first. Of two equally near ones, the one further up the road */
  function besideFrom(fight, u, v) {
    let best = null,
      d = 1e9;
    for (let c = v.c + v.w; c >= v.c - 1; c--)
      for (let r = v.r - 1; r <= v.r + v.h; r++) {
        const q = (c - u.c) ** 2 + (r - u.r) ** 2;
        if (q < d && fight.free(c, r, u)) {
          d = q;
          best = [c, r];
        }
      }
    return best;
  }

  const TRICKS = {
    /* ---------- hall one ---------- */
    /* Ogmund's oar: the whole row the nearest hero stands in */
    sweep: {
      aim(u, T, band) {
        const v = nearest(u, band);
        return { v, cells: row(v.c) };
      },
      land(u, T, n, on) {
        for (const x of this.side(0)) if (on(x)) this.hurt(u, x, n, { trick: true });
      },
    },
    /* Geri: over the front row, at whoever is furthest away */
    leap: {
      aim(u) {
        const v = this.farthest(u);
        return { v, cells: [[0, 0], ...DIRS].map(([a, b]) => [v.c + a, v.r + b]).filter(inside) };
      },
      land(u, T, n, on, v) {
        const to = v.dead ? null : this.spotBeside(u, v);
        if (to) this.move(u, to, 'leap', 0.4);
        for (const x of this.side(0)) if (on(x)) this.hurt(u, x, x === v ? n : n * 0.4, { trick: true });
      },
    },
    /* King Audun: his dead get up again */
    rise: {
      aim() {
        const cells = this.units.filter(x => x.side && x.dead && x.def.rises).map(at);
        return cells.length ? { cells } : null;
      },
      land() {
        for (const x of this.units)
          if (x.side && x.dead && x.def.rises) {
            x.riseAt = 0;
            this.rise(x, 0.5);
          }
      },
    },
    /* Mist's spear: down the file where most of them stand one behind another. If they all stand as well as each other, down the one of whoever is furthest away */
    spear: {
      aim(u, T, band) {
        const far = this.farthest(u),
          many = r => band.filter(x => x.r === r).length * 2 + (r === far.r),
          r = most([0, 1, 2, 3, 4], many);
        return { v: r === far.r ? far : band.find(x => x.r === r), cells: file(r) };
      },
      land(u, T, n, on) {
        for (const x of this.side(0)) if (on(x)) this.hurt(u, x, n, { trick: true });
      },
    },
    /* Fenrir breathes in: everybody is dragged one square closer, and the nearest is bitten */
    breath: {
      aim(u, T, band) {
        return { cells: band.map(at) };
      },
      land(u, T, n) {
        for (const x of this.side(0).sort((a, b) => b.c - a.c))
          if (x.act?.k !== 'leap' && this.free(x.c + 1, x.r, x)) this.move(x, [x.c + 1, x.r], 'walk', 0.4);
        const band = this.side(0);
        if (band.length) this.hurt(u, nearest(u, band), n, { trick: true });
      },
    },

    /* ---------- hall two ---------- */
    /* the Nykur kneels for whoever is nearest, carries them to the foes' back row and leaves them there */
    carry: {
      aim(u, T, band) {
        return { who: [nearest(u, band)] };
      },
      land(u, T, n, on, v) {
        if (v.dead) {
          const band = this.side(0);
          if (!band.length) return;
          v = nearest(u, band);
        }
        let to = null,
          best = 1e9;
        for (let c = COLS - 1; c > SEAT[0]; c--)
          for (let r = 0; r < ROWS; r++) {
            const q = (COLS - c) * 10 + Math.abs(r - v.r);
            if (q < best && this.free(c, r, v)) {
              best = q;
              to = [c, r];
            }
          }
        if (!to) return;
        this.move(v, to, 'ride', T.rides);
        v.act.by = u.uid;
        const by = besideFrom(this, u, v);
        if (by) this.move(u, by, 'carry', T.rides);
        this.air.push({
          at: this.t + sec(T.rides),
          land: () => {
            if (!v.dead) this.hurt(u, v, n, { trick: true });
          },
        });
      },
    },
    /* Orri's scream goes from shoulder to shoulder, for as long as somebody stands right beside, before or behind the last one */
    scream: {
      aim(u, T, band) {
        const hit = [nearest(u, band)];
        for (const x of hit) for (const y of band) if (!hit.includes(y) && sideBySide(x, y)) hit.push(y);
        return { who: hit };
      },
      land(u, T, n, on, v, cells, who) {
        let last = u;
        who
          .filter(x => !x.dead)
          .forEach((x, i) =>
            this.air.push({
              at: this.t + 1 + i,
              land: () => {
                if (x.dead) return;
                this.say('jump', { u: last.uid, v: x.uid });
                last = x;
                x.stun = Math.max(x.stun, this.t + sec(T.stuns));
                this.hurt(u, x, n, { trick: true });
              },
            }),
          );
      },
    },
    /* Hrym makes for the High Seat. From there he hits T.power times as hard (battle.js, hurt). Somebody sitting in it already keeps him out */
    seat: {
      aim(u) {
        const x = this.units.find(x => !x.dead && x.c === SEAT[0] && x.r === SEAT[1]);
        return x && x.side ? null : { v: x, cells: [SEAT] };
      },
      land(u) {
        const x = this.units.find(x => !x.dead && x.c === SEAT[0] && x.r === SEAT[1]);
        if (x) {
          if (!x.side) this.say('taken', { u: u.uid, v: x.uid });
          return;
        }
        this.move(u, SEAT, 'stride', 0.28 * Math.max(1, dist(u, { c: SEAT[0], r: SEAT[1], w: 1, h: 1 })));
        this.say('sits', { u: u.uid });
      },
    },
    /* Kolbein's door on our side of the board: another guest every time, until somebody stands in it */
    door: {
      aim() {
        const D = this.door;
        if (!D || D.shut) return null;
        if (this.shutDoor()) return null;
        return this.units.filter(x => x.guest && !x.dead).length < 4 ? { cells: [[D.c, D.r]] } : null;
      },
      land() {
        const D = this.door;
        if (D.shut || this.shutDoor()) return;
        this.add({ ...D.foe, guest: true });
        const g = this.units.at(-1);
        g.dead = true;
        if (!this.rise(g, 1)) {
          this.units.pop();
          return;
        }
        g.rose = 0;
        this.say('guest', { u: g.uid, c: D.c, r: D.r });
      },
    },
    /* the tide: one more row of the board under water. Heroes in it walk and strike slower (battle.js, drag), and every new wave hits all of them */
    tide: {
      aim() {
        return this.water < COLS ? { cells: row(this.water) } : null;
      },
      land(u, T, n) {
        this.water++;
        this.slow = T.slow;
        this.say('tide', { rows: this.water });
        for (const x of this.side(0)) if (x.c < this.water) this.hurt(u, x, n, { trick: true });
      },
    },

    /* ---------- hall three ---------- */
    /* Asgrim puts the stone down along the file with the fewest heroes in it. Of two equally empty ones, the nearer */
    stone: {
      aim(u, T, band) {
        let r = 0,
          best = 1e9;
        for (let i = 0; i < ROWS; i++) {
          const q = band.filter(x => x.r === i).length * 10 + Math.abs(i - u.r);
          if (q < best) {
            best = q;
            r = i;
          }
        }
        return { cells: file(r) };
      },
      land(u, T, n, on) {
        for (const x of this.side(0))
          if (on(x)) {
            x.stun = Math.max(x.stun, this.t + sec(T.stuns));
            this.hurt(u, x, n, { trick: true });
          }
      },
    },
    /* the Hollow Lady leads away everybody who stands with nobody right beside, before or behind them */
    lead: {
      aim(u, T, band) {
        const lone = band.filter(x => !band.some(y => sideBySide(x, y)));
        return lone.length && band.length > 1 ? { who: lone } : null;
      },
      land(u, T, n, on, v, cells, who) {
        const band = this.side(0);
        for (const x of who)
          if (!x.dead && !band.some(y => sideBySide(x, y))) {
            x.led = { by: u, till: this.t + sec(T.seconds) };
            x.act = null;
            x.target = null;
          }
      },
    },
    /* the Mara sits down on whoever has done the most, and they sleep until it moves: when it is done, netted or beaten */
    sit: {
      aim(u, T, band) {
        return { who: [most(band, x => this.facts.dealt[x.id] || 0)] };
      },
      land(u, T, n, on, v) {
        if (v.dead) return;
        const to = dist(u, v) > 1 ? besideFrom(this, u, v) : null,
          act = { k: 'sit', t0: this.t, end: this.t + sec(T.seconds), v: v.uid, n, from: [u.c, u.r] };
        if (to) [u.c, u.r] = to;
        u.target = null;
        u.act = act;
        v.act = null;
        v.target = null;
        v.held = { by: u, act };
        this.say('sleep', { v: v.uid });
      },
    },
    /* Hati goes for the highest level. Whoever stands right in front of them takes the bite */
    brightest: {
      aim(u, T, band) {
        return { who: [most(band, x => x.lv * 1e9 + x.star * 1e8 + x.atk / u.atk)] };
      },
      land(u, T, n, on, v) {
        if (v.dead) {
          const band = this.side(0);
          if (!band.length) return;
          v = nearest(u, band);
        }
        const x = this.guard(v) || v,
          to = dist(u, x) > 1 ? besideFrom(this, u, x) : null;
        if (to) this.move(u, to, 'leap', 0.4);
        this.air.push({
          at: this.t + (to ? 4 : 1),
          land: () => {
            if (x.dead) return;
            if (x !== v) this.say('guard', { v: x.uid });
            this.say('bite', { v: x.uid });
            this.hurt(u, x, n, { trick: true });
          },
        });
      },
    },

    /* ---------- hall four ---------- */
    /* Alvis asks the fullest row a question, and everybody in it stops to work it out */
    question: {
      aim(u, T, band) {
        let c = 0,
          best = -1;
        for (let i = 0; i < COLS; i++) {
          const q = band.filter(x => x.c === i).length * 10 + i / 10;
          if (q > best) {
            best = q;
            c = i;
          }
        }
        return { cells: row(c) };
      },
      land(u, T, n, on) {
        for (const x of this.side(0))
          if (on(x)) {
            x.asked = x.stun = Math.max(x.stun, this.t + sec(T.stuns));
            this.say('asked', { v: x.uid });
          }
      },
    },
    /* Fjalar and Galar pour for whoever hits hardest. That hero goes for whatever is nearest, friend or foe (battle.js, foesOf) */
    mead: {
      aim(u, T, band) {
        return { who: [most(band, x => x.atk)] };
      },
      land(u, T, n, on, v) {
        if (v.dead) return;
        const at = this.t + 5;
        this.say('shot', { u: u.uid, v: v.uid, at, kind: 'mead' });
        this.air.push({
          at,
          land: () => {
            if (!v.dead) {
              v.mead = { by: u, till: this.t + sec(T.seconds), power: T.power };
              v.target = null;
              this.say('drunk', { v: v.uid });
            }
          },
        });
      },
    },
    /* Andvari comes up under the gold and bites everybody who stands on it */
    lunge: {
      aim(u, T, band) {
        const v = band.filter(x => this.gilt(x));
        return v.length ? { v: nearest(u, v), cells: this.gold.map(q => [...q]) } : null;
      },
      land(u, T, n, on) {
        const bit = this.side(0).filter(x => on(x) && this.gilt(x)),
          v = bit.length ? nearest(u, bit) : null,
          to = v ? besideFrom(this, u, v) : this.gold.find(([c, r]) => this.free(c, r, u));
        if (to) this.move(u, to, 'dive', 0.6);
        this.air.push({
          at: this.t + 3,
          land: () => {
            for (const x of bit)
              if (!x.dead) {
                this.say('bite', { v: x.uid });
                this.hurt(u, x, n, { trick: true });
              }
          },
        });
      },
    },
    /* Regin takes half of what the healthiest has left */
    half: {
      aim(u, T, band) {
        return { who: [most(band, x => x.hp)] };
      },
      land(u, T, n, on, v) {
        if (!v.dead) this.hurt(u, v, v.hp * T.share, { trick: true });
      },
    },
    /* Fafnir: one more square turns to gold, from the middle of our side outwards. Never the High Seat. Then he burns everybody who stands on gold */
    gild: {
      aim() {
        let q = null,
          best = 1e9;
        for (let c = 0; c <= SEAT[0]; c++)
          for (let r = 0; r < ROWS; r++) {
            const far = (c - 1.7) ** 2 + (r - 2) ** 2 + r * 0.001;
            if (far < best && !(c === SEAT[0] && r === SEAT[1]) && !this.gold.some(g => g[0] === c && g[1] === r)) {
              best = far;
              q = [c, r];
            }
          }
        return q && { cells: [q] };
      },
      land(u, T, n, on, v, cells) {
        this.gold.push(cells[0]);
        this.say('gilt', { c: cells[0][0], r: cells[0][1] });
        for (const x of this.side(0)) if (this.gilt(x)) this.hurt(u, x, n, { trick: true });
      },
    },
  };

  Object.assign(B.prototype, {
    /* the boss starts on its trick, if there is anything to do */
    prepare(u) {
      const T = u.trick,
        t = this.t,
        band = this.side(0);
      if (!band.length) return false;
      if (T.turns) T.kind = T.turns[(T.turn = ((T.turn ?? -1) + 1) % T.turns.length)]; // Angrboda calls her three in turn
      const aim = TRICKS[T.kind].aim.call(this, u, T, band);
      if (!aim) {
        T.at = t + 10;
        return false;
      }
      const hit = t + 15,
        { who, v = who?.[0], cells = who.map(at) } = aim;
      T.at = t + sec(T.every);
      u.target = null;
      u.act = { k: 'trick', t0: t, hit, end: hit + 6, land: () => this.trick(u, T, v, cells, who) };
      this.say('warn', {
        u: u.uid,
        v: v?.uid,
        who: who?.map(x => x.uid),
        cells,
        until: hit,
        kind: T.kind,
        says: T.says,
      });
      return true;
    },
    trick(u, T, v, cells, who) {
      if (who) cells = who.filter(x => !x.dead).map(at);
      this.say('trick', { u: u.uid, kind: T.kind, cells, v: v?.uid });
      TRICKS[T.kind].land.call(
        this,
        u,
        T,
        u.atk * (T.power || 0),
        x => cells.some(([c, r]) => c === x.c && r === x.r),
        v,
        cells,
        who,
      );
    },
    /* whoever stands right in front of v, one square up the road: in the same file, or else a step to the side */
    guard(v) {
      const g = this.side(0).filter(x => x.c === v.c + 1 && Math.abs(x.r - v.r) <= 1);
      return g.find(x => x.r === v.r) || g[0] || null;
    },
    /* Kolbein's door is shut for good once somebody stands in it */
    shutDoor() {
      const D = this.door,
        x = this.side(0).find(x => x.c === D.c && x.r === D.r);
      if (!x) return false;
      D.shut = x.id;
      this.say('shut', { c: D.c, r: D.r, door: true });
      return true;
    },
    /* led away by the lantern: a step to the left, or back, every so often, and no fighting */
    stray(u) {
      const to = [
        [0, -1],
        [-1, -1],
        [-1, 0],
        [1, -1],
      ]
        .map(([a, b]) => [u.c + a, u.r + b])
        .find(([c, r]) => this.free(c, r, u));
      if (to) this.move(u, to, 'walk', 0.8);
    },
  });
  B.TRICKS = TRICKS;
})();
