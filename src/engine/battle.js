/* battle.js: one fight on the board, in steps of a tenth of a second.
   No drawing in here and no chance: the same two sides always end the same way.
   The screen reads `units` and drains `events`; the time away and the tuning tools just call finish().
   What bosses do besides hitting is in tricks.js.

   Board: 7 columns by 5 rows. Ours stand on columns 0 to 2, foes on 4 to 6. (3,2) is the High Seat. */
(() => {
  const LF = globalThis.LF;
  const COLS = 7,
    ROWS = 5,
    SEAT = [3, 2],
    STEPS = 10; // STEPS: steps in a second
  const sec = s => Math.max(1, Math.round(s * STEPS));
  const gap = (a, aw, b, bw) => Math.max(0, b - (a + aw - 1), a - (b + bw - 1));
  const dist = (u, v) => Math.max(gap(u.c, u.w, v.c, v.w), gap(u.r, u.h, v.r, v.h)); // a diagonal step counts as one
  const distTo = (c, r, u, v) => Math.max(gap(c, u.w, v.c, v.w), gap(r, u.h, v.r, v.h));
  const over = (u, c, r) => gap(u.c, u.w, c, 1) === 0 && gap(u.r, u.h, r, 1) === 0; // does this figure stand on that square?
  const DIRS = [
    [1, 0],
    [1, -1],
    [1, 1],
    [0, -1],
    [0, 1],
    [-1, 0],
    [-1, -1],
    [-1, 1],
  ];
  const GOING = new Set(['walk', 'ride', 'carry', 'stride', 'dive']); // on their way somewhere: a blow to the head doesn't put them there any sooner
  const least = (list, f) => list.reduce((a, b) => (a === null || f(b) < f(a) ? b : a), null);

  class Battle {
    /* ours: [{ id, c, r, attack, hp, star, oath, quick, lv }] from LF.game.muster; wave: from LF.waveFor. swells: how much harder the foes hit every second */
    constructor({ ours, wave, limit = LF.economy.timing.limit, gold = wave.gold || [], swells = wave.swells || 0 }) {
      this.gold = [...gold];
      this.swells = swells;
      this.water = 0;
      this.slow = 0;
      this.door = null; // water: how many rows the tide has reached
      this.t = 0;
      this.limit = sec(limit);
      this.over = false;
      this.win = false;
      this.events = [];
      this.air = [];
      this.units = [];
      this.fires = [];
      this.wall = null;
      this.bonds = LF.countBonds(ours.map(u => u.id));
      const B = this.bonds;
      this.chargeRate = 1 + B.aesir.value;
      this.cold = 1 + B.jotnar.value / (1 - B.jotnar.value);
      // def: what a fighter can do, from the data files. power: how strong the Oath is, from stars and the keepsake
      for (const o of ours) {
        const h = LF.heroes[o.id];
        this.add({
          side: 0,
          id: o.id,
          c: o.c,
          r: o.r,
          hp: o.hp,
          atk: o.attack,
          every: h.every,
          reach: h.reach,
          walk: 0.4,
          def: h,
          calling: h.calling,
          heal: h.heal || 0,
          charge: 40,
          quick: o.quick || 1,
          star: o.star || 1,
          lv: o.lv || 1,
          power: (1 + LF.economy.stars.oath * ((o.star || 1) - 1)) * (o.oath || 1),
        });
      }
      this.holes = [];
      const foe = o => {
        const f = LF.foes[o.id];
        if (f.mimic) return this.mimic(o, f, ours);
        return {
          side: 1,
          id: o.id,
          c: o.c,
          r: o.r,
          w: f.box?.[0],
          h: f.box?.[1],
          hp: o.hp,
          atk: o.attack,
          every: f.every,
          reach: f.reach,
          walk: f.walk,
          boss: f.boss,
          wide: o.wide,
          def: f,
          trick: f.trick ? { ...f.trick, at: sec(f.trick.first) } : null,
        };
      };
      for (const o of wave)
        if (o.hole) {
          const on = ours.find(u => u.c === o.c && u.r === o.r);
          this.holes.push({ c: o.c, r: o.r, shut: on ? on.id : null, foe: foe(o) });
        } else this.add(foe(o));
      if (this.units.some(u => u.trick?.kind === 'door')) this.door = this.holes.shift() || null; // Kolbein's hole is a door, and it is his to open
      this.bandHp = this.side(0).reduce((s, u) => s + u.max, 0);
      if (B.vanir.value) for (const u of this.side(0)) u.shield = u.shieldMax = u.max * B.vanir.value;
      this.facts = {
        kills: {},
        slain: {},
        dealt: {},
        healed: {},
        taken: {},
        oaths: {},
        fell: [],
        last: null,
        broken: 0,
        seat: {},
        front: {},
        alone: null,
        turned: null,
      };
    }
    /* a changeling takes the shape of the hero nearest to it in its own file: their reach, their speed, and how tough and how fierce they
     are next to other heroes. Its size comes from the stage, not from the hero's level: a real copy of a hero would hardly scratch anyone,
     because a foe has about half a hero's health and seven times the damage. With nobody in the file it stays small. */
    mimic(o, f, ours) {
      const M = LF.MIMIC,
        x = ours.filter(u => u.r === o.r).sort((a, b) => b.c - a.c)[0],
        h = x && LF.heroes[x.id],
        every = h ? h.every : f.every;
      const hp = h ? (M.share * h.hp) / M.hp : M.alone,
        dps = h ? (M.share * h.attack) / h.every / M.dps : M.alone;
      return {
        side: 1,
        id: o.id,
        as: h ? x.id : null,
        c: o.c,
        r: o.r,
        hp: o.hp * hp,
        atk: (o.attack / f.every) * dps * every,
        every,
        reach: h ? h.reach : f.reach,
        walk: h ? 0.4 : f.walk,
        def: f,
        trick: null,
      };
    }
    add(u) {
      this.units.push(
        Object.assign(
          {
            uid: this.units.length,
            w: 1,
            h: 1,
            shield: 0,
            shieldMax: 0,
            next: u.side ? 3 + (this.units.length % 3) : 2 + (this.units.length % 4),
            act: null,
            target: null,
            stun: 0,
            slowBy: 0,
            slowTill: 0,
            hasteBy: 0,
            hasteTill: 0,
            pledge: 0,
            tough: 0,
            toughTill: 0,
            half: 0,
            burn: null,
            mend: [],
            tauntBy: null,
            tauntTill: 0,
            held: null,
            led: null,
            mead: null,
            asked: 0,
            dead: false,
            rose: 0,
            riseAt: 0,
          },
          u,
          { w: u.w || 1, h: u.h || 1, max: u.hp, homeC: u.c, homeR: u.r },
        ),
      );
    }
    side(s) {
      return this.units.filter(u => u.side === s && !u.dead);
    }
    say(k, o) {
      this.events.push(Object.assign({ k, t: this.t }, o));
    }
    free(c, r, u) {
      if (c < 0 || r < 0 || c + u.w > COLS || r + u.h > ROWS) return false;
      for (const v of this.units)
        if (v !== u && !v.dead && gap(c, u.w, v.c, v.w) === 0 && gap(r, u.h, v.r, v.h) === 0) return false;
      if (u.side && this.wall && this.wall.till > this.t)
        for (const [x, y] of this.wall.cells) if (gap(c, u.w, x, 1) === 0 && gap(r, u.h, y, 1) === 0) return false;
      return true;
    }
    gilt(u) {
      return this.gold.some(([c, r]) => u.c === c && u.r === r);
    }
    alone(u) {
      return !this.units.some(v => !v.dead && v.side !== u.side && dist(u, v) <= 1);
    }
    /* how much of their speed somebody has left: chilled, and with their feet in the tide */
    drag(u) {
      return (u.slowTill > this.t ? 1 - u.slowBy : 1) * (!u.side && u.c < this.water ? 1 - this.slow : 1);
    }
    beside(u) {
      return this.units.some(v => v !== u && !v.dead && v.side === u.side && dist(u, v) <= 1);
    }

    step() {
      if (this.over) return;
      const t = ++this.t;
      if (this.air.length) {
        const now = this.air.filter(a => a.at <= t);
        this.air = this.air.filter(a => a.at > t);
        for (const a of now) a.land();
      }
      if (t % 5 === 0) this.half();
      if (this.swells && t % STEPS === 0) for (const u of this.units) if (u.side) u.atk *= this.swells; // bosses and the weekly giant only get angrier
      if (this.holes.length && t === sec(LF.HOLES.after)) this.open();
      for (const u of this.units) {
        if (u.dead) {
          if (u.riseAt && u.riseAt <= t) this.rise(u, 0.4);
        } else this.turn(u);
      }
      const seat = this.units.find(u => !u.dead && u.side === 0 && u.c === SEAT[0] && u.r === SEAT[1]);
      if (seat) this.facts.seat[seat.id] = (this.facts.seat[seat.id] || 0) + 1;
      const us = this.side(0).length,
        them = this.units.some(u => u.side && (!u.dead || u.riseAt));
      if (!them) this.end(true);
      else if (!us || t >= this.limit) this.end(false);
    }
    /* LF.HOLES.after seconds in, something climbs out of every hole nobody was put on and nobody stands on now */
    open() {
      for (const h of this.holes) {
        const on = h.shut || this.side(0).find(u => over(u, h.c, h.r))?.id;
        if (on) {
          h.shut = on;
          (this.facts.shut ??= []).push(on);
          this.say('shut', { c: h.c, r: h.r });
          continue;
        }
        this.add(h.foe);
        const u = this.units.at(-1);
        u.leapt = true;
        u.dead = true;
        if (!this.rise(u, 1)) {
          this.units.pop();
          continue;
        }
        u.rose = 0;
        this.facts.out = (this.facts.out || 0) + 1;
        this.say('hole', { u: u.uid, c: h.c, r: h.r });
      }
      this.holes = [];
    }
    /* twice a second: fires burn, broth warms, and the skald looks up to see who is in front */
    half() {
      const t = this.t;
      // cursed gold takes its price from whoever stands on it. It never takes the last of anybody
      if (this.gold.length)
        for (const v of this.side(0)) if (this.gilt(v)) v.hp = Math.max(1, v.hp - (v.max * LF.GOLD.costs) / 2);
      for (const f of this.fires)
        for (const v of this.side(1))
          if (f.cells.some(([c, r]) => over(v, c, r))) this.hurt(f.by, v, f.n / 2, { dot: true });
      this.fires = this.fires.filter(f => f.till > t);
      for (const v of this.units) {
        if (v.dead) continue;
        if (v.burn) {
          if (v.burn.till <= t) v.burn = null;
          else this.hurt(v.burn.by, v, v.burn.n / 2, { dot: true });
        }
        if (v.act?.k === 'sit') {
          const x = this.units[v.act.v];
          if (x.dead) v.act = null;
          else if (t > v.act.t0) this.hurt(v, x, (v.act.n / (v.act.end - v.act.t0)) * 5, { dot: true });
        } // the Mara is no lighter than she looks
        if (v.mend.length) {
          let n = 0;
          for (const m of v.mend) n += m.n / 2;
          v.mend = v.mend.filter(m => m.till > t);
          this.mendBy(v.mendBy, v, n, true);
        }
      }
      const foes = this.side(1),
        front = least(this.side(0), u => Math.min(99, ...foes.map(f => dist(u, f))) * 10 - u.c);
      if (front && foes.length) this.facts.front[front.id] = (this.facts.front[front.id] || 0) + 1;
    }
    end(win) {
      const us = this.side(0);
      this.over = true;
      this.win = win;
      if (win && us.length === 1 && this.units.filter(u => !u.side).length > 1) this.facts.alone = us[0].id;
      if (win && this.tight && this.t - this.tight.t < 80) this.facts.turned = this.tight.id;
      this.say('end', { win });
    }
    finish() {
      while (!this.over) this.step();
      this.events.length = 0;
      return this.report();
    }
    report() {
      const boss = this.units.find(u => u.boss),
        foes = this.units.filter(u => u.side),
        left = foes.reduce((s, u) => s + Math.max(0, u.hp), 0) / foes.reduce((s, u) => s + u.max, 0);
      return {
        win: this.win,
        seconds: this.t / STEPS,
        left,
        bossLeft: boss ? Math.max(0, boss.hp) / boss.max : 0,
        bandLeft: this.bandLeft(),
        ...this.facts,
      };
    }
    bandLeft() {
      return this.side(0).reduce((s, u) => s + u.hp, 0) / this.bandHp;
    }

    /* what one fighter does this step */
    turn(u) {
      const t = this.t,
        a = u.act;
      if (u.held) {
        if (!u.held.by.dead && u.held.by.act === u.held.act) return;
        u.held = null;
        this.say('wakes', { v: u.uid });
      } // asleep under the Mara, for as long as she sits there
      if (u.stun > t) {
        if (a && a.k === 'trick' && a.hit > t) {
          u.act = null;
          u.trick.at = t + sec(u.trick.every);
          this.facts.broken++;
          this.say('broken', { u: u.uid });
        } else if (a && (!GOING.has(a.k) || a.end <= t)) u.act = null;
        return;
      }
      if (a) {
        if (a.hit === t) a.land?.();
        if (a.end <= t) u.act = null;
        if (u.act) return;
      }
      if (this.over) return;
      if (u.led) {
        if (u.led.till > t && !u.led.by.dead && u.led.by.stun <= t) {
          this.stray(u);
          return;
        }
        u.led = null;
      }
      if (u.mead && (u.mead.till <= t || u.mead.by.dead)) {
        u.mead = null;
        u.target = null;
      }
      if (u.trick && u.trick.at <= t && this.prepare(u)) return;
      if ((u.def.leaps || u.def.slips) && !u.leapt && t >= 4) {
        u.leapt = true;
        if (this.leapBehind(u)) return;
      }
      if (!u.side && u.charge >= 100 && !u.mead && this.oath(u)) return;
      const v = this.pick(u);
      if (v) {
        if (u.next <= t) this.strike(u, v);
        return;
      }
      if (u.walk) this.walk(u);
    }
    foesOf(u) {
      if (u.mead)
        return this.units
          .filter(v => v !== u && !v.dead)
          .sort((a, b) => dist(u, a) * 2 + (a.side ? 0 : 1) - dist(u, b) * 2 - (b.side ? 0 : 1))
          .slice(0, 1); // after the dwarves' mead it's whatever is nearest. Of two equally near, the foe
      if (u.tauntTill > this.t && u.tauntBy && !u.tauntBy.dead) return [u.tauntBy];
      return this.units.filter(v => v.side !== u.side && !v.dead);
    }
    /* the foe to hit from here: keep the one we're on, else nearest, then least health, then upper row */
    pick(u) {
      const all = this.foesOf(u);
      let v = u.target;
      if (v && !v.dead && all.includes(v) && dist(u, v) <= u.reach) return v;
      v = null;
      let bd = 99;
      for (const x of all) {
        const d = dist(u, x);
        if (d <= u.reach && (d < bd || (d === bd && (x.hp < v.hp || (x.hp === v.hp && x.r < v.r))))) {
          v = x;
          bd = d;
        }
      }
      return (u.target = v);
    }
    /* seconds between blows, with everything that speeds up or slows down */
    pace(u) {
      let s = u.every;
      const t = this.t;
      if (u.side) s *= this.cold;
      if (u.hasteTill > t) s /= 1 + u.hasteBy;
      s /= this.drag(u);
      if (u.def.frenzy) s /= 1 + 0.8 * (1 - u.hp / u.max);
      return sec(s);
    }
    strike(u, v) {
      const t = this.t,
        hit = t + 3;
      u.next = t + Math.max(5, this.pace(u));
      u.act = {
        k: 'strike',
        t0: t,
        hit,
        end: t + 6,
        v: v.uid,
        land: () => {
          if (v.dead) {
            v = this.pick(u);
            if (!v) return;
          }
          const far = dist(u, v),
            D = u.def,
            land = () => {
              if (v.dead) return;
              if (far > 1 && this.blocked(u, v)) {
                this.say('block', { u: u.uid, v: v.uid });
                return;
              }
              if (v.side === u.side) {
                this.hurt(u, v, u.atk * (u.mead?.power || 1));
                return;
              }
              this.hurt(u, v, u.atk);
              const wide = u.wide || D.cleave; // how much of the blow reaches whoever stands right beside
              if (wide)
                for (const x of this.side(1 - u.side))
                  if (x !== v && dist(x, v) <= 1 && dist(u, x) <= u.reach) this.hurt(u, x, u.atk * wide);
              if (D.burn && !v.dead) v.burn = { n: u.atk * D.burn.per, till: this.t + sec(D.burn.seconds) + 1, by: u };
              if (D.chills && !v.dead) {
                v.slowBy = 0.25;
                v.slowTill = this.t + 20;
                this.say('chill', { v: v.uid });
              }
            };
          if (u.reach > 2 && far > 1) {
            const at = this.t + Math.max(1, Math.round(far * 0.7));
            this.say('shot', { u: u.uid, v: v.uid, at, kind: D.throws || u.id });
            this.air.push({ at, land });
          } else land();
          if (u.heal) this.tend(u, u.heal * this.bandHp * u.every);
        },
      };
      if (u.side === 0) this.fill(u, 10);
    }
    /* does something thrown from u to v cross the table on its edge? */
    blocked(u, v) {
      const W = this.wall;
      if (!u.side || !W || W.till <= this.t) return false;
      return W.cells.some(
        ([c, r]) => c > v.c && c < u.c && Math.abs(u.r + ((v.r - u.r) * (u.c - c)) / (u.c - v.c) - r) <= 0.5,
      );
    }
    fill(u, n) {
      u.charge = Math.min(100, u.charge + n * this.chargeRate * u.quick);
    }
    weakest(not) {
      let w = null;
      for (const v of this.side(0)) if (v !== not && (!w || v.hp / v.max < w.hp / w.max)) w = v;
      return w;
    }
    mendBy(id, v, n, quiet) {
      const k = Math.min(n, v.max - v.hp);
      if (k <= 0 || v.dead) return;
      v.hp += k;
      if (id) this.facts.healed[id] = (this.facts.healed[id] || 0) + k;
      this.say('heal', { v: v.uid, n: k, quiet });
    }
    tend(u, n) {
      const w = this.weakest();
      if (!w || w.hp >= w.max) return;
      if (u.def.broth) {
        w.mendBy = u.id;
        w.mend.push({ n: n / 4, till: this.t + 40 });
        this.say('broth', { u: u.uid, v: w.uid });
      } else this.mendBy(u.id, w, n);
    }
    /* the Keepers' bond: a foe falling or an Oath being kept warms the whole band */
    keep() {
      const k = this.bonds.keepers.value;
      if (k)
        for (const w of this.side(0))
          if (w.hp < w.max) {
            const n = Math.min(w.max * k, w.max - w.hp);
            w.hp += n;
            this.say('heal', { v: w.uid, n, bond: true });
          }
    }
    hurt(u, v, n, o = {}) {
      if (v.dead) return;
      const t = this.t,
        F = this.facts;
      if (!o.shared) {
        if (u.c === SEAT[0] && u.r === SEAT[1] && u.w === 1) n *= u.trick?.kind === 'seat' ? u.trick.power : 1.2;
        if (u.side === 0 && this.gold.length && this.gilt(u)) n *= 1 + LF.GOLD.stronger;
        if (u.side === 0 && u.calling === 'hunters' && this.bonds.hunters.value && this.alone(u))
          n *= 1 + this.bonds.hunters.value;
        if (v.side === 0) {
          if (v.calling === 'shieldwall' && this.bonds.shieldwall.value && this.beside(v))
            n *= 1 - this.bonds.shieldwall.value;
          if (v.half > 0) {
            v.half--;
            n /= 2;
            this.say('half', { v: v.uid });
          }
          if (v.pledge <= t) {
            const p = this.units.find(x => x.pledge > t && !x.dead && x !== v && dist(x, v) <= 1);
            if (p) {
              n /= 2;
              this.hurt(u, p, n, { shared: true, trick: o.trick });
            }
          }
        }
      }
      if (v.toughTill > t) n *= 1 - v.tough;
      const big = o.big || o.trick;
      let left = n;
      if (v.shield > 0) {
        const s = Math.min(v.shield, left);
        v.shield -= s;
        left -= s;
      }
      const did = Math.min(n, n - left + v.hp);
      v.hp -= left;
      const K = v.side ? 'dealt' : 'taken',
        id = v.side ? u.id : v.id;
      F[K][id] = (F[K][id] || 0) + did;
      if (v.side === 0 && !o.shared && !o.dot) this.fill(v, 6);
      this.say('hit', { u: u.uid, v: v.uid, n, big, shared: o.shared, dot: o.dot });
      if (v.hp <= 0) this.fall(v, u);
    }
    fall(v, u) {
      v.dead = true;
      v.act = null;
      v.hp = 0;
      v.stun = 0;
      v.burn = null;
      v.mend = [];
      v.fellAt = this.t;
      const F = this.facts;
      if (v.side) {
        const again = v.def.rises && v.rose < v.def.rises;
        if (again) v.riseAt = this.t + 14;
        else {
          if (v.as) (F.copies ??= []).push(v.as);
          if (u.side === 0) {
            F.kills[u.id] = (F.kills[u.id] || 0) + 1;
            F.last = u.id;
          }
          F.slain[v.id] = (F.slain[v.id] || 0) + 1;
          this.keep();
        }
      } else F.fell.push({ id: v.id, by: u.id, t: this.t / STEPS });
      this.say('fall', { v: v.uid, by: u.uid, again: !!v.riseAt });
    }
    rise(u, part) {
      let at = null;
      for (let d = 0; d < 7 && !at; d++)
        for (let r = 0; r < ROWS && !at; r++)
          for (let i = 0; i < COLS && !at; i++) {
            const c = u.side ? COLS - 1 - i : i;
            if (Math.max(Math.abs(c - u.c), Math.abs(r - u.r)) === d && this.free(c, r, u)) at = [c, r];
          }
      if (!at) return false;
      [u.c, u.r] = at;
      u.dead = false;
      u.riseAt = 0;
      u.rose++;
      u.hp = u.max * part;
      u.next = this.t + 8;
      u.target = null;
      u.act = { k: 'rise', t0: this.t, end: this.t + 6 };
      this.say('rise', { u: u.uid });
      return true;
    }

    /* ---------- walking ---------- */
    walk(u) {
      const goal = this.foesOf(u),
        seen = new Set([u.r * COLS + u.c]);
      let edge = [[u.c, u.r, null]],
        found = null;
      if (!goal.length) return;
      const dirs = u.side ? DIRS.map(([a, b]) => [-a, b]) : DIRS;
      while (edge.length && !found) {
        const next = [];
        for (const [c, r, first] of edge)
          for (const [dc, dr] of dirs) {
            const x = c + dc,
              y = r + dr,
              k = y * COLS + x;
            if (seen.has(k) || !this.free(x, y, u)) continue;
            seen.add(k);
            const step = first || [x, y];
            next.push([x, y, step]);
          }
        let best = 99;
        for (const [c, r, step] of next)
          for (const v of goal) {
            const d = distTo(c, r, u, v);
            if (d <= u.reach && d < best) {
              best = d;
              found = step;
            }
          }
        edge = next;
      }
      if (!found) {
        // no free path: get as close as we can
        const near = (c, r) => Math.min(...goal.map(v => distTo(c, r, u, v)));
        let b = near(u.c, u.r);
        for (const [dc, dr] of dirs)
          if (this.free(u.c + dc, u.r + dr, u) && near(u.c + dc, u.r + dr) < b) {
            b = near(u.c + dc, u.r + dr);
            found = [u.c + dc, u.r + dr];
          }
      }
      if (found) this.move(u, found, 'walk', (u.walk * (u.side ? this.cold : 1)) / this.drag(u));
    }
    move(u, [c, r], k, s) {
      u.act = { k, t0: this.t, end: this.t + sec(s), fc: u.c, fr: u.r };
      u.c = c;
      u.r = r;
      u.target = null;
    }
    farthest(u) {
      let f = null,
        bd = -1;
      for (const v of this.side(1 - u.side)) {
        const d = dist(u, v);
        if (d > bd || (d === bd && (u.side ? v.c < f.c : v.c > f.c)) || (d === bd && v.c === f.c && v.hp < f.hp)) {
          f = v;
          bd = d;
        }
      }
      return f;
    }
    spotBeside(u, v) {
      let best = null,
        bs = -99;
      for (let c = v.c - 1; c <= v.c + v.w; c++)
        for (let r = v.r - 1; r <= v.r + v.h; r++) {
          if (!this.free(c, r, u)) continue;
          const s = (u.side ? v.c - c : c - v.c) * 2 - Math.abs(r - v.r);
          if (s > bs) {
            bs = s;
            best = [c, r];
          }
        }
      return best;
    }
    leapBehind(u) {
      const v = this.farthest(u);
      if (!v || dist(u, v) <= 1) return false;
      const at = this.spotBeside(u, v);
      if (!at) return false;
      this.move(u, at, 'leap', 0.6);
      u.next = this.t + 8;
      this.say('leap', { u: u.uid });
      return true;
    }

    /* ---------- Oaths ----------
     Each entry answers "is this the moment?" with false, or with what happens half a second later. */
    oath(u) {
      if (!this.side(1).length) return false;
      const plan = OATHS[u.id]?.call(this, u, u.power);
      if (!plan) return false;
      const from = [u.c, u.r];
      if (plan.to) {
        [u.c, u.r] = plan.to;
        u.target = null;
      }
      const hit = this.t + (plan.to ? 6 : 5),
        low = this.bandLeft();
      if (low < 0.5) this.tight = { id: u.id, t: this.t };
      u.charge = 0;
      this.facts.oaths[u.id] = (this.facts.oaths[u.id] || 0) + 1;
      u.act = {
        k: 'oath',
        t0: this.t,
        hit,
        end: hit + (plan.to ? 5 : 4),
        land: plan.land || plan,
        ...(plan.to ? { fc: from[0], fr: from[1] } : {}),
      };
      this.say('oath', { u: u.uid });
      this.keep();
      return true;
    }
    near(u) {
      return least(this.side(1), f => dist(u, f));
    }
    /* the square block of the given size that catches the most foes, heaviest first */
    thickest(size) {
      const foes = this.side(1);
      let best = null,
        bs = 0;
      for (let c = 0; c <= COLS - size; c++)
        for (let r = 0; r <= ROWS - size; r++) {
          const inn = foes.filter(f => gap(c, size, f.c, f.w) === 0 && gap(r, size, f.r, f.h) === 0),
            s =
              inn.length * 1e6 +
              inn.reduce((q, f) => q + f.hp / f.max, 0) * 10 +
              (inn.some(f => f.act?.k === 'trick') ? 5e5 : 0);
          if (inn.length && s > bs) {
            bs = s;
            best = [c, r];
          }
        }
      return best;
    }
  }

  const long = (P, most) => Math.min(most, P); // longer spells have a ceiling, stronger blows don't
  const OATHS = {
    ragna(u, P) {
      if (dist(u, this.near(u)) > 3) return false;
      return () => {
        for (const x of this.side(0)) {
          x.hasteBy = Math.min(0.8, 0.25 * P);
          x.hasteTill = this.t + 50;
        }
        for (const f of this.side(1))
          if (dist(u, f) <= 2) {
            f.tauntBy = u;
            f.tauntTill = this.t + 30;
            f.target = null;
          }
      };
    },
    bersi(u, P) {
      if (dist(u, this.near(u)) > 2) return false;
      return () => {
        u.pledge = u.toughTill = this.t + sec(4 * long(P, 1.75));
        u.tough = Math.min(0.7, 0.4 + 0.05 * (P - 1));
      };
    },
    thyra(u, P) {
      const at = this.thickest(2);
      if (!at) return false;
      return () => {
        this.say('net', { u: u.uid, c: at[0], r: at[1] });
        for (const f of this.side(1))
          if (gap(at[0], 2, f.c, f.w) === 0 && gap(at[1], 2, f.r, f.h) === 0) {
            f.stun = Math.max(f.stun, this.t + Math.round((f.boss ? 13 : 25) * long(P, 1.6)));
            f.netTill = f.stun;
            this.hurt(u, f, u.atk * 1.5 * P, { big: true });
          }
      };
    },
    yrsa(u, P) {
      const v = least(this.side(1), f => -f.hp);
      return () => {
        const at = this.t + Math.max(2, Math.round(dist(u, v) * 0.5));
        this.say('shot', { u: u.uid, v: v.uid, at, kind: 'price' });
        this.air.push({
          at,
          land: () => {
            if (!v.dead) {
              v.slowBy = 0.4;
              v.slowTill = this.t + 40;
              this.hurt(u, v, u.atk * 5 * P, { big: true });
            }
          },
        });
      };
    },
    dagny(u, P) {
      const w = this.weakest();
      if (!w || w.hp / w.max > 0.72) return false;
      return () => {
        const f = this.near(u);
        if (f) {
          this.say('drain', { u: u.uid, v: f.uid });
          this.hurt(u, f, u.atk * 3 * P, { big: true });
        }
        const x = this.weakest();
        if (x) this.mendBy(u.id, x, u.atk * 3 * P + this.bandHp * 0.1);
      };
    },
    jorunn(u, P) {
      const w = this.weakest(u),
        spots = [[u.c, u.r, 0]];
      if (w) for (const [dc, dr] of DIRS) if (this.free(w.c + dc, w.r + dr, u)) spots.push([w.c + dc, w.r + dr, 0.5]);
      let to = null,
        bs = 0;
      for (const [c, r, x] of spots) {
        const s = this.side(1).filter(f => distTo(c, r, u, f) <= 1).length;
        if (s && s + x > bs) {
          bs = s + x;
          to = [c, r];
        }
      }
      if (!to) return false;
      return {
        to,
        land: () => {
          this.say('slam', { u: u.uid });
          for (const f of this.side(1))
            if (dist(u, f) <= 1) {
              f.stun = Math.max(f.stun, this.t + (f.boss ? 5 : 10));
              this.hurt(u, f, u.atk * 2.5 * P, { big: true });
            }
        },
      };
    },
    /* the table goes up in the column in front of him. Whoever stood there is pushed back; big foes stay where they are */
    hakon(u, P) {
      if (dist(u, this.near(u)) > 2 || u.c + 1 >= COLS) return false;
      return () => {
        const c = u.c + 1,
          cells = [],
          till = this.t + sec(4 * long(P, 1.75));
        if (c >= COLS) return;
        u.toughTill = till;
        u.tough = Math.min(0.7, 0.4 + 0.05 * (P - 1));
        for (let r = Math.max(0, u.r - 1); r <= Math.min(ROWS - 1, u.r + 1); r++) {
          const f = this.side(1).find(x => over(x, c, r));
          if (f && !f.boss) {
            const to = [
              [c + 1, r],
              [c + 1, r - 1],
              [c + 1, r + 1],
            ].find(([x, y]) => this.free(x, y, f));
            if (to) {
              this.move(f, to, 'shove', 0.3);
              f.stun = Math.max(f.stun, this.t + 8);
            }
          }
          if (!this.side(1).some(x => over(x, c, r))) cells.push([c, r]);
        }
        this.wall = { cells, till, from: this.t, by: u.uid };
        this.say('table', { u: u.uid, cells, till });
      };
    },
    skeggi(u, P) {
      if (!this.side(1).some(f => dist(u, f) <= 1)) return false;
      return () => {
        this.say('slam', { u: u.uid, swing: true });
        for (const f of this.side(1))
          if (dist(u, f) <= 1) {
            this.hurt(u, f, u.atk * 3 * P, { big: true });
            if (!f.dead && !f.boss && f.hp / f.max < 0.15) this.hurt(u, f, f.hp + f.shield + 1, { big: true });
          }
      };
    },
    valgard(u, P) {
      const v = this.pick(u);
      if (!v || dist(u, v) > 1) return false;
      return () => {
        const x = v.dead ? this.pick(u) : v;
        if (!x) return;
        this.say('write', { u: u.uid, v: x.uid });
        this.hurt(u, x, u.atk * 4 * P, { big: true });
        if (x.dead) {
          u.charge = 50;
          u.atk *= 1.1;
          this.say('name', { u: u.uid, v: x.uid });
        }
      };
    },
    eldrid(u, P) {
      const at = this.thickest(3);
      if (!at) return false;
      const cells = [];
      for (let i = 0; i < 9; i++) cells.push([at[0] + (i % 3), at[1] + Math.floor(i / 3)]);
      return () => {
        const land = this.t + 5;
        this.say('barrel', { u: u.uid, c: at[0] + 1, r: at[1] + 1, at: land });
        this.air.push({
          at: land,
          land: () => {
            this.fires.push({ cells, till: this.t + 60, n: u.atk * 0.7 * P, by: u, from: this.t });
            this.say('blaze', { cells, till: this.t + 60 });
          },
        });
      };
    },
    ingolf(u, P) {
      const down = this.units.filter(x => !x.side && x.dead);
      if (!(down.length && !u.woke) && dist(u, this.near(u)) > 4) return false;
      return () => {
        for (const x of this.side(0)) {
          x.hasteBy = Math.min(0.8, 0.2 * P);
          x.hasteTill = this.t + 60;
        }
        const w = u.woke
          ? null
          : least(
              this.units.filter(x => !x.side && x.dead),
              x => -x.max * x.atk,
            );
        if (w && this.rise(w, Math.min(1, P / 3))) {
          u.woke = true;
          this.say('woken', { u: u.uid, v: w.uid });
        }
      };
    },
    groa(u, P) {
      const w = this.weakest();
      if (!w || w.hp / w.max > 0.8) return false;
      return () => {
        for (const x of this.side(0)) {
          x.mendBy = u.id;
          x.mend.push({ n: (x.max * 0.2 * P) / 6, till: this.t + 60 });
          x.half = 1;
        }
        this.say('warm', { u: u.uid });
      };
    },
  };
  Object.assign(Battle, { COLS, ROWS, SEAT, STEPS, DIRS, dist, sec, OATHS });
  LF.Battle = Battle;
  LF.GOLD = { stronger: 1, costs: 0.05 }; // cursed gold: how much harder a hero hits from it, and the part of their full health it takes each second
  LF.MIMIC = { share: 1, alone: 0.4, hp: 142, dps: 9.1 }; // changelings: how big a copy is against any other foe of the stage, how big one with nobody opposite, and an ordinary hero's health and damage a second
  LF.HOLES = { after: 3, strength: 0.5 }; // seconds until they open, and what climbs out against a whole foe of its kind

  /* the foes standing at a cairn: [{ id, c, r, hp, attack }] */
  LF.waveFor = (n, scale = 1) => {
    const C = LF.cairn(n),
      row = LF.stageRow(n),
      list = [];
    C.wave.split('|').forEach((line, r) =>
      [...line].forEach((ch, c) => {
        if (ch !== '.') list.push({ id: ch === 'B' ? C.place.boss : C.place.foes[ch], c: c + 4, r });
      }),
    );
    list.gold = C.gold;
    if (C.holes) for (const [c, r] of C.holes) list.push({ id: C.place.under, c, r, hole: true });
    const part = f => (f.hole ? LF.HOLES.strength : 1);
    const H = list.reduce((s, f) => s + LF.foes[f.id].hp * part(f), 0),
      D = list.reduce((s, f) => s + LF.foes[f.id].dps * part(f), 0);
    for (const f of list) {
      const d = LF.foes[f.id];
      f.hp = (row.hp * scale * d.hp * part(f)) / H;
      f.attack = ((row.dps * scale * d.dps * part(f)) / D) * d.every;
    }
    // One blow at a time is too little against so many heroes, unless each blow fells one. So a boss starts gently and gets angrier
    const A = LF.economy.anger,
      boss = n >= A.from && list.find(f => LF.foes[f.id].boss);
    if (boss) {
      list.swells = n % 50 ? A.each : A.hall;
      boss.wide = n >= A.full ? 1 : n >= A.half ? 0.5 : 0;
    }
    return list;
  };
})();
