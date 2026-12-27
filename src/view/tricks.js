/* tricks.js (view): how the bosses' tricks look. What they do is in engine/tricks.js; this only draws it.
   Everything here gets the scene (scene.js) as `s` and its canvas as `c`. */
(() => {
  const LF = globalThis.LF,
    R = LF.road,
    V = R.V,
    { xAt, yAt, kAt } = R,
    { clamp, lerp, ease } = LF.sums,
    S = Math.sin,
    W = R.W,
    FEET = 0.38;
  const GOLD = '#ffd66e',
    INK = '#24122c';
  /* the squares light up in red when something is about to hurt, and in its own colour when it is something else: [square, stripes] */
  const HUE = {
    tide: ['18,92,140', '178,232,255'],
    gild: ['196,128,20', '255,240,170'],
    seat: ['70,120,170', '226,244,255'],
    lead: ['150,120,30', '255,244,180'],
    question: ['88,60,150', '226,212,255'],
    mead: ['150,86,14', '255,220,140'],
    door: ['150,100,24', '255,232,170'],
  };
  const RED = ['150,28,22', '255,214,190'];

  const jag = (c, x0, y0, x1, y1, seed, wide) => {
    c.beginPath();
    c.moveTo(x0, y0);
    for (let i = 1; i < 6; i++) {
      const k = i / 6,
        a = (R.rnd(seed, i) - 0.5) * wide;
      c.lineTo(lerp(x0, x1, k) + a, lerp(y0, y1, k) + (R.rnd(seed, i + 9) - 0.5) * wide);
    }
    c.lineTo(x1, y1);
    c.stroke();
  };
  const burst = (s, x, y, n, o) => {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * 6.283,
        v = 40 + Math.random() * 90;
      s.add('chip', x + (Math.random() - 0.5) * 20, y - 4, 0.5 + Math.random() * 0.4, {
        vx: Math.cos(a) * v,
        vy: -50 - Math.random() * 110,
        r: 2 + Math.random() * 3.4,
        a,
        ...o,
      });
    }
  };

  const Tricks = {
    hue: kind => HUE[kind] || RED,
    /* the squares to light up: fixed ones, or wherever the heroes in question are standing now */
    lit: (s, w) =>
      w.who
        ? w.who
            .map(i => s.battle.units[i])
            .filter(u => !u.dead)
            .map(u => [u.c, u.r])
        : w.cells,

    /* a new fight: nothing is wet, golden or open yet */
    reset(s) {
      s.wet = 0;
      s.gilt = new Map();
      s.seat = 0;
      s.ajar = 0;
      s.props = [];
    },

    /* the moment a trick lands. e.kind says which. Returns true when it has been drawn here */
    land(s, e, snd) {
      const f = s.fig(e.u),
        v = e.v === undefined ? null : s.fig(e.v),
        x = f ? f.x : W / 2;
      switch (e.kind) {
        case 'carry':
          snd('leap', x);
          s.shakeT = 0.25;
          for (const [c, r] of e.cells) for (let i = 0; i < 7; i++) s.puff(c, r);
          return true;
        case 'scream':
          snd('scream', x);
          s.shakeT = 0.5;
          if (f) {
            const [hx, hy] = s.chest(f, 74);
            for (let i = 0; i < 4; i++) s.add('howl', hx, hy, 0.55, { t: -i * 0.09, r: 150 });
          }
          return true;
        case 'seat':
        case 'door':
        case 'gild':
        case 'tide':
          return true; // drawn when they say that it worked
        case 'stone': {
          const r = e.cells[0][1];
          s.props.push({ kind: 'stone', r, Z: 1.35, t: 0, life: 1.9 });
          return true;
        }
        case 'lead':
          snd('lead', x);
          for (const [c, r] of e.cells)
            s.add('glint', R.xAt(r - 2, c + FEET), yAt(c + FEET) - 30, 0.7, { r: 34, col: '255,236,150' });
          return true;
        case 'sit':
          snd('sit', v ? v.x : x);
          return true;
        case 'brightest':
          return true;
        case 'question':
          snd('ask', x);
          return true;
        case 'mead':
          return true;
        case 'lunge':
          snd('splash', v ? v.x : x);
          s.shakeT = 0.5;
          for (const [c, r] of e.cells) burst(s, R.xAt(r - 2, c + FEET), yAt(c + FEET), 6, { col: GOLD });
          return true;
      }
      return false;
    },

    /* what else happens in the course of a trick */
    event(s, e, snd) {
      const f = e.u === undefined ? null : s.fig(e.u),
        v = e.v === undefined ? null : s.fig(e.v);
      switch (e.k) {
        case 'jump':
          if (f && v) {
            s.add('zig', 0, 0, 0.34, { a: f, b: v, n: Math.floor(Math.random() * 1e4) });
            s.add('ring', v.x, v.y, 0.5, { col: '#d9f1ff', r: 34 });
            snd('hurt', v.x);
          }
          return true;
        case 'sits': {
          const x = xAt(0, 3.5),
            y = yAt(3.4);
          s.add('ring', x, y, 0.9, { col: '#dff2ff', r: 70, t: -0.3 });
          s.shakeT = 0.35;
          snd('heavy', x);
          return true;
        }
        case 'taken':
          if (v) {
            s.say(v, 'Taken.', '#8c5a1c', 1.3);
            s.add('ring', v.x, v.y, 0.8, { col: GOLD, r: 48 });
            snd('block', v.x);
          }
          return true;
        case 'guest': {
          const x = xAt(e.r - 2, e.c + FEET),
            y = yAt(e.c + FEET);
          if (f) {
            f.alpha = 0.05;
            f.down = 0;
          }
          s.add('glint', x, y - 34, 0.8, { r: 60, col: '255,214,130' });
          s.add('ring', x, y, 0.7, { col: '#ffe2a0', r: 40 });
          snd('door', x);
          return true;
        }
        case 'tide': {
          const y = yAt(e.rows);
          snd('wave');
          s.shakeT = 0.4;
          for (let i = 0; i < 26; i++)
            s.add('chip', Math.random() * W, y + 4, 0.5 + Math.random() * 0.5, {
              vx: (Math.random() - 0.5) * 50,
              vy: -60 - Math.random() * 110,
              r: 1.6 + Math.random() * 3,
              a: 0,
              col: i % 3 ? '#e8fbff' : '#ffb9ac',
            });
          return true;
        }
        case 'gilt': {
          s.gilt.set(e.c + ',' + e.r, s.now);
          const x = xAt(e.r - 2, e.c + 0.5),
            y = yAt(e.c + 0.4);
          burst(s, x, y, 16, { col: GOLD });
          s.add('ring', x, y, 0.7, { col: '#fff0b0', r: 48 });
          snd('gild', x);
          return true;
        }
        case 'sleep':
          if (v) s.add('ring', v.x, v.y, 0.8, { col: '#b8a8e8', r: 40 });
          return true;
        case 'wakes':
          if (v) {
            s.add('ring', v.x, v.y, 0.5, { col: '#fff0cf', r: 30 });
          }
          return true;
        case 'guard':
          if (v) {
            s.add('ring', v.x, v.y, 0.8, { col: GOLD, r: 46 });
            snd('block', v.x);
          }
          return true;
        case 'bite':
          if (v) {
            s.add('jaws', v.x, v.y, 0.42, { r: 34 * v.s });
            s.shakeT = 0.4;
            snd('bite', v.x);
          }
          return true;
        case 'asked':
          return true;
        case 'drunk':
          if (v) {
            s.add('ring', v.x, v.y, 0.6, { col: '#f2b04a', r: 36 });
            burst(s, v.x, v.y - 44, 8, { col: '#f2b04a' });
            snd('pour', v.x);
          }
          return true;
      }
      return false;
    },

    /* time passes: the water rises to where it should be, the door swings, the stone falls */
    update(s, dt) {
      const b = s.battle;
      if (!b) return;
      const on = s.mode === 'fight' || s.mode === 'won' || s.mode === 'lost',
        to = on ? b.water || 0 : 0;
      s.wet += (to - s.wet) * Math.min(1, dt * (to ? 2.6 : 5));
      if (!to && s.wet < 0.02) s.wet = 0;
      const boss = b.units.find(u => u.trick?.kind === 'seat' && !u.dead);
      s.seat +=
        ((on && boss && boss.c === 3 && boss.r === 2 && boss.act?.k !== 'stride' ? 1 : 0) - s.seat) *
        Math.min(1, dt * 6);
      if (b.door) {
        const w = s.warn?.kind === 'door' ? clamp((s.tau - s.warn.from) / 10, 0, 1) : 0,
          want = b.door.shut ? 0 : on ? 0.5 + 0.5 * w : 0.5;
        s.ajar += (want - s.ajar) * Math.min(1, dt * 5);
      }
      for (const q of s.props) {
        const was = q.t;
        q.t += dt * Math.max(1, s.speed || 1);
        if (q.kind === 'stone' && was < 0.22 && q.t >= 0.22) {
          const x = xAt(q.r - 2, q.Z);
          s.sound?.('heavy', x);
          s.shakeT = 0.6;
          s.add('crack', x, yAt(q.Z), 0.8, { r: 60 });
          for (let c = 0; c < 7; c++) for (let i = 0; i < 3; i++) s.puff(c, q.r);
        }
      }
      s.props = s.props.filter(q => q.t < q.life);
    },

    /* ---------- on the ground ---------- */
    ground(s, c, on) {
      if (s.seat > 0.02) {
        const y0 = yAt(4),
          y1 = yAt(3),
          x = W / 2,
          y = (y0 + y1) / 2,
          k = s.seat * on,
          g = c.createRadialGradient(0, 0, 4, 0, 0, 62);
        c.save();
        c.translate(x, y);
        c.scale(1, 0.5);
        g.addColorStop(0, `rgba(206,238,255,${0.95 * k})`);
        g.addColorStop(0.5, `rgba(120,184,232,${0.5 * k})`);
        g.addColorStop(1, 'rgba(90,150,220,0)');
        c.fillStyle = g;
        c.beginPath();
        c.arc(0, 0, 62, 0, 7);
        c.fill();
        c.strokeStyle = `rgba(240,250,255,${0.8 * k})`;
        c.lineWidth = 2;
        for (let i = 0; i < 12; i++) {
          const a = (i / 12) * 6.283 + s.now * 0.25,
            q = 40 + 8 * S(s.now * 4 + i * 2);
          c.beginPath();
          c.moveTo(Math.cos(a) * 30, S(a) * 30);
          c.lineTo(Math.cos(a) * q, S(a) * q);
          c.stroke();
        }
        c.restore();
      }
      const D = s.battle?.door;
      if (D) this.doorLight(s, c, D, on);
      if (s.wet > 0.01) this.water(s, c);
    },
    /* the tide, from the bottom of the screen up to row s.wet. The board shows through */
    water(s, c) {
      const t = s.now,
        y0 = yAt(s.wet),
        end = V.H + 4,
        edge = x => y0 + S(x * 0.035 + t * 1.7) * 3 + S(x * 0.083 - t * 2.3) * 1.8;
      c.save();
      c.beginPath();
      c.moveTo(-6, end);
      for (let x = -6; x <= W + 6; x += 9) c.lineTo(x, edge(x));
      c.lineTo(W + 6, end);
      c.closePath();
      const g = c.createLinearGradient(0, y0, 0, Math.min(end, y0 + 220));
      g.addColorStop(0, 'rgba(92,176,196,.66)');
      g.addColorStop(0.12, 'rgba(38,112,150,.62)');
      g.addColorStop(1, 'rgba(16,58,98,.7)');
      c.fillStyle = g;
      c.fill();
      c.clip();
      c.lineCap = 'round';
      for (let i = 0; i < 34; i++) {
        const z = R.rnd(i, 3) * Math.max(0.4, s.wet + 1.2) - 1.2,
          y = yAt(z),
          k = kAt(z),
          x = ((R.rnd(i, 5) * 460 + t * (8 + (i % 5) * 3)) % 460) - 35,
          w = (10 + R.rnd(i, 7) * 20) * k,
          a = 0.5 + 0.5 * S(t * 1.6 + i * 1.9);
        if (y < y0 + 5) continue;
        c.strokeStyle = i % 6 ? `rgba(206,244,255,${0.32 * a})` : `rgba(255,176,160,${0.4 * a})`;
        c.lineWidth = 1.7 * k;
        c.beginPath();
        c.moveTo(x - w, y);
        c.quadraticCurveTo(x, y - 3.4 * k, x + w, y);
        c.stroke();
      }
      c.restore();
      c.save();
      c.lineJoin = 'round';
      for (const [col, lw, dy] of [
        ['rgba(255,186,172,.55)', 7, 3],
        ['rgba(244,253,255,.95)', 3.4, 0],
        ['rgba(255,255,255,.4)', 1.4, 9],
      ]) {
        c.strokeStyle = col;
        c.lineWidth = lw;
        c.beginPath();
        for (let x = -6; x <= W + 6; x += 9) c.lineTo(x, edge(x) + dy + (dy > 5 ? S(x * 0.06 + t * 2) * 2 : 0));
        c.stroke();
      }
      c.restore();
    },
    /* the water closes round the feet of whoever stands in it */
    feet(s, c, f) {
      if (!(s.wet > 0.01) || f.alpha < 0.3 || f.lift > 8 || f.Z > s.wet - 0.1) return;
      const k = f.s,
        w = 25 * k * (f.boss ? f.k : 1),
        t = s.now * 2 + f.seed;
      c.fillStyle = 'rgba(40,112,150,.62)';
      c.beginPath();
      c.ellipse(f.x, f.y, w, 7.5 * k, 0, 0, 7);
      c.fill();
      c.strokeStyle = 'rgba(236,252,255,.85)';
      c.lineWidth = 1.5;
      c.beginPath();
      c.ellipse(f.x, f.y - 1, w * (1 + 0.05 * S(t)), 7 * k, 0, Math.PI * 1.02, Math.PI * 1.98);
      c.stroke();
      c.globalAlpha = 0.5;
      c.beginPath();
      c.ellipse(f.x, f.y, w * (1.2 + 0.1 * S(t)), 9.5 * k, 0, 0.1, 3);
      c.stroke();
      c.globalAlpha = 1;
    },

    /* ---------- Kolbein's door ---------- */
    doorLight(s, c, D, on) {
      const k = s.ajar * on;
      if (k < 0.02) return;
      const Z = D.c + 0.92,
        x = xAt(D.r - 2, Z),
        w = V.cell * kAt(Z) * 0.34,
        y = yAt(Z),
        y1 = yAt(D.c - 0.1),
        x1 = xAt(D.r - 2, D.c - 0.1),
        w1 = V.cell * kAt(D.c) * 0.62,
        g = c.createLinearGradient(0, y, 0, y1);
      g.addColorStop(0, `rgba(255,220,130,${0.85 * k})`);
      g.addColorStop(1, `rgba(255,190,90,${0.1 * k})`);
      c.fillStyle = g;
      c.beginPath();
      c.moveTo(x - w * k, y);
      c.lineTo(x + w, y);
      c.lineTo(x1 + w1, y1);
      c.lineTo(x1 - w1 * k, y1);
      c.fill();
    },
    door(s, c, D) {
      const Z = D.c + 0.92,
        k = kAt(Z) * V.fig,
        x = xAt(D.r - 2, Z),
        y = yAt(Z),
        w = 27 * k,
        h = 82 * k,
        a = s.ajar,
        open = w * 2 * clamp(a, 0, 1),
        post = (X, Y, wd, ht, col) => {
          c.fillStyle = INK;
          c.fillRect(X - 1.4, Y - 1.4, wd + 2.8, ht + 2.8);
          c.fillStyle = col;
          c.fillRect(X, Y, wd, ht);
        };
      c.save();
      c.globalAlpha = s.mode === 'march' ? clamp((s.part - 0.72) / 0.28, 0, 1) : 1;
      if (a > 0.02) {
        LF.place.glow?.(c, x, y - h * 0.5, 78 * k, 0.5 * a);
        const g = c.createLinearGradient(0, y - h, 0, y);
        g.addColorStop(0, '#fff3c0');
        g.addColorStop(0.6, '#ffce6a');
        g.addColorStop(1, '#e8952f');
        c.fillStyle = g;
        c.fillRect(x - w, y - h, w * 2, h);
        const q = 0.5 + 0.5 * S(s.now * 3);
        c.fillStyle = `rgba(120,60,20,${0.16 + 0.1 * q})`;
        c.beginPath();
        c.ellipse(x + 5 * k + S(s.now * 0.9) * 7 * k, y - h * 0.3, 8 * k, h * 0.34, 0, 0, 7);
        c.fill();
      }
      // the leaf: shut it fills the frame, open it has swung out to the left
      const lx = x - w,
        lw = Math.max(5 * k, w * 2 - open * 0.92),
        out = a * 13 * k;
      c.fillStyle = '#5d3c22';
      c.beginPath();
      c.moveTo(lx, y - h);
      c.lineTo(lx + lw, y - h - out * 0.2 + out * 0.5);
      c.lineTo(lx + lw, y + out * 0.6);
      c.lineTo(lx, y);
      c.closePath();
      c.fill();
      c.strokeStyle = INK;
      c.lineWidth = 1.6;
      c.stroke();
      c.strokeStyle = 'rgba(30,14,16,.55)';
      c.lineWidth = 1;
      c.beginPath();
      for (let i = 1; i < 4; i++) {
        const X = lx + (lw * i) / 4;
        c.moveTo(X, y - h + 2);
        c.lineTo(X, y + out * 0.15);
      }
      c.stroke();
      c.strokeStyle = '#1c1318';
      c.lineWidth = 2.6 * k;
      for (const q of [0.24, 0.74]) {
        c.beginPath();
        c.moveTo(lx, y - h * q);
        c.lineTo(lx + lw * 0.8, y - h * q + out * 0.2);
        c.stroke();
      }
      c.strokeStyle = '#d6b36a';
      c.lineWidth = 1.8;
      c.beginPath();
      c.arc(lx + lw * 0.8, y - h * 0.46, 3.2 * k, 0, 7);
      c.stroke();
      post(x - w - 6 * k, y - h - 2 * k, 6.5 * k, h + 3 * k, '#7d5634');
      post(x + w, y - h - 2 * k, 6.5 * k, h + 3 * k, '#6b4729');
      post(x - w - 11 * k, y - h - 9 * k, w * 2 + 22 * k, 8 * k, '#8d6440');
      c.fillStyle = '#d9b06a';
      for (const q of [-1, 1]) {
        c.beginPath();
        c.arc(x + q * (w + 10 * k), y - h - 5 * k, 4.4 * k, 0, 7);
        c.fill();
        c.strokeStyle = INK;
        c.lineWidth = 1.2;
        c.stroke();
      }
      c.fillStyle = 'rgba(255,246,226,.9)';
      c.beginPath();
      c.moveTo(x - w - 11 * k, y - h - 9 * k);
      c.quadraticCurveTo(x, y - h - 15 * k, x + w + 11 * k, y - h - 9 * k);
      c.lineTo(x + w + 9 * k, y - h - 7 * k);
      c.lineTo(x - w - 9 * k, y - h - 7 * k);
      c.fill();
      c.restore();
    },
    /* cold light behind Hrym for as long as he has the High Seat */
    throne(s, c) {
      const x = W / 2,
        y = yAt(3.4) - 78 * V.fig,
        r = 128 * V.fig * (0.9 + 0.1 * s.seat),
        g = c.createRadialGradient(0, 0, 10, 0, 0, r);
      c.save();
      c.translate(x, y);
      c.globalCompositeOperation = 'lighter';
      g.addColorStop(0, `rgba(190,228,255,${0.6 * s.seat})`);
      g.addColorStop(0.55, `rgba(120,184,240,${0.3 * s.seat})`);
      g.addColorStop(1, 'rgba(90,150,220,0)');
      c.fillStyle = g;
      c.beginPath();
      for (let i = 0; i < 14; i++) {
        const a = (i / 14) * 6.283 + s.now * 0.22,
          w = 0.1 + 0.05 * S(s.now * 2 + i * 1.7);
        c.moveTo(0, 0);
        c.arc(0, 0, r, a - w, a + w);
        c.lineTo(0, 0);
      }
      c.fill();
      c.beginPath();
      c.arc(0, 0, r * 0.8, 0, 7);
      c.fill();
      c.restore();
    },
    /* Asgrim's boundary stone, dropped on its end */
    stone(s, c, q) {
      const p = clamp(q.t / 0.22, 0, 1),
        out = clamp((q.life - q.t) / 0.35, 0, 1),
        k = kAt(q.Z) * V.fig,
        x = xAt(q.r - 2, q.Z),
        y = yAt(q.Z) - (1 - p * p) * 330,
        w = 32 * k,
        h = 136 * k,
        wob = q.t > 0.22 ? S(q.t * 34) * 0.05 * Math.max(0, 1 - (q.t - 0.22) * 2.4) : -0.12 * (1 - p);
      c.save();
      c.globalAlpha = out;
      c.fillStyle = `rgba(24,14,26,${0.35 * p})`;
      c.beginPath();
      c.ellipse(x, yAt(q.Z) + 2, 46 * k * p, 13 * k * p, 0, 0, 7);
      c.fill();
      c.translate(x, y);
      c.rotate(wob);
      c.lineJoin = c.lineCap = 'round';
      c.beginPath();
      c.moveTo(-w, 4 * k);
      c.lineTo(-w * 1.07, -h * 0.5);
      c.quadraticCurveTo(-w * 1.05, -h * 0.96, -w * 0.34, -h);
      c.quadraticCurveTo(w * 0.5, -h * 1.03, w * 0.9, -h * 0.82);
      c.lineTo(w * 1.05, -h * 0.3);
      c.lineTo(w * 0.96, 4 * k);
      c.closePath();
      c.strokeStyle = INK;
      c.lineWidth = 3.6;
      c.stroke();
      const g = c.createLinearGradient(-w, 0, w, 0);
      g.addColorStop(0, '#c9ccc6');
      g.addColorStop(0.5, '#a3a9a8');
      g.addColorStop(1, '#6d7280');
      c.fillStyle = g;
      c.fill();
      c.save();
      c.clip();
      c.strokeStyle = 'rgba(70,72,88,.35)';
      c.lineWidth = 1.4 * k;
      for (let i = 0; i < 9; i++) {
        const X = w * (R.rnd(i, 41) * 2 - 1),
          Y = -h * R.rnd(i, 42);
        c.beginPath();
        c.moveTo(X, Y);
        c.lineTo(X + 9 * k, Y + 5 * k);
        c.stroke();
      }
      c.strokeStyle = 'rgba(62,60,82,.8)';
      c.lineWidth = 3 * k;
      c.beginPath();
      for (let i = 0; i <= 26; i++) {
        const a = i * 0.42,
          d = (2 + i * 0.52) * k;
        c.lineTo(Math.cos(a) * d, -h * 0.52 + S(a) * d);
      }
      c.stroke();
      for (const [a, b, r, l] of [
        [-0.86, 0.96, 11, 0],
        [-0.4, 1, 10, 1],
        [0.1, 1.01, 12, 0],
        [0.6, 0.92, 11, 1],
        [0.92, 0.8, 8, 0],
        [-1, 0.8, 7, 1],
        [-0.9, 0.02, 11, 0],
        [0.8, 0.0, 13, 1],
      ]) {
        c.fillStyle = l ? '#8fae4e' : '#6f913f';
        c.beginPath();
        c.arc(a * w, -b * h, r * k, 0, 7);
        c.fill();
        c.fillStyle = 'rgba(206,226,130,.7)';
        c.beginPath();
        c.arc(a * w - 2 * k, -b * h - 2 * k, r * 0.45 * k, 0, 7);
        c.fill();
      }
      c.restore();
      c.restore();
    },
    /* things that stand on the board and have to be sorted in with the figures */
    standing(s, all, c) {
      if (s.seat > 0.02) all.push([3.44, () => this.throne(s, c)]);
      const D = s.battle?.door;
      if (D) all.push([D.c + 0.93, () => this.door(s, c, D)]);
      for (const q of s.props) all.push([q.Z, () => this[q.kind](s, c, q)]);
    },

    /* ---------- how a figure moves ---------- */
    /* a: what they are doing. Fills in where the figure is (o.X, o.Z) and what it shows (m). tau: the fight's clock */
    moves(s, f, u, a, o, m, tau, dt, spot) {
      const p = clamp((tau - a.t0) / (a.end - a.t0), 0, 1);
      if (a.k === 'ride') {
        // on the Nykur's back: up in the first fifth, down again in the last
        const h = s.fig(a.by),
          [aX, aZ] = spot(u, a.fc, a.fr),
          on = ease(clamp(Math.min(p / 0.22, (1 - p) / 0.22), 0, 1)),
          X = p < 0.5 ? aX : o.X,
          Z = p < 0.5 ? aZ : o.Z;
        o.X = lerp(X, h.X + 0.06, on);
        o.Z = lerp(Z, h.Z - 0.07, on);
        f.lift = on * 50 * h.s + S(tau * 0.9) * 2 * on;
        m.act = 'held';
        return;
      }
      if (a.k === 'carry' || a.k === 'stride') {
        const [aX, aZ] = spot(u, a.fc, a.fr),
          q = a.k === 'carry' ? ease(clamp((p - 0.16) / 0.68, 0, 1)) : p;
        if (Math.abs(o.X - aX) > 0.3) f.face = Math.sign(o.X - aX);
        o.X = lerp(aX, o.X, q);
        o.Z = lerp(aZ, o.Z, q);
        m.moving = 1;
        f.ph += dt * s.speed * (a.k === 'carry' ? 7 : 3);
        return;
      }
      if (a.k === 'dive') {
        const [aX, aZ] = spot(u, a.fc, a.fr);
        f.sunk = p < 0.5 ? ease(clamp(p / 0.4, 0, 1)) : ease(clamp((1 - p) / 0.4, 0, 1));
        if (p < 0.5) {
          o.X = aX;
          o.Z = aZ;
        }
        m.act = 'leap';
        m.k = p;
        return;
      }
      if (a.k === 'sit') {
        const v = s.battle.units[a.v],
          g = s.fig(a.v),
          q = clamp((tau - a.t0) / 4, 0, 1),
          [aX, aZ] = spot(u, ...a.from);
        if (v.dead) return;
        o.X = lerp(aX, g.X, ease(q));
        o.Z = lerp(aZ, g.Z - 0.04, ease(q));
        f.lift = S(q * Math.PI) * 50 + q * (37 + 1.2 * S(s.now * 2)) * g.s;
        m.act = 'stand';
        f.satOn = [o.X, o.Z, f.lift];
        f.off = 0;
      }
    },
    /* the Mara hops down again once she is done */
    after(s, f, o, dt) {
      if (!f.satOn) return;
      f.off = Math.min(1, (f.off || 0) + dt * 4 * Math.max(1, s.speed || 1));
      const [X, Z, l] = f.satOn,
        q = ease(f.off);
      o.X = lerp(X, o.X, q);
      o.Z = lerp(Z, o.Z, q);
      f.lift = l * (1 - q) + S(q * Math.PI) * 18;
      if (f.off >= 1) f.satOn = null;
    },

    /* ---------- what somebody carries above their head ---------- */
    marks(s, c, f) {
      const u = f.u,
        t = s.now,
        y = s.headY(f) - 16;
      if (u.held) {
        c.textAlign = 'center';
        c.lineJoin = 'round';
        for (let i = 0; i < 3; i++) {
          const a = (t * 0.55 + i / 3) % 1,
            z = 11 + a * 10;
          c.globalAlpha = S(a * Math.PI) * f.alpha;
          c.font = `900 ${z}px Grenze, Georgia, serif`;
          c.lineWidth = 3.4;
          c.strokeStyle = '#2a1840';
          const X = f.x + 13 + a * 20 + S(a * 5 + i) * 4,
            Y = y + 22 - a * 40;
          c.strokeText('z', X, Y);
          c.fillStyle = '#e6dcff';
          c.fillText('z', X, Y);
        }
        c.globalAlpha = 1;
      }
      if (u.asked > s.tau) {
        const b = S(t * 6 + f.seed) * 2.5;
        c.textAlign = 'center';
        c.lineJoin = 'round';
        c.font = '900 27px Grenze, Georgia, serif';
        c.lineWidth = 5;
        c.strokeStyle = '#38215e';
        c.strokeText('?', f.x, y + 6 + b);
        c.fillStyle = '#efe2ff';
        c.fillText('?', f.x, y + 6 + b);
      }
      if (u.led) {
        for (let i = 0; i < 4; i++) {
          const a = t * 2.6 + i * 1.571,
            X = f.x + Math.cos(a) * 21 * f.s,
            Y = y + 24 * f.s + S(a) * 7 * f.s;
          c.fillStyle = 'rgba(206,255,150,.3)';
          c.beginPath();
          c.arc(X, Y, 6.4, 0, 7);
          c.fill();
          c.fillStyle = '#f6ffd2';
          c.beginPath();
          c.arc(X, Y, 2.5, 0, 7);
          c.fill();
        }
        const X = clamp(f.x - 36 * f.s, 13, W),
          Y = f.y - 46 * f.s + S(t * 5) * 3,
          r = 46 * f.s,
          g = c.createRadialGradient(X, Y, 0, X, Y, r);
        c.save();
        c.globalCompositeOperation = 'lighter';
        g.addColorStop(0, 'rgba(255,236,150,.85)');
        g.addColorStop(0.35, 'rgba(255,196,84,.38)');
        g.addColorStop(1, 'rgba(255,170,60,0)');
        c.fillStyle = g;
        c.beginPath();
        c.arc(X, Y, r, 0, 7);
        c.fill();
        c.restore();
        c.fillStyle = INK;
        c.beginPath();
        c.roundRect(X - 8, Y - 10, 16, 21, 4);
        c.fill();
        c.fillStyle = '#ffe9a0';
        c.beginPath();
        c.roundRect(X - 5.4, Y - 7, 10.8, 15, 3);
        c.fill();
        c.fillStyle = '#fffbe6';
        c.beginPath();
        c.ellipse(X, Y + 1.5, 2.6, 5, 0, 0, 7);
        c.fill();
        c.strokeStyle = INK;
        c.lineWidth = 2.2;
        c.beginPath();
        c.arc(X, Y - 11, 5.2, Math.PI, 0);
        c.stroke();
      }
      if (u.mead)
        for (let i = 0; i < 5; i++) {
          const a = (t * 0.7 + i * 0.21) % 1,
            X = f.x + S(i * 2.3 + t * 2) * 15,
            Y = y + 26 - a * 34;
          c.globalAlpha = S(a * Math.PI);
          c.fillStyle = 'rgba(94,52,20,.85)';
          c.beginPath();
          c.arc(X, Y, 4.2 - a * 1.6, 0, 7);
          c.fill();
          c.fillStyle = '#ffce62';
          c.beginPath();
          c.arc(X, Y, 3 - a * 1.4, 0, 7);
          c.fill();
          c.fillStyle = '#fff6d2';
          c.beginPath();
          c.arc(X - 1, Y - 1, 1, 0, 7);
          c.fill();
          c.globalAlpha = 1;
        }
      const w = s.warn;
      if (w && w.v !== undefined && s.battle.units[w.v] === u) {
        const k = clamp((s.tau - w.from) / (w.until - w.from), 0, 1);
        if (w.kind === 'brightest') {
          c.save();
          c.globalCompositeOperation = 'lighter';
          const r = (26 + 16 * k) * (1 + 0.08 * S(t * 11)),
            Y = f.y - 46 * f.s,
            g = c.createRadialGradient(f.x, Y, 0, f.x, Y, r * 1.5);
          g.addColorStop(0, `rgba(236,244,255,${0.55 * k + 0.2})`);
          g.addColorStop(1, 'rgba(170,200,255,0)');
          c.fillStyle = g;
          c.beginPath();
          c.arc(f.x, Y, r * 1.5, 0, 7);
          c.fill();
          c.strokeStyle = `rgba(240,248,255,${0.7 * k})`;
          c.lineWidth = 1.6;
          for (let i = 0; i < 8; i++) {
            const a = (i / 8) * 6.283 + t * 0.8;
            c.beginPath();
            c.moveTo(f.x + Math.cos(a) * r * 0.8, Y + S(a) * r * 0.8);
            c.lineTo(f.x + Math.cos(a) * r * (i % 2 ? 1.2 : 1.6), Y + S(a) * r * (i % 2 ? 1.2 : 1.6));
            c.stroke();
          }
          c.restore();
        }
        if (w.kind === 'sit') {
          c.fillStyle = `rgba(28,14,44,${0.5 * k})`;
          c.beginPath();
          c.ellipse(f.x, y - 8 + 26 * k, 22 * (1.5 - 0.5 * k), 11 * (1.5 - 0.5 * k), 0, 0, 7);
          c.fill();
        }
      }
    },
    /* a dark back moves about under the gold before Andvari comes up */
    under(s, c) {
      const w = s.warn;
      if (w?.kind !== 'lunge') return;
      const k = clamp((s.tau - w.from) / (w.until - w.from), 0, 1);
      w.cells.forEach(([a, r], i) => {
        const x = xAt(r - 2, a + 0.5),
          y = (yAt(a) + yAt(a + 1)) / 2,
          q = s.now * 3 + i * 1.7,
          z = kAt(a);
        c.save();
        c.translate(x + S(q) * 15 * z, y + Math.cos(q * 0.8) * 5 * z);
        c.rotate(Math.cos(q) * 0.3);
        c.fillStyle = `rgba(20,34,30,${0.32 + 0.4 * k})`;
        c.beginPath();
        c.ellipse(0, 0, 20 * z, 6.4 * z, 0, 0, 7);
        c.fill();
        c.beginPath();
        c.moveTo(-17 * z, 0);
        c.lineTo(-29 * z, -6 * z);
        c.lineTo(-26 * z, 5 * z);
        c.fill();
        c.restore();
      });
    },

    /* ---------- sparks and splashes, drawn with the scene's own ---------- */
    LOW: ['zig', 'howl', 'glint', 'jaws'],
    effect(s, c, q, k, out) {
      if (q.kind === 'zig') {
        const [ax, ay] = s.chest(q.a, 66),
          [bx, by] = s.chest(q.b, 66),
          n = q.n + Math.floor(q.t * 26);
        c.globalAlpha = out;
        c.lineCap = 'round';
        c.lineJoin = 'round';
        for (const [col, w] of [
          ['rgba(60,110,170,.6)', 9],
          ['#bfe6ff', 4.4],
          ['#ffffff', 1.8],
        ]) {
          c.strokeStyle = col;
          c.lineWidth = w * (0.5 + 0.5 * out);
          jag(c, ax, ay, bx, by, n, 26);
        }
        return true;
      }
      if (q.kind === 'howl') {
        c.globalAlpha = out * 0.8;
        c.strokeStyle = '#e4f5ff';
        c.lineWidth = 5 * out + 1;
        const r = q.r * Math.sqrt(k);
        c.beginPath();
        c.arc(q.x, q.y, r, 0.25, Math.PI - 0.25);
        c.stroke();
        c.strokeStyle = 'rgba(70,120,180,.6)';
        c.lineWidth = 1.6;
        c.beginPath();
        c.arc(q.x, q.y, r + 5, 0.3, Math.PI - 0.3);
        c.stroke();
        return true;
      }
      if (q.kind === 'glint') {
        c.globalCompositeOperation = 'lighter';
        const r = q.r * (0.5 + k),
          g = c.createRadialGradient(q.x, q.y, 0, q.x, q.y, r);
        g.addColorStop(0, `rgba(${q.col},${0.9 * out})`);
        g.addColorStop(1, `rgba(${q.col},0)`);
        c.fillStyle = g;
        c.beginPath();
        c.arc(q.x, q.y, r, 0, 7);
        c.fill();
        return true;
      }
      if (q.kind === 'jaws') {
        const a = k < 0.35 ? 1 - k / 0.35 : 0,
          r = q.r,
          up = k < 0.35 ? k / 0.35 : 1 - ((k - 0.35) / 0.65) * 0.5;
        c.globalAlpha = Math.min(1, out * 2);
        c.translate(q.x, q.y);
        for (const s of [-1, 1]) {
          c.save();
          c.rotate(s * a * 0.95);
          c.beginPath();
          c.moveTo(0, 6);
          c.quadraticCurveTo(s * r * 1.15, 0, s * r * 0.52, -r * 2.1 * up);
          c.quadraticCurveTo(s * r * 0.42, -r * 0.7 * up, 0, 6);
          c.fillStyle = '#3d5a3a';
          c.fill();
          c.strokeStyle = INK;
          c.lineWidth = 2.4;
          c.stroke();
          c.fillStyle = '#fffbe9';
          for (let i = 0; i < 6; i++) {
            const y = -r * (0.3 + i * 0.3) * up,
              x = s * r * (0.5 - Math.abs(i - 3) * 0.03);
            c.beginPath();
            c.moveTo(x + s * 2, y - 4);
            c.lineTo(x - s * 9, y - 1);
            c.lineTo(x + s * 2, y + 4);
            c.fill();
          }
          c.restore();
        }
        return true;
      }
      if (q.kind === 'chip') {
        const x = q.x + q.vx * q.t,
          y = q.y + q.vy * q.t + 230 * q.t * q.t;
        c.globalAlpha = Math.min(1, out * 1.6);
        c.fillStyle = q.col;
        c.beginPath();
        c.ellipse(x, y, q.r, q.r * (0.45 + 0.5 * Math.abs(S(q.t * 14 + q.a))), 0, 0, 7);
        c.fill();
        return true;
      }
      return false;
    },
    /* the horn Fjalar and Galar hand over, on its way */
    horn(c, turn) {
      c.rotate(turn);
      c.lineCap = 'round';
      for (const [col, w] of [
        [INK, 11],
        ['#e8cf9c', 7.4],
        ['#fff2cf', 2.4],
      ]) {
        c.strokeStyle = col;
        c.lineWidth = w;
        c.beginPath();
        c.moveTo(-11, 5);
        c.quadraticCurveTo(0, 8, 9, -6);
        c.stroke();
      }
      c.fillStyle = '#f2b04a';
      c.beginPath();
      c.ellipse(10, -8, 5.4, 3, -0.6, 0, 7);
      c.fill();
      c.strokeStyle = INK;
      c.lineWidth = 1.4;
      c.stroke();
    },
  };
  LF.tricks = Tricks;
})();
