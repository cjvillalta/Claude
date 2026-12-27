/* main.js: the loop. One cairn after another: march, fight, take the silver, march on.
   The player can stop it at any time to arrange the board. */
(() => {
  const LF = globalThis.LF,
    G = LF.game,
    E = LF.economy,
    H = LF.heroes,
    Sc = LF.scene,
    U = LF.ui,
    T = LF.text,
    K = LF.told,
    $ = s => document.querySelector(s),
    any = a => a[Math.floor(Math.random() * a.length)];
  const A = {
    S: null,
    newcomers: [],
    /* apart from the road: up at the gate, or with Kraka while she tells again of a boss. n: his stage, k: which telling, S: the people in it (engine/telling.js) */
    atGate: null,
    tale: null,
    get apart() {
      return this.atGate || this.tale;
    },
    /* whoever stands on the board: the player's own, or the people in the tale */
    get band() {
      return this.tale ? this.tale.S : this.S;
    },
    phase: 'load',
    part: 0,
    tau: 0,
    acc: 0,
    battle: null,
    placing: false,
    hidden: 0,
    saveIn: 0,
    stepIn: 0,
    talk: [],
    talkIn: 0,
    idleIn: 0,
    frames: 0,
    late: 0,
    pace: { t: 0, n: 0, late: 0, bad: 0 },
    async start() {
      await LF.save.ready?.();
      const old = LF.save.load();
      this.S = G.upgrade(old);
      const S = this.S,
        fresh = !old;
      if (fresh) new Image().src = 'assets/scenes/vaka.webp'; // the first thing anybody sees
      G.autoBoard(S);
      LF.saga.names(S);
      LF.tale.catchUp(S);
      Sc.init($('#scene'));
      Sc.sound = (n, x, soft) => LF.audio.play(n, x === undefined ? 0 : x / 195 - 1, soft);
      Sc.hidden = f => !f.side && this.unmet(f.id);
      Sc.onOath = id => {
        if (this.battle.units.some(u => u.boss) && performance.now() - (this.cutAt || 0) > 3500) {
          this.cutAt = performance.now();
          U.cut(id);
        }
      };
      this.applySettings();
      U.init();
      LF.sail.init();
      this.hands();
      addEventListener('resize', () => Sc.resize());
      document.addEventListener('visibilitychange', () => this.seen());
      addEventListener('pagehide', () => LF.save.store(this.S));
      for (const e of ['pointerup', 'touchend', 'click', 'keydown']) addEventListener(e, () => LF.audio.start(), true);
      await Promise.all([
        Sc.realm(LF.cairn(S.stage).place.realm),
        ...G.owned(S).map(id => Sc.sheet(id)),
        ...LF.waveFor(S.stage).map(f => Sc.sheet(f.id)),
      ]);
      const away = Date.now() - S.seen;
      if (fresh) this.begin();
      else this.resume();
      requestAnimationFrame(t => {
        this.last = t;
        this.loop(t);
      });
      // a phone that went dark in the middle of the last telling, or of a question, still owes both
      if (!fresh && !this.comeBack(away)) {
        this.paid(G.takeSpoils(S));
        this.ask();
      }
      if (S.ashes) U.later(() => U.ashes());
      // paid for, but the phone went out before it was handed over
      if (LF.services.shop.real)
        LF.services.shop
          .owned()
          .then(l => {
            const r = G.restore(S, l);
            if (r.got.length) this.welcome(r.got.filter(q => q.fresh).map(q => q.id));
          })
          .catch(() => {});
      LF.services.track('session_start', { first: fresh });
      LF.services
        .age()
        .then(a => {
          LF.services.minor = a === 'minor';
        })
        .catch(() => {});
      LF.save.connect().then(s => {
        if (s && (s.tally?.clears || 0) > this.S.tally.clears) this.adopt(s);
      });
      if (window.claude?.hot) {
        try {
          claude.hot.snapshot?.(() => this.S);
        } catch {}
      }
      this.ahead();
    },
    /* the pictures this stretch of road needs, the next place's once it is near, and whoever is about to join. What nobody needs any more is let go */
    async ahead() {
      const S = this.S,
        n = S.stage,
        step = LF.cairn(n).step,
        near = [n, ...(step > 5 ? [n - step + 10] : []), ...(step < 2 && n > 10 ? [n - step - 1] : [])].map(LF.cairn),
        soon = LF.storyHeroes.filter(id => H[id].join <= S.best + 5),
        ids = new Set([...G.owned(S), ...soon]),
        realms = new Set(near.map(C => C.place.realm));
      for (const C of near) {
        for (const id of [...Object.values(C.place.foes), C.place.boss, C.place.under]) if (id) ids.add(id);
        if (C.place.foes.c === 'changeling') for (const id in S.board) ids.add('copy-' + id);
      }
      if (LF.sail.wolfOn(S)) ids.add('wolfgrey');
      if (S.doors.cub) ids.add('cub' + Math.max(1, G.cubSize(S)));
      if (S.wall || S.best >= E.magpie.from - 2) ids.add('magpie');
      if (this.atGate) {
        ids.add(this.atGate.id);
        realms.add('utgard');
      }
      if (this.tale) {
        for (const id of this.inTale(this.tale.S)) ids.add(id);
        realms.add(LF.cairn(this.tale.n).place.realm);
      }
      const key = [...ids, ...realms].join();
      if (key === this.wants) return;
      this.wants = key;
      Sc.tidy(ids, realms);
      for (const r of realms) await Sc.realm(r);
      for (const id of ids) if (this.wants === key) await Sc.sheet(id);
    },
    /* the very first time: the board is empty and Ragna is in the player's hand */
    begin() {
      const S = this.S;
      S.board = {};
      S.seats = {};
      S.auto = false;
      this.arrange(true);
      LF.sail.warm(1); // the first map, while the first scene is read
      LF.tale.play(LF.tale.due(S, 1, 'before'), () => {
        if (!LF.tale.named) U.title('Longfire', 'The gods are dead. Their promises aren’t.');
        setTimeout(() => {
          if (!Object.keys(this.S.board).length) for (const l of K.board.first_time) U.kraka(l);
        }, 1600);
      });
    },
    applySettings() {
      const s = this.S.settings;
      LF.music.set(s.music);
      LF.audio.set(s.sound);
      Sc.calm = s.calm;
      document.body.classList.toggle('calm', !!s.calm);
      document.body.classList.toggle('large', !!s.large);
      if (U.tabKey) U.fit(true);
    },
    hint: boss => T.bossHint?.[boss] || K.boss_hints[boss === 'barrowking' ? 'audun' : boss],
    /* after a Rekindling the band runs through the ground it knows */
    speed() {
      return this.tale ? this.S.settings.speed || 1 : G.speed(this.S);
    },
    toggleSpeed() {
      const s = this.S.settings;
      s.speed = s.speed === 2 ? 1 : 2;
      LF.audio.play('tap');
      U.refresh();
    },
    /* somebody who is with the band already, but whom the player only meets in the scene on the way to the next fight. Until then nothing on the screen gives them away */
    unmet(id) {
      return !this.placing && this.newcomers.includes(id);
    },
    /* something said once, ever */
    once(key, fn) {
      if (this.S.told[key]) return false;
      this.S.told[key] = 1;
      fn();
      return true;
    },

    /* ---------- the road ---------- */
    /* back on the road after something else: the phone was dark, or they were at the gate, or with Kraka. Before a level nobody has won yet the ship waits on the map, as it does after a win */
    resume() {
      const S = this.S;
      this.enter(true);
      if (S.stage < 2 || S.stage <= S.best || G.unanswered(S)) return;
      this.beat = S.stage - 1;
      this.fresh = false;
      this.phase = 'won';
      this.part = 1;
    },
    /* first: nothing came before. back: they lost and fell back. ashore: the boat has just put them on land, close to the board */
    enter(first, back, ashore) {
      if (this.prize) this.takePrize();
      this.atGate = this.tale = null;
      U.getUp();
      if (first) LF.sail.stop();
      const S = this.S;
      this.tales = back ? [] : LF.tale.due(S, S.stage, 'before');
      this.newcomers = this.tales.map(t => t.s.joins).filter(id => S.heroes[id]);
      this.landed = null;
      LF.tale.warm(S);
      this.mapless = 0;
      const C = LF.cairn(S.stage),
        was = Sc.place;
      LF.sail.warm(S.stage, G.landing(S, S.stage + 1));
      this.battle = G.battle(S);
      this.tau = 0;
      this.acc = 0;
      this.part = ashore ? 0.4 : back ? 0.55 : first ? 0.3 : 0;
      this.phase = 'march';
      Sc.tau = 0;
      Sc.hold = 0;
      Sc.fx = Sc.fx.filter(q => q.kind === 'num' || q.kind === 'flake' || q.kind === 'say');
      this.lastEase = LF.sums.ease(this.part);
      Sc.before = first || ashore ? null : Sc.mile;
      if (first) Sc.world = S.stage * Sc.AHEAD - Sc.AHEAD * (1 - this.lastEase);
      Sc.mile = Sc.world + Sc.AHEAD * (1 - this.lastEase);
      Sc.show(this.battle, C.place, S.stage);
      if (was && was !== C.place && !back) {
        U.title(C.place.name, C.again ? 'The same road, by moonlight' : T.places[C.place.name]);
        const say = () => this.once('arrive.' + C.place.realm, () => U.kraka(LF.river.arrive[C.place.name]));
        if (!C.again && !first) {
          if (this.newcomers.length)
            this.landed = say; // Kraka may well name them, so she waits until they have been met
          else say();
        }
      }
      if (this.newcomers.length) U.build(); // no card yet for somebody the player is about to meet
      this.ahead();
      LF.audio.air(C.hall.id);
      if (S.stage > 2 && S.stage < 9 && Object.values(S.heroes).every(h => h.lv < 2) && $('.q.every:not([disabled])'))
        this.once('raise', () => {
          U.toast(null, T.raiseFirst);
          $('.q.every').classList.add('call');
        });
      if (!first && !back) {
        if (C.step === 8 && !C.again) this.once('hint.' + C.place.boss, () => U.kraka(this.hint(C.place.boss)));
        for (const [has, key, words] of [
          [C.holes.length, 'holes', T.holesFirst],
          [C.wave.includes('c'), 'changelings', T.changelingFirst],
          [C.gold.length, 'gold', T.goldFirst],
        ])
          if (has) this.once('new.' + key, () => U.kraka(words));
        if (S.best >= E.draws.from && U.TABS.feathers.open(S))
          this.once('feathers', () => {
            U.kraka(`<b>${T.feathersOpen[0]}</b><br>${T.feathersOpen[1]}`);
          });
        this.banter();
      }
    },
    /* some screens ask for 120 pictures a second. Sixty will do, and the battery lasts longer */
    loop(now) {
      requestAnimationFrame(t => this.loop(t));
      const gap = now - this.last || 0;
      if (gap < 10 && this.frames) return;
      const dt = Math.min(0.05, gap / 1000);
      this.last = now;
      if (document.hidden) return;
      this.frames++;
      if (gap > 34) this.late++;
      this.tune(dt, gap > 34);
      const S = this.S,
        sp = this.phase === 'place' ? 1 : this.speed(),
        paused = (this.still =
          LF.tale.on || (!$('#sheet').hidden && !!$('#sheet').dataset.hold) || (this.going && this.phase !== 'fight'));
      Sc.speed = sp;
      S.played += dt;
      if (this.tale || (LF.sail.stay && !paused)) this.meanwhile(dt);
      Sc.day = LF.sums.clamp(G.hourLeft(S) ? 1 : 0, Sc.day - dt / 4, Sc.day + dt / 4); // the sun takes four seconds, up or down
      if (!paused) this.advance(dt * sp * Sc.slow);
      if (!paused || LF.sail.all) LF.sail.update(LF.sail.phase === 'look' || LF.sail.all ? dt : dt * Math.min(2, sp));
      const C = LF.cairn(S.stage);
      Sc.tau = this.tau;
      Sc.along = this.tale ? 1 : (C.step + (this.phase === 'march' ? LF.sums.ease(this.part) : 1)) / 10;
      /* behind a painting that fills the screen nothing needs to be drawn. Now and then it is all the same, because that fetches the pictures for what comes next */
      if (!U.hidesAll || this.frames % 30 === 0) {
        if (!LF.sail.covers) {
          Sc.update(dt, this.phase, this.tau, this.part);
          Sc.draw();
        }
        LF.sail.draw();
      }
      if (!paused) this.magpie(dt);
      if (this.prize && Sc.slow === 1) this.takePrize();
      U.frame(now / 1000, dt);
      LF.music.tick(now / 1000);
      if (this.talk.length && !paused && (this.talkIn -= dt) <= 0) this.sayNext();
      if ((this.saveIn += dt) > 10) {
        this.saveIn = 0;
        LF.save.store(S);
      }
    },
    /* while Kraka tells, the band fights on behind whoever beat it. The fights are worked out all the same, only nobody sees them.
       With nobody in their way they wait for the player, and a boat that waits earns what it would earn with the game closed */
    meanwhile(dt) {
      const S = this.S,
        fights = this.tale && S.wall && S.stage < S.wall;
      this.idleIn += dt;
      if (this.idleIn < (fights ? E.timing.clear / G.speed(S) : 1)) return;
      const hours = this.idleIn / 3600;
      this.idleIn = 0;
      if (fights) {
        const n = S.stage;
        if (G.settleFight(S, G.battle(S).finish()).win) S.stage = n;
        return;
      }
      const p = G.payOf(S, hours);
      S.silver += p.silver;
      S.tally.silver += p.silver;
      S.iron += p.iron;
      S.marks += p.marks;
    },
    /* a phone that can't keep up gets a picture with fewer dots. It takes three bad stretches of two seconds in a row, so a hiccup while pictures load changes nothing */
    tune(dt, late) {
      const q = this.pace;
      q.t += dt;
      q.n++;
      if (late) q.late++;
      if (q.t < 2) return;
      q.bad = q.late > q.n * 0.4 ? q.bad + 1 : 0;
      q.t = q.n = q.late = 0;
      if (q.bad >= 3 && Sc.sharp > 1.5) {
        q.bad = 0;
        Sc.sharp = Math.max(1.5, Math.min(Sc.sharp, devicePixelRatio || 1) - 0.5);
        Sc.resize();
        LF.sail.fit();
      }
    },
    advance(dt) {
      if (this.phase === 'march') {
        if (Sc.hold > 0) {
          Sc.hold -= dt;
          return;
        }
        this.part = Math.min(1, this.part + dt / E.timing.march);
        if ((this.stepIn -= dt) < 0) {
          this.stepIn = 0.24 + Math.random() * 0.08;
          LF.audio.play('step', Math.random() * 1.2 - 0.6);
        }
        const e = LF.sums.ease(this.part);
        Sc.world += (e - this.lastEase) * Sc.AHEAD;
        this.lastEase = e;
        if (this.tales?.length && this.part > 0.74) {
          const t = this.tales;
          this.tales = null;
          this.toldAt = this.S.stage;
          LF.tale.play(t, () => {
            for (const id of this.newcomers) this.joined(id);
            this.landed?.();
          });
          return;
        }
        if (this.part < 1) return;
        this.phase = 'fight';
        if (this.atGate) {
          LF.audio.play('boss');
          return;
        }
        const b = this.battle.units.find(u => u.boss);
        if (this.tale) this.tells(b);
        else if (b) {
          LF.audio.play('boss');
          if (this.met !== this.S.stage) {
            // the first time they stand before him, everybody holds still for a second while he is named
            this.met = this.S.stage;
            Sc.hold = 1.1;
            Sc.shakeT = 0.5;
            Sc.lookAt(Sc.fig(b.uid), 0.06, 1);
            U.title(...U.nameOf(b.id), 'foe');
          }
          const w = T.bossBefore[b.id],
            own = w && H[w[0]] && this.S.heroes[w[0]];
          if (w && this.toldAt !== this.S.stage)
            U.toast(own ? w[0] : null, b.id === 'fenrir' ? w[1] : `“${w[1]}”`, { now: true });
        }
      } else if (this.phase === 'fight') {
        if (Sc.hold > 0) {
          Sc.hold -= dt;
          return;
        }
        this.acc += dt;
        const step = 1 / LF.Battle.STEPS;
        while (this.acc >= step && !this.battle.over) {
          this.acc -= step;
          this.battle.step();
        }
        this.tau = this.battle.t + Math.min(1, this.acc / step);
        if (this.battle.swells && !this.apart && this.battle.t > 50) this.once('anger', () => U.kraka(T.anger));
        if (this.battle.over) this.finish();
      } else if (this.phase === 'won' || this.phase === 'lost') {
        this.part = Math.min(1, this.part + dt / (this.phase === 'lost' ? 1.2 : this.felled ? 1.7 : 0.8));
        if (this.apart) return;
        if (this.phase === 'lost') {
          // the card stays up until they choose, or for a while
          if (!U.stands(dt / this.speed())) this.fallBack(true);
        } else if (this.part === 1) this.sailOn(dt);
      } else if (this.phase === 'choice' && this.asks) {
        this.part = Math.min(1, this.part + dt / 1.7);
        if (this.part === 1) this.ask();
      }
    },
    /* after a win the boat takes them to the next stop. To ground nobody has won yet it goes only when the player says so; ground they know from before a Rekindling it passes by itself.
       When they stay where they are, they simply go on */
    sailOn(dt = 0) {
      const S = this.S,
        from = this.beat,
        told = LF.tale.due(S, from, 'after');
      if (this.gate) {
        this.gate = false;
        told.push({ hall: 'utgard', s: LF.scenes.utgard[0] });
      }
      if (told.length) {
        LF.tale.play(told, () => this.sailOn());
        return;
      }
      if (S.stage !== from + 1 || LF.sail.open) {
        this.enter(false);
        return;
      }
      if (!LF.sail.ready(from) && (this.mapless = (this.mapless || 0) + dt) < 2.5) {
        // the map is still being fetched. They stand by their fire for a moment, and then sail on a map without its paint
        this.phase = 'won';
        this.part = 1;
        return;
      }
      this.phase = 'sail';
      LF.sail.trip(from, S.stage, {
        first: this.fresh,
        stay: S.stage > S.best,
        pass: () => this.pass(),
        until: G.landing(S),
        done: () => {
          this.enter(false, false, true);
          if (from === 1) this.once('crossed', () => U.kraka(T.firstCrossing));
          if (from === E.ship) this.once('ship', () => U.kraka(T.shipWon));
        },
      });
    },
    /* on ground they know the ship passes the next fire, if they'd win there and nobody has anything new to say. The fight is worked out all the same, and what it brings goes into the band at once.
       Returns what is to happen as they go by, or nothing when they have to get out */
    pass() {
      const S = this.S,
        news = when => LF.tale.due(S, S.stage, when).length;
      if (!G.passes(S) || news('before') || news('after')) return null;
      const rep = G.battle(S).finish();
      return rep.win
        ? () => {
            const out = G.settleFight(S, rep);
            G.raiseAll(S);
            this.once('passing', () => U.kraka(T.passing));
            LF.services.track('stage_pass', { stage: out.n });
            this.ahead();
            this.changed();
            return `+${U.short(out.silver)}`;
          }
        : null;
    },
    finish() {
      if (this.atGate) {
        this.gateDone();
        return;
      }
      if (this.tale) {
        this.toldDone();
        return;
      }
      const S = this.S,
        rep = this.battle.report(),
        n = S.stage,
        C = LF.cairn(n),
        boss = C.boss && C.place.boss,
        out = G.settleFight(S, rep);
      this.fought = this.kept(rep, n);
      if (S.wall && n < S.wall) S.stage = n; // they earn where they are until the player sends them back to whoever beat them
      this.beat = n;
      this.fresh = out.first;
      this.felled = rep.win && boss;
      this.phase = rep.win ? 'won' : 'lost';
      this.part = 0;
      this.tau = this.battle.t;
      LF.services.track(rep.win ? 'stage_clear' : 'stage_fail', { stage: n, seconds: rep.seconds });
      if (rep.win) {
        U.beat();
        /* what they get. After the last blow on a boss it waits until time runs on */
        this.prize = () => {
          const q = $('#stage').getBoundingClientRect(),
            [silver, embers] = [...document.querySelectorAll('.purse svg')].map(s => {
              const p = s.getBoundingClientRect();
              return [p.x - q.x + p.width / 2, p.y - q.y + p.height / 2];
            });
          LF.audio.play(boss ? 'win' : 'coin');
          Sc.loot(...silver, out.embers && { to: embers, n: out.embers });
          U.gain(out.silver);
          if (boss) U.title(U.nameOf(boss)[0], out.choice ? T.hallOpen : T.wayOpen);
          if (out.embers) this.bossDown(boss, out);
        };
        if (boss) {
          LF.services.haptic('heavy');
          U.wait(out.embers || 0);
        } else this.takePrize();
        if (out.fell > 1 && out.moved) U.kraka(any(K.board.won_after_moving_someone));
        for (const id of out.joined)
          if (LF.tale.due(S, n + 1, 'before').some(t => t.s.joins === id)) this.newcomers.push(id);
          else this.joined(id);
        if (S.tally.clears === 1) this.once('won', () => U.kraka(K.board.first_fight_won));
        else if (Object.keys(rep.seat).length) this.once('seat', () => U.kraka(K.board.high_seat_first_time));
        if (out.joined.length || out.kit) U.build();
        if (!out.choice) this.opened(G.openDoor(S));
        if (out.choice) {
          this.phase = 'choice';
          this.asks = true;
        }
      } else {
        LF.audio.play('lose');
        U.beaten(
          n,
          boss,
          rep,
          this.once('lost', () => {}),
        );
      }
      U.refresh();
    },
    takePrize() {
      const give = this.prize;
      this.prize = null;
      give();
    },
    bossDown(boss, out) {
      const S = this.S,
        w = LF.tale.due(S, out.n, 'after').length ? null : T.bossAfter[boss],
        line = LF.saga.bossDown(boss, S),
        again = LF.cairn(out.n).again;
      LF.services.track('boss_down', { stage: out.n });
      if (line && !out.choice && !again) LF.saga.write(S, line, 'boss');
      U.toast(
        w && !again && S.heroes[w[0]] ? w[0] : null,
        `${w && !again ? '“' + w[1] + '”<br>' : ''}<b class="pay">${U.ico('ember')}${out.embers} ${U.ico('iron')}${U.num(out.iron)} ${U.ico('feathers')}${out.feathers}</b>`,
        { now: true },
      );
      if (out.kit) {
        const l = T.loot[out.kit];
        U.toast(null, `<b>${l[0]}</b><br>${l[1]}`, { gear: U.gear(this.S, 0, out.kit) });
      }
      if (out.named?.name)
        U.toast(null, `<b>${out.named.name}</b><br>${out.named.line}`, {
          gear: U.gear(this.S, out.named.place, out.named.kind),
        });
    },
    /* away: it happened while nobody was looking, so a note is enough */
    joined(id, away) {
      const h = H[id],
        bench = () => {
          if (!this.S.board[id])
            U.toast(null, `${h.short} is on the bench. Tap <b>Arrange</b> to give ${h.obj} a place.`);
        };
      LF.services.track('hero_join', { id });
      LF.saga.write(this.S, `${h.name} joined the band. ${T.joins[id] || ''}`, 'boss');
      if (away) {
        U.toast(id, `<b>${h.name} joins you</b><br>${T.joins[id] || ''}`);
        bench();
      } else
        U.later(() =>
          U.meets(id, () => {
            if (this.newcomers.includes(id)) this.arrives(id);
            bench();
          }),
        );
    },
    /* the player has met them now: they walk up to their square, and their card goes to the others */
    arrives(id) {
      const f = Sc.figs.get(id);
      this.newcomers = this.newcomers.filter(x => x !== id);
      if (f) {
        f.Z -= 3;
        f.alpha = 0;
        Sc.hold = 1;
      }
      U.build();
      U.pop(id);
    },
    /* Raid or Settle, for the hall that has been won. It is asked until there is an answer, however often the phone goes dark in between */
    ask() {
      const S = this.S,
        hall = G.unanswered(S);
      this.asks = false;
      if (!hall) return false;
      const n = LF.halls.findIndex(h => h.id === hall) * 50 + 50;
      this.phase = 'choice';
      this.beat = n; // where the boat sets off from once they have answered
      this.fresh = S.best === n;
      LF.tale.play(LF.tale.due(S, n, 'after'), () =>
        U.later(() => S.choices[hall] || U.choice(hall, c => this.choose(hall, c))),
      );
      return true;
    },
    paid(p) {
      if (!p) return;
      U.toast(
        null,
        `<b class="pay">${['silver', 'iron', 'marks']
          .filter(k => p[k] >= 1)
          .map(k => U.ico(k) + U.short(p[k]))
          .join(' ')}</b>`,
      );
    },
    choose(hall, what) {
      const S = this.S,
        got = G.choose(S, hall, what),
        line =
          LF.lines.boss_beaten[T.choice[hall][what][2]] ||
          LF.saga.bossDown(LF.halls.find(h => h.id === hall).places.at(-1).boss, S);
      LF.services.track('raid_or_settle', { hall, what });
      LF.saga.write(S, line, 'boss');
      LF.save.store(S);
      LF.audio.play('win');
      const last = LF.halls.findIndex(h => h.id === hall) * 50 + 50;
      LF.tale.play([...LF.tale.due(S, last, what), ...LF.tale.due(S, last, 'end')], () => {
        U.kraka(line, { now: true });
        U.toast(
          null,
          `<b class="pay">${U.ico('ember')}${got.embers} ${U.ico('silver')}${U.short(got.silver)} ${U.ico('iron')}${U.short(got.iron)} ${U.ico('marks')}${U.short(got.marks)}</b>`,
        );
        U.kraka(K.board.new_place_on_the_board);
        U.toast(null, '<b>Two more verses each</b><br>The six who walked the road have two stars.');
        const more = T.after?.[hall]?.[what];
        if (more) U.kraka(more);
        U.build();
        this.sailOn();
      });
    },
    /* ---------- the gate: ninety seconds against this week's giant. The road waits where it was ---------- */
    async toGate() {
      const S = this.S,
        g = G.giantNow(S);
      if (this.going || this.apart || !Object.keys(S.board).length || this.ask()) return;
      LF.audio.play('tap');
      if (!(await this.gather([Sc.realm('utgard'), Sc.sheet(g.id)]))) return;
      this.stepAside();
      this.atGate = g;
      this.walkUp();
      this.ahead();
      U.open(null);
      U.title(LF.home.giant.name, g.name);
    },
    /* the pictures for the gate or for a tale come first. A fight goes on meanwhile, but nobody walks or sails on, and no scene begins (loop).
       False when something has come in between all the same: the phone was dark, or a hall has been won and there is a question to answer */
    async gather(pictures) {
      this.going = true;
      await Promise.all(pictures).catch(() => {}); // whoever has no picture yet gets it later
      this.going = false;
      if (!LF.tale.on && $('#sheet').hidden && !this.apart && !this.ask()) return true;
      U.build();
      return false;
    },
    /* off the road for a while: whatever is going on there stops */
    stepAside() {
      LF.sail.stop();
      U.getUp();
      U.title();
      this.placing = false;
      this.press = null;
      this.talk = [];
      this.tales = null;
      this.newcomers = [];
    },
    walkUp() {
      this.battle = G.giantFight(this.S);
      this.tau = this.acc = Sc.tau = Sc.hold = 0;
      this.phase = 'march';
      this.part = 0.3;
      this.lastEase = LF.sums.ease(0.3);
      Sc.fx = [];
      Sc.before = null;
      Sc.mile = Sc.world + Sc.AHEAD * (1 - this.lastEase);
      Sc.show(this.battle, { name: LF.home.giant.name, realm: 'utgard', foes: {} }, 2);
    },
    /* the report of a fight, for the table of who did what */
    kept(rep, n) {
      return { rep, n, ids: this.battle.units.filter(u => !u.side && H[u.id]).map(u => u.id) };
    },
    gateDone() {
      const S = this.S,
        g = this.atGate,
        rep = this.battle.report(),
        sum = this.kept(rep),
        out = G.giantDone(S, rep);
      out.down = !this.battle.side(0).length;
      this.phase = out.down ? 'lost' : 'won';
      this.part = 0;
      this.tau = this.battle.t;
      LF.audio.play(out.best ? 'win' : 'coin');
      LF.services.haptic('heavy');
      LF.services.track('giant', { id: g.id, score: out.score, seconds: rep.seconds, best: out.best });
      if (out.best) LF.saga.write(S, `${g.name} at the gate, ${LF.short(out.score)}. ${g.best}`, 'boss');
      LF.save.store(S);
      setTimeout(
        () =>
          U.later(() => {
            if (this.atGate === g) U.gateDone(g, out, sum);
          }),
        1100,
      );
      U.refresh();
    },
    /* down from the gate, or up from Kraka's bench, and back to the road */
    leave() {
      if (!this.apart) return;
      LF.audio.play('tap');
      this.placing = false;
      this.pickUp(null);
      Sc.place = null; // they haven't been anywhere, so the place needn't be named again
      this.resume();
      U.build(true);
    },
    /* ---------- told again: Kraka tells of a boss they have beaten, and every time he is bigger. The rules are in engine/telling.js, the cards in ui/retold.js ---------- */
    inTale: P => [
      ...new Set([
        ...Object.keys(P.heroes),
        ...LF.waveFor(P.stage).map(f => f.id),
        ...(LF.cairn(P.stage).place.foes.c === 'changeling' ? Object.keys(P.heroes).map(id => 'copy-' + id) : []),
      ]),
    ],
    async toTale(n) {
      const S = this.S,
        P = G.tale(S, n);
      if (this.going || this.apart || this.ask()) return;
      LF.audio.play('tap');
      if (!(await this.gather([Sc.realm(LF.cairn(n).place.realm), ...this.inTale(P).map(id => Sc.sheet(id))]))) return;
      this.stepAside();
      this.tale = { n, k: G.toldTo(S, n) + 1, S: P };
      this.idleIn = 0;
      LF.services.track('tale', { n, k: this.tale.k });
      U.tab = null;
      this.arrange();
      this.ahead();
      U.sitDown(this.tale);
    },
    /* he stands before them, as big as she makes him this time */
    tells(b) {
      LF.audio.play('boss');
      Sc.hold = 1;
      Sc.shakeT = 0.4;
      Sc.lookAt(Sc.fig(b.uid), 0.06, 1);
      U.title(U.nameOf(b.id)[0], U.nth(this.tale.k), 'foe');
    },
    /* she needn't tell all of it: the rest of the fight is worked out at once */
    cutShort() {
      if (!this.tale || (this.phase !== 'fight' && this.phase !== 'march')) return;
      LF.audio.play('tap');
      this.battle.finish();
      this.phase = 'fight';
      this.finish();
    },
    toldDone() {
      const S = this.S,
        q = this.tale,
        rep = this.battle.report(),
        sum = this.kept(rep, q.n),
        out = G.tellDone(S, q.S, q.k, rep);
      this.phase = rep.win ? 'won' : 'lost';
      this.part = 0;
      this.tau = this.battle.t;
      q.k = out.to + 1;
      LF.audio.play(rep.win ? 'win' : 'lose');
      if (rep.win) LF.services.haptic('heavy');
      LF.services.track('told', { n: q.n, k: out.k, to: out.to, win: rep.win });
      if (out.feathers)
        LF.saga.write(S, LF.fill(T.retold.written, { who: LF.foes[LF.cairn(q.n).place.boss].name }), 'boss');
      LF.save.store(S);
      setTimeout(
        () =>
          U.later(() => {
            if (this.tale === q && !this.placing) U.toldCard(q, out, sum);
          }),
        rep.win && !Sc.calm ? 1500 : 700,
      );
      U.refresh();
    },
    /* ---------- the magpie: she comes while there is time to look up, and never into a fight with a boss they haven't beaten ---------- */
    magpie(dt) {
      const S = this.S,
        M = LF.magpie,
        was = M.fly,
        may =
          (S.best >= E.magpie.from || U.behind) &&
          (this.phase === 'march' || this.phase === 'fight' || this.phase === 'won') &&
          (U.behind || !LF.cairn(S.stage).boss) &&
          !this.apart &&
          !LF.sail.open;
      // on the road she sets out together with them, because the map covers the board soon after
      M.update(dt, may, U.behind || this.phase === 'march', U.behind && !U.ready, !S.tally.purses);
      if (!was && M.fly) this.once('magpie', () => U.kraka(T.magpie.first));
    },
    /* she has been tapped. What is in the purse is theirs at once, and the count at the top goes up when it has come down */
    purse() {
      const S = this.S,
        silver = G.purse(S),
        n = S.tally.purses,
        L = T.magpie.caught;
      U.late = 9;
      LF.services.haptic('light');
      LF.magpie.grab((x, y) => {
        const q = $('#stage').getBoundingClientRect(),
          p = $('.purse svg').getBoundingClientRect();
        Sc.spill(x, y, 14, p.x - q.x + p.width / 2, p.y - q.y + p.height / 2);
        LF.audio.play('purse');
        U.gain(silver);
        if (n <= L.length || n % 7 === 0) U.kraka(LF.fill(L[(n - 1) % L.length], { silver: U.short(silver) }));
      });
    },
    /* they fall back one stop and earn there until the player sends them again */
    fallBack(byThemselves) {
      if (!byThemselves) LF.audio.play('tap');
      this.enter(false, true);
      U.refresh();
    },
    challenge() {
      G.challenge(this.S);
      LF.audio.play('tap');
      this.enter(false, true);
      U.refresh();
    },
    /* the fire burns down, and the road starts again. On the map the fires go out first */
    rekindle() {
      if (this.ask()) return; // first the hall that has just been won
      const S = this.S,
        was = S.runBest,
        got = G.rekindle(S);
      if (!got) return;
      LF.services.track('rekindle', { got });
      LF.saga.write(S, LF.lines.rekindling[S.runs % LF.lines.rekindling.length], 'boss');
      LF.audio.play('feed');
      LF.save.store(S);
      const on = () => U.later(() => U.ashes());
      this.ahead(); // the place they set out from
      this.phase = 'sail';
      U.getUp();
      U.open(null);
      if (!LF.sail.ashes(was, on)) on();
    },
    /* the fire is fed, and they leave the hall */
    setOut() {
      const S = this.S,
        silver = S.silver,
        lv = G.setOut(S);
      LF.save.store(S);
      this.enter(true);
      this.changed();
      U.bondKey = null;
      U.build();
      U.toast(null, LF.fill(T.ashes.trained, { silver: U.short(silver), lv }));
    },
    /* ---------- two people on the board have something to say to each other ---------- */
    banter() {
      const S = this.S,
        day = G.dayOf(Date.now());
      if (this.talk.length || Math.random() > 0.14) return;
      S.pairs = S.pairs?.day === day ? S.pairs : { day, had: [] };
      const on = id => S.board[id.toLowerCase()] && !this.unmet(id.toLowerCase()),
        done = Object.values(S.choices),
        fits = K.together.filter(
          (t, i) =>
            t.heroes.every(on) &&
            !S.pairs.had.includes(i) &&
            !(t.stage && S.best < t.stage) &&
            !(t.until && S.best >= t.until) &&
            !(t.after && !done.includes(t.after)),
        );
      if (!fits.length) return;
      const t = any(fits);
      S.pairs.had.push(K.together.indexOf(t));
      this.talk = t.lines.slice();
      this.talkIn = 0.4;
    },
    sayNext() {
      const [who, words] = this.talk.shift(),
        id = who.toLowerCase(),
        f = Sc.figs.get(id),
        wait = 0.9 + words.length * 0.045;
      if (who === 'Kraka') U.kraka(words);
      else if (f && !f.u?.dead) Sc.say(f, words, H[id].field[0], wait + 0.2, true);
      else {
        this.talk = [];
        return;
      }
      this.talkIn = wait;
    },

    /* ---------- arranging the board ---------- */
    arrange(first) {
      if (this.placing || this.atGate || this.phase === 'choice') return;
      const S = this.S;
      if (!this.tale) {
        LF.sail.stop();
        U.getUp();
        if (S.wall) G.challenge(S);
      }
      this.placing = true;
      this.picked = null;
      LF.audio.play('place');
      this.tau = 0;
      this.acc = 0;
      Sc.tau = 0;
      Sc.hold = 0;
      this.lay();
      this.phase = 'place';
      Sc.fx = [];
      U.look = false;
      U.build(true);
      if (!this.tale && first !== true && G.owned(S).length > 2)
        this.once('auto', () => U.kraka(K.board.arrange_for_me_offered));
    },
    /* the next fight, as they stand now: put on the board */
    lay() {
      const q = this.tale,
        n = this.band.stage;
      this.battle = q ? G.tellFight(q.S, q.k) : G.battle(this.S);
      Sc.show(this.battle, LF.cairn(n).place, n);
      if (q) Sc.swell(q.k);
    },
    replaced() {
      this.lay();
      U.look ? U.build() : U.bench();
      U.refresh();
      this.changed();
    },
    fight() {
      if (!Object.keys(this.band.board).length) return;
      if (!this.S.tally.clears) U.notes.length = 0;
      this.placing = false;
      this.pickUp(null);
      this.lay();
      this.phase = 'march';
      this.part = 0.999;
      this.lastEase = LF.sums.ease(0.999);
      this.tau = 0;
      this.acc = 0;
      U.build(true);
      LF.audio.play('tap');
    },
    hands() {
      const cv = $('#scene'),
        at = e => {
          const b = cv.getBoundingClientRect();
          return Sc.toScene(e.clientX - b.left, e.clientY - b.top);
        };
      cv.addEventListener('pointerdown', e => {
        const [x, y] = at(e);
        if (!this.placing && LF.magpie.under(x, y)) {
          this.purse();
          return;
        }
        const id = Sc.heroAt(x, y),
          cell = Sc.cellAt(x, y);
        if (this.picked && this.placing && cell && cell[0] < 3) {
          const p = this.picked;
          this.pickUp(null);
          this.drop(p, cell);
          return;
        }
        if (!id) {
          this.pickUp(null);
          return;
        }
        if (!this.placing) {
          this.press = {
            id,
            x: e.clientX,
            y: e.clientY,
            t: setTimeout(() => {
              if (this.press) {
                this.press = null;
                this.arrange();
                this.lift(id, e);
              }
            }, 280),
          };
          return;
        }
        this.lift(id, e);
      });
      addEventListener(
        'pointermove',
        e => {
          const p = this.press;
          if (p && Math.hypot(e.clientX - p.x, e.clientY - p.y) > 9) {
            clearTimeout(p.t);
            this.press = null;
            this.arrange();
            this.lift(p.id, e);
          }
          const d = Sc.drag;
          if (!d || e.pointerId !== d.pointer) return;
          e.preventDefault?.();
          [d.x, d.y] = at(e);
          d.moved ||= Math.hypot(e.clientX - d.sx, e.clientY - d.sy) > 7;
          const c = Sc.cellAt(d.x, d.y);
          d.cell = c && c[0] < 3 ? c : null;
        },
        { passive: false },
      );
      const up = e => {
        if (this.press) {
          clearTimeout(this.press.t);
          this.press = null;
        }
        const d = Sc.drag;
        if (!d || e.pointerId !== d.pointer) return;
        Sc.drag = null;
        if (!d.moved) {
          if (d.fromBench) Sc.figs.delete(d.id);
          this.pickUp(d.id);
          return;
        }
        if (d.cell) this.drop(d.id, d.cell);
        else if (e.clientY > $('#dock').getBoundingClientRect().top && !d.fromBench) this.drop(d.id, null);
        else if (d.fromBench) Sc.figs.delete(d.id);
      };
      addEventListener('pointerup', up);
      addEventListener('pointercancel', up);
    },
    /* tap once to choose someone, tap a square to send them there */
    pickUp(id) {
      this.picked = this.picked === id ? null : id;
      Sc.picked = this.placing ? this.picked : null;
      for (const t of document.querySelectorAll('.token')) t.setAttribute('aria-pressed', t.dataset.id === this.picked);
      if (this.picked)
        U.toast(
          this.picked,
          `<b>${H[this.picked].short}</b><br>Tap a square to put ${H[this.picked].obj} there, or drag.`,
          { now: true },
        );
    },
    lift(id, e, fromBench) {
      if (!this.placing) return;
      const b = $('#scene').getBoundingClientRect(),
        [x, y] = Sc.toScene(e.clientX - b.left, e.clientY - b.top);
      Sc.drag = { id, x, y, sx: e.clientX, sy: e.clientY, pointer: e.pointerId, cell: null, fromBench, moved: false };
      try {
        e.target.releasePointerCapture?.(e.pointerId);
      } catch {}
      if (fromBench && !Sc.figs.has(id)) Sc.ghost(id, x, y);
      LF.audio.play('tap');
    },
    drop(id, cell) {
      const S = this.band,
        auto = S.auto,
        first = !Object.keys(S.board).length,
        r = G.place(S, id, cell);
      LF.services.track('hero_moved', { id });
      LF.audio.play('place');
      LF.services.haptic('light');
      if (r === 'full')
        U.toast(null, `<b>The board holds ${G.places(S)}.</b> Drop onto someone to swap.`, { now: true });
      if (r === 'stay' && !cell) U.toast(null, 'Someone has to stand there.', { now: true });
      if (r === 'sea') U.toast(id, `<b>${H[id].short} is at sea</b>`, { now: true });
      if (first && r !== 'stay') {
        this.once('placed', () => U.kraka(K.board.first_piece_placed, { now: true }));
        $('#go')?.classList.add('ready');
      } else if (auto && !this.tale && r !== 'full' && r !== 'stay')
        this.once('hand', () => U.kraka(K.board.arrange_for_me_taken_over, { now: true }));
      this.replaced();
    },

    /* ---------- feathers ---------- */
    burn(n) {
      const S = this.S,
        got = [];
      for (let i = 0; i < n; i++) {
        const r = G.draw(S);
        if (!r) break;
        got.push(r);
        LF.services.track('draw', { id: r.id });
      }
      if (!got.length) return;
      LF.save.store(S);
      LF.audio.play('tap');
      U.burning(got, () => this.welcome(got.filter(r => r.fresh).map(r => r.id)));
    },
    /* whoever is new comes in at the door, one after the other */
    welcome(news, done) {
      const S = this.S,
        id = news.shift();
      if (!id) {
        this.changed();
        U.build();
        done?.();
        return;
      }
      LF.saga.write(S, `${H[id].name} came to the door.`, 'boss');
      this.ahead();
      U.arrival(id, () => {
        if (!S.board[id])
          U.toast(id, `<b>${H[id].short} is on the bench</b><br>Tap Arrange to give ${H[id].obj} a place.`);
        this.welcome(news, done);
      });
    },

    /* ---------- away and back ---------- */
    seen() {
      if (document.hidden) {
        this.hidden = Date.now();
        LF.save.store(this.S);
        LF.audio.sleep(true);
      } else {
        LF.audio.sleep(false);
        const ms = this.hidden ? Date.now() - this.hidden : 0;
        this.hidden = 0;
        this.last = performance.now();
        this.comeBack(ms);
      }
    },
    /* says whether there was something to tell */
    comeBack(ms) {
      const S = this.S;
      if (!S.tally.clears) return false;
      if (ms >= 60e3) LF.tale.end();
      const gift = G.newDay(S),
        st = G.away(S, ms),
        late = st && !st.choice ? LF.tale.catchUp(S) : null,
        home = this.homeAgain(gift, !!st);
      if (!st) {
        if (gift)
          U.kraka(
            `${[T.gift(gift), ...home.lines].join('<br>')}<br><b class="pay">${['feathers', 'iron', 'marks']
              .map(k => [k, (gift[k] || 0) + home[k]])
              .filter(q => q[1] >= 1)
              .map(([k, n]) => U.ico(k) + U.num(n))
              .join(' ')}</b>`,
          );
        return false;
      }
      st.pay = G.owe(S, st.pay);
      const lines = LF.saga.ofReturn(S, st, home.lines),
        door = st.choice ? null : G.openDoor(S, true),
        was = this.untaken; // the last telling may still lie open. This one takes its place, with all that was in it
      const news = (this.untaken = {
        joined: [...(was?.joined || []), ...st.joined],
        kit: [...(was?.kit || []), ...st.kit],
        doors: [...(was?.doors || []), door].filter(Boolean),
      });
      LF.services.track('return_shown', { hours: +st.hours.toFixed(2), lines: lines.length });
      LF.saga.write(S, lines.join(' '), 'home');
      this.placing = false;
      const read = performance.now();
      U.homecoming(st, lines, gift, home, () => {
        LF.services.track('return_read', { seconds: Math.round((performance.now() - read) / 1000) });
        this.untaken = null;
        G.takeSpoils(S);
        this.changed();
        U.build();
        for (const id of news.joined) this.joined(id, true);
        for (const k of news.kit) U.toast(null, `<b>${T.loot[k][0]}</b><br>${T.loot[k][1]}`);
        for (const k of news.doors) this.opened(k);
        if (this.ask()) return;
        if (late && !LF.tale.due(S, S.stage, 'before').length) LF.tale.play([late], () => this.resume());
        else this.resume();
      });
      this.enter(true);
      return true;
    },
    /* what came in at home meanwhile. Boats that lie at the jetty are unloaded on a return, and whatever the cub dragged home counts once a day */
    homeAgain(gift, back) {
      const S = this.S,
        L = LF.saga,
        boats = back
          ? G.boatsIn(S)
              .map(i => G.unload(S, i))
              .sort((a, b) => b.feathers - a.feathers)
          : [],
        found = gift && G.cubGift(S),
        sum = k => boats.reduce((n, q) => n + q[k], 0) + (found?.[k] || 0) + ((k === 'marks' && gift?.ring) || 0),
        told = boats.map(q => L.boatIn(S, q));
      return {
        lines: [told[0], found && L.cubGift(S, found), ...told.slice(1)].filter(Boolean),
        iron: sum('iron'),
        marks: sum('marks'),
        feathers: sum('feathers'),
      };
    },
    /* a thing comes out of the river. The first one opens the shelf, and Kraka says so once they are off the map */
    fish(hall, id) {
      const S = this.S,
        q = G.fish(S, hall, id);
      if (!q) return null;
      LF.audio.play('found');
      LF.services.haptic('light');
      LF.services.track('found', { id, of: Object.keys(S.found).length });
      if (q.feathers) LF.saga.write(S, q.all ? LF.home.shelf.full : LF.home.shelf.halls[hall].six, 'find');
      this.changed();
      return q;
    },
    offMap() {
      if (this.S.doors.shelf === 1) this.once('shelf', () => this.opened('shelf'));
    },
    /* something opens at home. The giant has a scene of its own on the road, for everything else Kraka has a line */
    opened(k) {
      if (!k) return;
      const S = this.S,
        W = LF.home,
        told = {
          harbour: W.harbour.opensLine,
          book: W.book.opens,
          cub: W.cub.naming.asks,
          forge: W.forge.opensLine[S.choices.silverdeep],
          shelf: W.shelf.opens,
        }[k];
      LF.services.track('door', { k });
      U.build();
      if (k === 'giant') {
        this.gate = true;
        return;
      }
      U.kraka(`<b>${W[k].name}</b><br>${told}`);
      LF.saga.write(S, told, 'boss');
    },
    adopt(s) {
      this.S = G.upgrade(s);
      LF.saga.names(this.S);
      this.applySettings();
      Sc.figs.clear();
      U.bondKey = U.tabKey = null;
      U.bondState = null;
      this.placing = false;
      this.resume();
      U.open(null);
      this.paid(G.takeSpoils(this.S));
      this.ask();
      if (this.S.ashes) U.later(() => U.ashes());
      LF.save.store(this.S);
    },
    wipe() {
      LF.save.clear();
      LF.services.forget();
      this.S = G.fresh();
      LF.saga.names(this.S);
      this.applySettings();
      Sc.figs.clear();
      U.bondKey = U.tabKey = null;
      U.bondState = null;
      this.placing = false;
      this.atGate = this.tale = null;
      this.begin();
      U.open(null);
    },
    changed() {
      U.refresh();
      this.saveIn = Math.max(this.saveIn, 7);
    },
  };
  /* a hero carried from the bench has no place in the fight yet: give the scene a figure to draw */
  Sc.ghost = (id, x, y) => {
    const f = new Sc.Figure(id, 0);
    f.x = x;
    f.y = y;
    [f.X, f.Z] = LF.road.groundAt(x, y);
    f.u = { id, side: 0, c: 0, r: 0, w: 1, h: 1, homeC: 0, homeR: 0, hp: 1, max: 1, star: 1 };
    Sc.sheet(id);
    Sc.figs.set(id, f);
  };
  LF.app = A;
  A.start();
})();
