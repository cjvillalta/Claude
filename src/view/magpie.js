/* magpie.js: a magpie flies over the board with somebody's purse. Now and then on the road, and more often while the band earns behind a foe who is too strong. Whoever taps her gets what is in it.
   She is drawn over the fight and has nothing to do with it. What the purse is worth is in engine/home.js (G.purse), when she comes in economy.js */
(() => {
  const LF = globalThis.LF,
    E = LF.economy.magpie,
    { clamp, ease } = LF.sums,
    { W, V } = LF.road,
    SIN = Math.sin,
    ID = 'magpie',
    K = 0.34, // scene units for one film pixel
    CROSS = 7.2, // seconds from one side of the screen to the other
    WIDE = 70, // so far outside she starts and ends
    REACH = 52, // how near a finger has to come
    NOTES = 170, // css pixels at the top where Kraka's words may hang
    FALL = 0.42,
    any = ([a, b]) => a + Math.random() * (b - a);

  LF.magpie = {
    in: 0, // seconds until she comes. It only runs while she could
    fly: null, // { t, way: 1 to the right, -1 to the left, y, laps }
    drop: null, // { x, y, y1, t, pay }: the purse on its way down
    off: null, // and she, on her way out
    was: '',

    /* may: she could be there now. start: and she could come now. wall: they are earning behind somebody. first: nobody has caught her yet */
    update(dt, may, start, wall, first) {
      if (this.off && (this.off.t += dt) > 1.1) this.off = null;
      const d = this.drop;
      if (d && (d.t += dt) > FALL && !d.open) {
        d.open = true;
        this.drop = null;
        d.done(d.x, d.y1);
      }
      const now = wall ? 'wall' : 'road';
      if (now !== this.was) {
        // the first time she comes soon, because now there is time to look up
        this.in = wall ? (first ? E.soon : Math.min(this.in || 99, any(E.wall))) : any(E.road);
        this.was = now;
      }
      const f = this.fly;
      if (f) {
        f.t += dt;
        if (!may) f.t += dt * 3; // something else begins: she is gone sooner
        if (f.t < CROSS) return;
        this.fly = null;
        if (first && may && f.laps < 3) {
          this.come(f.laps + 1, -f.way);
          return;
        }
        this.in = any(wall ? E.wall : E.road);
        return;
      }
      if (!may || !LF.scene.picture(ID)) {
        if (may && this.in < 6) LF.scene.sheet(ID);
        if (may) this.in = Math.max(0.5, this.in - dt);
        return;
      }
      this.in = Math.max(0, this.in - dt);
      if (start && !this.in) this.come(1, Math.random() < 0.5 ? 1 : -1);
    },
    come(laps, way) {
      this.fly = { t: 0, way, laps, up: Math.random() * 6 };
      LF.audio.play(ID, -way, 0.6);
    },
    /* where she is */
    get at() {
      const f = this.fly,
        k = f.t / CROSS,
        x = -WIDE + (W + 2 * WIDE) * k,
        wave = LF.scene.calm ? 0 : 15 * SIN(f.t * 2.1 + f.up),
        Sc = LF.scene;
      // over the far edge of the board, but below the notes at the top and above an open drawer
      return [
        f.way > 0 ? x : W - x,
        Math.min(Math.max(V.hz + 4, Sc.toScene(0, NOTES)[1] + 60), Sc.H - Sc.dock - 52) + wave,
      ];
    },
    under(x, y) {
      if (!this.fly) return false;
      const [X, Y] = this.at;
      return X > 0 && X < W && Math.hypot(x - X, (y - Y) * 0.9) < REACH;
    },
    /* she has been tapped: she lets go. done: what happens where the purse comes down */
    grab(done) {
      const f = this.fly,
        [x, y] = this.at;
      this.fly = null;
      this.off = { x, y, way: f.way, t: 0 };
      this.drop = {
        x,
        y: y + 16,
        y1: Math.min(Math.max(y + 60, V.top + 34), LF.scene.H - LF.scene.dock - 34),
        t: 0,
        done,
      };
      this.in = any(this.was === 'wall' ? E.wall : E.road);
      LF.audio.play(ID, (x / W) * 2 - 1);
    },
    gone() {
      this.fly = this.drop = this.off = null;
    },

    draw(c) {
      const im = LF.scene.picture(ID),
        now = LF.scene.now;
      if (!im) return;
      if (this.fly) {
        const [x, y] = this.at,
          beat = (now * 3.1) % 1;
        this.shadow(c, x, 1);
        this.purse(c, x - this.fly.way * 2, y + 20, SIN(now * 5) * 0.22, now);
        this.bird(c, im, beat < 0.5 ? 'leap' : 'hit', x, y - (beat < 0.5 ? 0 : 5), this.fly.way, 1);
      }
      if (this.off) {
        const q = this.off,
          k = q.t / 1.1;
        this.bird(
          c,
          im,
          q.t < 0.3 ? 'hurt' : (now * 5) % 1 < 0.5 ? 'leap' : 'hit',
          q.x + q.way * 170 * k * k,
          q.y - 260 * ease(clamp(k * 1.1 - 0.15, 0, 1)),
          q.way,
          clamp((1 - k) * 4, 0, 1),
        );
      }
      const d = this.drop;
      if (d) {
        const k = clamp(d.t / FALL, 0, 1);
        this.shadow(c, d.x, 0.5, d.y1);
        this.purse(c, d.x, d.y + (d.y1 - d.y) * k * k, d.t * 5, 0);
      }
    },
    bird(c, im, name, x, y, way, a) {
      const [X, Y, w, h, ox, oy] = LF.film[ID].down[name];
      c.save();
      c.globalAlpha *= a;
      c.translate(x, y);
      c.scale(way > 0 ? -K : K, K); // on the sheet she looks to the left
      c.drawImage(im, X, Y, w, h, ox, oy + 80, w, h); // 80: from her feet to her middle
      c.restore();
    },
    shadow(c, x, a, y = V.top + 46) {
      c.save();
      c.fillStyle = `rgba(24,10,34,${0.24 * a})`;
      c.beginPath();
      c.ellipse(x, y, 26 * (0.5 + 0.5 * a), 7 * (0.5 + 0.5 * a), 0, 0, 7);
      c.fill();
      c.restore();
    },
    /* a leather purse on a string, so full that it won't close. now: for the glint, 0 for none */
    purse(c, x, y, turn, now) {
      c.save();
      c.translate(x, y);
      c.rotate(turn);
      c.lineJoin = 'round';
      c.strokeStyle = '#24122c';
      c.lineWidth = 1.6;
      c.beginPath();
      c.moveTo(0, -11);
      c.lineTo(0, 2);
      c.stroke();
      for (const [X, Y, col] of [
        [-4, 2, '#cfdde6'],
        [4, 1.4, '#eef6fa'],
        [0, -0.6, '#f7e6a8'],
      ]) {
        c.fillStyle = col;
        c.beginPath();
        c.ellipse(X, Y, 4, 3.4, 0, 0, 7);
        c.fill();
        c.stroke();
      }
      c.beginPath();
      c.moveTo(-6, 4);
      c.bezierCurveTo(-15, 12, -13, 25, 0, 25);
      c.bezierCurveTo(13, 25, 15, 12, 6, 4);
      c.closePath();
      const g = c.createLinearGradient(-11, 0, 11, 0);
      g.addColorStop(0, '#7a4526');
      g.addColorStop(0.4, '#c98a4c');
      g.addColorStop(1, '#6a3a20');
      c.fillStyle = g;
      c.fill();
      c.stroke();
      c.strokeStyle = '#f2c978';
      c.lineWidth = 2;
      c.beginPath();
      c.moveTo(-6.4, 5.4);
      c.quadraticCurveTo(0, 8.4, 6.4, 5.4);
      c.stroke();
      const s = now ? Math.max(0, 1 - Math.abs(((now * 0.9) % 1) - 0.5) * 6) : 0;
      if (s) {
        c.rotate(-turn);
        c.translate(7, 0);
        c.scale(s, s);
        c.fillStyle = '#fffbe6';
        c.beginPath();
        for (let i = 0; i < 8; i++) {
          const r = i % 2 ? 2.4 : 11,
            a = (i * Math.PI) / 4;
          c[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, SIN(a) * r);
        }
        c.fill();
      }
      c.restore();
    },
  };
})();
