/* ashes.js: starting over. The fire has burned down, and the hall at Vaka is dark but for the coals. One tap feeds it everything that was in the ashes, level by level, and a second one sends the band out again.
   Until then nobody fights: they wait in the hall, also when the game is closed for a moment (S.ashes). Kraka's advice when to do it is here too. She doesn't guess: she plays both ways through (G.ahead). */
(() => {
  const LF = globalThis.LF,
    G = LF.game,
    E = LF.economy,
    U = LF.ui,
    T = LF.text,
    { ico, num, stop } = U,
    cap = s => s[0].toUpperCase() + s.slice(1),
    clamp = (v, a, b) => (v < a ? a : v > b ? b : v);

  /* the hall behind the numbers. Q.burn: how far the fire has come back, 0 to 1. Q.flare: how high it leaps with a level. Q.fly: embers on their way into it */
  const hearth = (cv, Q) => {
    const x = cv.getContext('2d'),
      q = Math.min(2, devicePixelRatio || 1),
      seen = { burn: Q.burn, at: 0 };
    const draw = now => {
      if (!cv.isConnected) return;
      const calm = LF.scene.calm,
        dt = clamp((now - seen.at) / 1000, 0, 0.05),
        w = cv.clientWidth,
        h = cv.clientHeight;
      seen.at = now;
      seen.burn = calm ? Q.burn : seen.burn + (Q.burn - seen.burn) * (1 - Math.exp(-dt * 6));
      Q.flare = calm ? 0 : Math.max(0, Q.flare - dt * 1.8);
      if (cv.width !== Math.round(w * q) || cv.height !== Math.round(h * q)) {
        cv.width = Math.round(w * q);
        cv.height = Math.round(h * q);
      }
      x.setTransform(q, 0, 0, q, 0, 0);
      const b = seen.burn,
        at = U.vaka(x, w, h, calm ? 0 : now / 1000, {
          pow: -0.62 + 1.42 * b + 0.45 * Q.flare,
          rows: 2 + Math.round(4 * b),
          dark: 0.66 * (1 - b) * (1 - 0.4 * Q.flare),
          sparks: Math.round(5 + 23 * b),
        });
      if (at) {
        Q.at = at;
        x.fillStyle = '#ffce7a';
        Q.fly = Q.fly.filter(e => (e.t += dt / e.time) < 1);
        for (const e of Q.fly) {
          const u = e.t * e.t * (3 - 2 * e.t),
            X = e.x + (at.x + e.to - e.x) * u + Math.sin(e.t * 3.14) * e.side,
            Y = e.y + (at.y - e.y) * u;
          x.globalAlpha = Math.min(1, 5 * (1 - e.t));
          x.beginPath();
          x.arc(X, Y, e.r * (1 - 0.4 * u), 0, 7);
          x.fill();
        }
        x.globalAlpha = 1;
      }
      requestAnimationFrame(draw);
    };
    requestAnimationFrame(draw);
  };

  /* so many seconds in words. Beyond an hour and a half in quarters of an hour, rounded up */
  const span = s => {
    const m = Math.ceil(s / 60),
      q = Math.ceil(m / 15);
    if (m < 90) return m === 1 ? 'a minute' : `${m} minutes`;
    return `${Math.floor(q / 4)}${['', '¼', '½', '¾'][q % 4]} hours`;
  };

  Object.assign(U, {
    minutes: span,
    counted: null, // Kraka's count of both ways, as far as it has come
    /* 1.4 times, twice, 12 times */
    times(v) {
      const n = v < 9.95 ? v.toFixed(1).replace('.0', '') : num(Math.round(v));
      return n === '2' ? 'twice' : `${n} times`;
    },
    /* what the next minutes bring if they start over, against going on as they are (G.ahead). That is a few hundred fights, so asking starts the count, and it goes on by itself (countOn).
       null as long as it isn't known. When something about them has changed it is counted anew, and until then the last count stands */
    ahead(S) {
      if (!G.mayBurn(S)) return null;
      const was = this.counted,
        key = [S.wall, S.fire, S.embers, ...Object.values(S.heroes).map(h => h.lv)].join();
      if (was?.key !== key)
        this.counted = { key, wall: S.wall, sum: was?.wall === S.wall ? was.sum : null, fights: G.ahead(S) };
      return this.counted.sum;
    },
    /* every frame: a few thousandths of a second of counting, as long as there is something to count. While the card is up nothing much moves, so then there is more time for it */
    countOn() {
      const q = this.counted,
        most = this.down ? 9 : 4;
      for (const t = performance.now(); q?.fights && performance.now() - t < most;) {
        const { done, value } = q.fights.next();
        if (!done) continue;
        q.fights = null;
        q.sum = value;
      }
    },
    /* starting over is the best thing they can do now */
    burnNow(S) {
      return !!this.ahead(S)?.worth;
    },
    LATER: 1.06, // the real way back takes some 5% longer than the count
    /* the count in words: back in four minutes, eleven stops further in fifteen.
       last: they are stuck at the end of a hall. Then there are no stops further, and what counts is how long whoever stands there still stands.
       shows: they are better off before the time is over that she looks ahead */
    aheadWords(sum) {
      const { boss, place } = LF.cairn(sum.wall),
        who = boss ? this.nameOf(place.boss)[0] : '',
        last = sum.wall % 50 === 0,
        ahead = span(E.rekindle.ahead),
        time = s => (s ? span(s * U.LATER) : LF.fill(T.ashes.more, { time: ahead }));
      return {
        last,
        shows: sum.back > 0 && (last ? !sum.like || sum.like > sum.back : sum.further > 0),
        who,
        fall: / and /.test(who) ? 'fall' : 'falls',
        back: time(sum.back),
        like: time(sum.like),
        ahead,
        further: Math.abs(sum.further) === 1 ? T.ashes.stop : LF.fill(T.ashes.stops, { n: Math.abs(sum.further) }),
      };
    },
    /* and as Kraka says it. The first time it's news */
    ashesLine(S) {
      const w = this.aheadWords(this.ahead(S)),
        line = LF.fill(!w.shows ? T.ashes.far : w.last ? T.ashes.last : T.ashes.now, w);
      return S.runs ? line : LF.fill(T.ashes.first, { line });
    },
    toFire() {
      this.room = 'fire';
      this.open('hall');
    },
    ashes() {
      const S = LF.app.S;
      if (!S.ashes) return;
      const before = S.ashes, // the fire that burned down
        will = G.fed(S),
        lines = LF.lines.rekindling,
        Q = { burn: 0, flare: 0, fly: [], at: null },
        d = this.sheet(
          `<div class="ashes"><div class="hall"><canvas></canvas></div>
          <div class="said"><img src="${this.face('kraka')}" alt=""><p>${lines[S.runs % lines.length]}</p></div>
          <div class="panel"><small></small><h2></h2><p></p><div class="more" hidden></div><button class="btn big"></button></div></div>`,
          { full: true, hold: true, solid: true },
        ),
        [top, big, sub, more, go] = ['small', 'h2', '.panel p', '.more', '.btn'].map(k => d.querySelector(k)),
        level = () => {
          top.textContent = T.ashes.hall;
          big.textContent = LF.fill(T.ashes.fed, { fire: S.fire });
        };
      hearth(d.querySelector('canvas'), Q);

      /* everything is in the fire. What it does for them, and the door */
      const done = fresh => {
        const power = G.firePower(S) / G.firePower({ fire: before });
        Q.burn = 1;
        level();
        sub.textContent = power > 1.04 ? cap(LF.fill(T.ashes.strong, { times: this.times(power) })) : '';
        more.innerHTML = this.fireGains({ ...S, fire: before }, S);
        more.hidden = false;
        go.className = 'btn big go';
        go.textContent = LF.fill(T.ashes.out, { place: stop(S.stage) });
        go.disabled = false;
        go.onclick = () => {
          LF.audio.play('tap');
          this.close(() => LF.app.setOut());
        };
        if (!fresh) return;
        Q.flare = 1;
        LF.audio.play('win');
        LF.services.haptic('heavy');
      };
      if (!will.up) {
        done(false);
        return;
      }
      top.textContent = T.ashes.down;
      big.innerHTML = ico('ember') + num(S.embers);
      sub.textContent = T.ashes.left;
      go.classList.add('fire');
      go.textContent = 'Feed the fire';

      const pause = LF.scene.calm ? 0 : clamp(2200 / will.up, 90, 260),
        many = Math.ceil(will.up / 24), // levels at a time
        next = () => {
          if (!d.isConnected) return;
          if (!G.feed(S)) {
            LF.save.store(S);
            done(true);
            return;
          }
          for (let i = 1; i < many; i++) G.feed(S);
          // a handful flies out of the number and into the flames
          if (!LF.scene.calm) {
            const a = big.getBoundingClientRect(),
              b = d.getBoundingClientRect();
            for (let i = 0; i < 5; i++)
              Q.fly.push({
                x: a.left - b.left + a.width * Math.random(),
                y: a.top - b.top + a.height * 0.5,
                to: (Math.random() - 0.5) * 60,
                side: (Math.random() - 0.5) * 90,
                r: 1.6 + Math.random() * 1.8,
                time: 0.42 + Math.random() * 0.25,
                t: 0,
              });
          }
          Q.burn = 1 - (will.fire - S.fire) / will.up;
          Q.flare = Math.min(1, Q.flare + 0.5);
          LF.audio.play('feed');
          LF.services.haptic('light');
          level();
          sub.innerHTML = ico('ember') + num(S.embers);
          if (pause) setTimeout(next, pause);
          else next();
        };
      go.onclick = () => {
        go.disabled = true;
        next();
      };
    },
  });
})();
