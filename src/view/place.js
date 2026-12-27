/* place.js: draws a painted place: night sky, far land, the snow rolling by, and what stands along the road.
   The snow is painted from straight above and laid down here in thin strips, so it follows the same lines as the board (road.js).
   Pictures come from assets/places, their places on the sheet from data/places.js. A place that is not painted yet borrows another's, dyed (looks.js). */
(() => {
  const LF = globalThis.LF,
    R = LF.road,
    V = R.V,
    { xAt, yAt, kAt, zAt } = R,
    W = R.W,
    S = Math.sin,
    clamp = (v, a, b) => (v < a ? a : v > b ? b : v),
    lerp = (a, b, k) => a + (b - a) * k;
  const HERO = 132,
    TILE = 10,
    HALF = 4,
    EDGE = 6; // a hero's height at the near edge; the painted ground is 10 squares long and 8 wide; what is painted past the screen's edge, for when it shakes
  const KINDS = ['sky', 'disc', 'far', 'ground', 'ground-far', 'pieces'],
    got = {},
    wait = {};
  let fires = null;
  const TALL = /tree|pine|gate|post|house|ship|barrow/;

  const img = src =>
    new Promise(ok => {
      const i = new Image();
      i.onload = () => ok(i);
      i.onerror = () => ok(null);
      i.src = src;
    });
  /* fills a gradient with light: how far along, which colour, how strong at full day */
  const shine = (g, day, stops) => {
    for (const [at, colour, a] of stops) g.addColorStop(at, `rgba(${colour},${a * day})`);
    return g;
  };
  /* where the ice ends and the water begins, for a place with water on its left. Z is the distance along the whole road; the picture repeats every ten squares */
  const bank = Z => {
    const a = (Math.PI * Z) / 5;
    return -2.98 + 0.16 * S(1 - a) + 0.087 * S(0.4 - 3 * a) + 0.04 * S(2 - 8 * a);
  };

  const Place = {
    ready: realm => !!got[realm],
    load(realm) {
      const q = LF.look.place(realm),
        p = q ? q.as : realm,
        D = LF.places[p];
      if (!D) return Promise.resolve(null);
      return (wait[realm] ??= Promise.all(
        [...KINDS, ...(D.head && !q ? ['head'] : [])]
          .map(k =>
            img(`assets/places/${p}-${k}.webp`).then(i => [
              k,
              q ? LF.look.dyed(i, q[k === 'ground-far' ? 'ground' : k]) : i,
            ]),
          )
          .concat(q?.gate ? img('assets/scenes/gate-tall.webp').then(i => ['gate', i]) : [])
          .concat(
            fires
              ? null
              : img('assets/places/fires.webp').then(i => {
                  fires = i;
                  return null;
                }),
          ),
      ).then(all => {
        all = all.filter(Boolean);
        if (!wait[realm]) return null;
        if (all.some(q => !q[1])) {
          delete wait[realm];
          return null;
        }
        const o = Object.fromEntries(all);
        o.data = q
          ? {
              ...D,
              side: q.side || D.side,
              head: null,
              under: q.under,
              ...(q.dry ? { water: false, edgeL: null, sheen: null } : {}),
            }
          : D;
        return (got[realm] = o);
      }));
    },
    art: realm => got[realm],
    side: realm => got[realm].data.side,
    /* let go of every other place's pictures */
    keep(realms) {
      for (const r in wait)
        if (!realms.has(r)) {
          delete wait[r];
          delete got[r];
        }
    },

    /* what stands still is painted once and then copied, dot for dot. As long as it changes with every picture (the band is walking, the controls slide in) it is drawn straight onto the screen.
     name: which layer. key: everything it depends on. s: dots in a unit. y0, y1: the part of the screen it covers. draw(canvas, true when it is painted to be kept, so it may take its time) */
    kept: {},
    still(c, name, key, s, y0, y1, draw) {
      const L = (this.kept[name] ??= { can: document.createElement('canvas') }),
        now = [...key, s, V.hz.toFixed(2), V.top.toFixed(2), V.bot.toFixed(2), V.H.toFixed(1)].join();
      if (L.key !== now) {
        if (L.next !== now) {
          L.next = now;
          draw(c, false);
          return;
        }
        L.x = Math.ceil(EDGE * s);
        L.y = Math.floor(y0 * s);
        const w = Math.ceil(W * s) + 2 * L.x,
          h = Math.ceil(y1 * s) - L.y;
        if (L.can.width !== w || L.can.height !== h) {
          L.can.width = w;
          L.can.height = h;
        }
        const x = L.can.getContext('2d');
        x.setTransform(1, 0, 0, 1, 0, 0);
        x.clearRect(0, 0, w, h);
        x.setTransform(s, 0, 0, s, L.x, -L.y);
        x.imageSmoothingQuality = 'high';
        draw(x, true);
        L.key = now;
      }
      const m = c.getTransform(),
        near = m.a / s; // more than 1 when the eye goes closer to a boss
      c.setTransform(near, 0, 0, near, Math.round(m.e), Math.round(m.f));
      c.drawImage(L.can, -L.x, L.y);
      c.setTransform(m);
    },

    water(realm) {
      return !!this.art(realm)?.data.water;
    },
    /* is this spot in the water? Hulls, wrecks and mooring posts may stand there */
    wet(realm, X, Z, name) {
      const may = this.art(realm)?.data.wet;
      return (
        this.water(realm) && !(may ? may.includes(name) : /hull|wreck|posts|ice|ship/.test(name)) && X < bank(Z) + 0.42
      );
    },

    /* the sky and the far land. hill: how the head at Fellsend lies, or nothing when it is not there. day: how far the sun is up, 0 to 1 */
    sky(c, realm, along, hill, s, day) {
      const d = this.art(realm).data;
      this.still(c, 'sky', [realm, along, day.toFixed(3)], s, -EDGE, V.hz + 1, x => this.range(x, realm, along, day));
      // the hill at Fellsend that breathes, and is no hill
      if (d.head && hill) {
        const [x, w, h, px, py] = d.head;
        c.save();
        c.translate(x - this.pan(d, along) + px, V.hz + py + S(hill.now * 0.57) * 1.1);
        c.rotate(-hill.up * 0.16);
        c.drawImage(this.art(realm).head, -px, 9 - py - h - hill.up * 14, w, h);
        c.restore();
      }
    },
    /* how far the far land has moved by */
    pan: (d, along) => along * ((d.far[0] * 132) / d.far[1] - W - 10) + 4,
    range(c, realm, along, day) {
      const A = this.art(realm),
        hz = V.hz,
        d = A.data;
      c.drawImage(A.sky, -75, hz - 268, 540, 420);
      if (day > 0 && !d.under) this.sun(c, along, day);
      if (!d.under) {
        c.globalAlpha = 1 - day;
        const [r, up] = d.moon || [52, 96],
          mx = lerp(46, W - 40, along),
          my = hz - up - S(along * Math.PI) * 16;
        if (!d.moon) {
          const g = c.createRadialGradient(mx, my, r * 0.3, mx, my, r * 1.7);
          g.addColorStop(0, 'rgba(255,240,205,.34)');
          g.addColorStop(1, 'rgba(255,220,180,0)');
          c.fillStyle = g;
          c.fillRect(mx - r * 2, my - r * 2, r * 4, r * 4);
        }
        c.drawImage(A.disc, mx - r / 2, my - r / 2, r, r);
        c.globalAlpha = 1;
      }
      c.drawImage(A.far, -this.pan(d, along), hz + 9 - 132, (d.far[0] * 132) / d.far[1], 132);
      if (day > 0 && d.under) this.beams(c, day);
    },

    /* the Wolf's Hour: the sun comes up behind the far land */
    sun(c, along, day) {
      const hz = V.hz,
        x = lerp(W - 96, 96, along),
        y = hz + 24 - 108 * day;
      c.fillStyle = shine(c.createLinearGradient(0, hz - 230, 0, hz), day, [
        [0, '255,176,120', 0.12],
        [0.55, '255,184,112', 0.5],
        [1, '255,232,168', 0.9],
      ]);
      c.fillRect(-EDGE, -EDGE, W + 2 * EDGE, hz + EDGE + 1);
      c.fillStyle = shine(c.createRadialGradient(x, y, 20, x, y, 170), day, [
        [0, '255,250,226', 1],
        [0.1, '255,238,176', 0.8],
        [0.4, '255,208,124', 0.34],
        [1, '255,196,110', 0],
      ]);
      c.fillRect(x - 170, y - 170, 340, 340);
      c.fillStyle = `rgba(255,253,238,${day})`;
      c.beginPath();
      c.arc(x, y, 23, 0, 7);
      c.fill();
    },
    /* inside the mountain it falls in from above */
    beams(c, day) {
      const hz = V.hz;
      c.save();
      c.globalCompositeOperation = 'lighter';
      for (const [top, foot, wide, a] of [
        [110, 30, 30, 0.34],
        [214, 172, 46, 0.42],
        [322, 336, 24, 0.3],
      ]) {
        c.fillStyle = shine(c.createLinearGradient(0, -EDGE, 0, hz + 4), day, [
          [0, '255,226,150', a],
          [0.7, '255,196,110', a * 0.6],
          [1, '255,180,90', 0],
        ]);
        c.beginPath();
        c.moveTo(top - wide / 2, -EDGE);
        c.lineTo(top + wide / 2, -EDGE);
        c.lineTo(foot + wide * 1.3, hz + 4);
        c.lineTo(foot - wide * 1.3, hz + 4);
        c.fill();
      }
      c.restore();
    },
    /* and its light on the ground, most of it far off */
    warmth(c, day) {
      const all = [-EDGE, V.hz - 1, W + 2 * EDGE, V.H + EDGE - V.hz + 1];
      c.save();
      c.globalCompositeOperation = 'soft-light';
      c.fillStyle = shine(c.createLinearGradient(0, V.hz, 0, V.H), day, [
        [0, '255,206,110', 0.95],
        [1, '255,186,110', 0.6],
      ]);
      c.fillRect(...all);
      c.globalCompositeOperation = 'source-over';
      c.fillStyle = shine(c.createLinearGradient(0, V.hz, 0, V.H), day, [
        [0, '255,214,130', 0.34],
        [0.7, '255,196,110', 0],
      ]);
      c.fillRect(...all);
      c.restore();
    },

    /* the snow, laid down in strips: thick ones while the band walks, thin ones once it stands. gate: how far up the road the giants' gate is, when there is one.
       When the sun is up, its light lies on it */
    ground(c, realm, world, gate, s, day) {
      this.still(
        c,
        'ground',
        [realm, world.toFixed(3), this.art(realm).gate ? gate.toFixed(3) : '', day.toFixed(3)],
        s,
        V.hz - 1,
        V.H + EDGE,
        (x, fine) => {
          this.snow(x, realm, world, fine ? 0.8 : 2.4);
          this.spill(x, realm, gate);
          if (day > 0) this.warmth(x, day);
        },
      );
    },
    snow(x, realm, world, thick) {
      const A = this.art(realm),
        y0 = V.hz - 1,
        h = V.H - y0 + EDGE;
      x.fillStyle = A.data.edge;
      x.fillRect(-EDGE, y0, W + EDGE * 2, h);
      if (A.data.edgeL) {
        x.fillStyle = A.data.edgeL;
        this.shore(x, world);
        x.fill();
      }
      // one strip of the painted snow, from a down to b on the screen. The painting repeats, so a strip may need its far end and its near end
      const strip = (img, a, b) => {
        const u = img.height / TILE,
          near = zAt(b),
          k = kAt(zAt((a + b) / 2)),
          X = W / 2 - HALF * V.cell * k,
          wide = 2 * HALF * V.cell * k,
          from = (((world + near) % TILE) + TILE) % TILE,
          to = from + Math.min(9.5, zAt(a) - near);
        const put = (lo, hi, y, h) =>
          x.drawImage(img, 0, img.height - hi * u, img.width, Math.max(0.5, (hi - lo) * u), X, y, wide, h);
        if (to <= TILE) {
          put(from, to, a, b - a);
          return;
        }
        const m = a + ((b - a) * (to - TILE)) / (to - from);
        put(from, TILE, m, b - m);
        put(0, to - TILE, a, m - a + 0.3);
      };
      for (let y = V.H + EDGE; y > V.hz + 1.2;) {
        const a = Math.max(V.hz + 0.6, y - (y > V.top ? thick : thick * Math.max(0.42, (y - V.hz) * 0.021)));
        strip(y > V.top + 8 ? A.ground : A['ground-far'], a, y + (thick > 1 ? 0.7 : 0.4));
        y = a;
      }
      x.globalCompositeOperation = 'multiply';
      const l = x.createLinearGradient(0, V.hz, 0, V.H);
      for (const [s, col] of A.data.light) l.addColorStop(s, col);
      x.fillStyle = l;
      x.fillRect(-EDGE, y0, W + EDGE * 2, h);
      x.globalCompositeOperation = 'source-over';
      // the evening sky lying on the far water
      if (A.data.sheen) {
        const e = x.createLinearGradient(0, V.hz, 0, V.H);
        for (const [s, col, al] of A.data.sheen)
          e.addColorStop(
            s,
            col +
              Math.round(al * 255)
                .toString(16)
                .padStart(2, '0'),
          );
        x.fillStyle = e;
        this.shore(x, world);
        x.fill();
      }
    },

    /* the giants' gate across the road (tools/draw-gate.py), Z squares up. The light that comes out of it lies on the snow; the gate itself goes up past the top of the screen */
    spill(c, realm, Z) {
      if (!this.art(realm).gate) return;
      const q = clamp(1.25 - (Z - 8.4) / 9, 0, 1);
      if (!q) return;
      c.save();
      c.globalCompositeOperation = 'lighter';
      const y0 = yAt(Z),
        y1 = yAt(-1.5);
      for (const [a, b, al] of [
        [2.7, 3.4, 0.2],
        [2.1, 2.5, 0.22],
      ]) {
        const g = c.createLinearGradient(0, y0, 0, y1);
        g.addColorStop(0, `rgba(255,190,100,${al * q})`);
        g.addColorStop(0.5, `rgba(255,150,80,${al * 0.5 * q})`);
        g.addColorStop(1, 'rgba(255,130,80,0)');
        c.fillStyle = g;
        c.beginPath();
        c.moveTo(xAt(-a, Z), y0);
        c.lineTo(xAt(a, Z), y0);
        c.lineTo(xAt(b, -1.5), y1);
        c.lineTo(xAt(-b, -1.5), y1);
        c.fill();
      }
      c.restore();
    },
    gate(c, realm, Z) {
      const im = this.art(realm).gate;
      if (!im || Z < 4 || Z > 40) return;
      const w = (416 * kAt(Z)) / kAt(8.6),
        z = w / im.width;
      c.globalAlpha = clamp((34 - Z) / 8, 0, 1);
      c.drawImage(im, W / 2 - w / 2, yAt(Z) - 838 * z, w, im.height * z);
      c.globalAlpha = 1;
    },

    /* everything left of the ice edge, as a path */
    shore(c, w, off = 0) {
      c.beginPath();
      c.moveTo(-12, V.hz - 1);
      for (let z = 26; z > -4; z -= z <= 7 ? 0.25 : 0.5) c.lineTo(xAt(bank(z + w) - off, z), yAt(z));
      c.lineTo(-12, yAt(-4));
      c.closePath();
    },
    /* light drifting on the water */
    ripples(c, realm, w, now) {
      if (!this.water(realm)) return;
      c.save();
      this.shore(c, w, 0.16);
      c.clip();
      c.lineCap = 'round';
      const n0 = Math.floor(w) - 1;
      for (const [col, k0, lw] of [
        ['rgba(226,250,248,.5)', 0, 1.3],
        ['rgba(255,214,176,.42)', 5, 1],
      ]) {
        c.strokeStyle = col;
        c.lineWidth = lw;
        c.beginPath();
        for (let n = n0; n < n0 + 13; n++)
          for (let i = 0; i < 3; i++) {
            const p = R.rnd(n, 300 + k0 + i),
              z = n + p - w,
              a = 0.5 + 0.5 * S(now * (0.7 + p * 0.6) + p * 40),
              X = bank(n) - 0.35 - R.rnd(n, 310 + k0 + i) * 2.6 + S(now * 0.5 + p * 9) * 0.09,
              l = (0.08 + R.rnd(n, 320 + k0 + i) * 0.22) * a,
              y = yAt(z);
            if (a < 0.12) continue;
            c.moveTo(xAt(X - l, z), y);
            c.quadraticCurveTo(xAt(X, z), y - 1.8 * kAt(z), xAt(X + l, z), y);
          }
        c.stroke();
      }
      c.restore();
    },

    /* one thing beside the road, standing on [X, Z] */
    piece(c, realm, name, X, Z, flip, size = 1, alpha = 1) {
      const A = this.art(realm),
        own = A.data.parts[name],
        F = LF.places.fires,
        b = own || F.parts[name],
        pic = own ? A.pieces : fires;
      if (!b || !pic) return;
      const k = kAt(Z),
        x = xAt(X, Z),
        y = yAt(Z),
        h = (own ? A.data : F).high[name] * HERO * V.fig * k * size,
        w = (h * b[2]) / b[3];
      let a = Z > 17 ? clamp((23 - Z) / 6, 0, 1) : 1;
      if (own && A.data.tall ? A.data.tall.includes(name) : TALL.test(name)) a = Math.min(a, clamp((Z - 5) / 3, 0, 1));
      a *= alpha;
      if (a <= 0.01 || x + w < -30 || x - w > W + 30) return;
      if (!/^flame/.test(name)) {
        c.globalAlpha = a * 0.8;
        c.fillStyle = 'rgba(52,22,70,.3)';
        c.beginPath();
        c.ellipse(x, y - h * 0.01, Math.min(w * 0.5, 60 * k), 6 * k, 0, 0, 7);
        c.fill();
      }
      c.globalAlpha = a;
      if (flip) {
        c.save();
        c.translate(x, y);
        c.scale(-1, 1);
        c.drawImage(pic, b[0], b[1], b[2], b[3], -w / 2, -h, w, h);
        c.restore();
      } else c.drawImage(pic, b[0], b[1], b[2], b[3], x - w / 2, y - h, w, h);
      c.globalAlpha = 1;
    },
    /* the painted fire, standing on a point of the screen. h: how tall */
    get fires() {
      return fires;
    },
    flame(c, x, y, h, now, seed = 0) {
      const b = fires && LF.places.fires.parts['flame' + (((Math.floor(now * 10 + seed * 3) % 8) + 8) % 8)];
      if (!b) return false;
      const w = (h * b[2]) / b[3];
      c.drawImage(fires, b[0], b[1], b[2], b[3], x - w / 2, y - h, w, h);
      return true;
    },
    /* firelight on the snow */
    glow(c, x, y, r, a) {
      const g = c.createRadialGradient(0, 0, 0, 0, 0, r);
      g.addColorStop(0, `rgba(255,176,84,${a})`);
      g.addColorStop(0.45, `rgba(255,130,60,${a * 0.4})`);
      g.addColorStop(1, 'rgba(255,110,60,0)');
      c.save();
      c.globalCompositeOperation = 'lighter';
      c.translate(x, y);
      c.scale(1, 0.5);
      c.fillStyle = g;
      c.beginPath();
      c.arc(0, 0, r, 0, 7);
      c.fill();
      c.restore();
    },
    brazier(c, realm, X, Z, now, seed) {
      const k = kAt(Z),
        x = xAt(X, Z),
        y = yAt(Z),
        a = Z > 17 ? clamp((22 - Z) / 5, 0, 1) : 1,
        q = k * V.fig,
        cold = this.cold(realm);
      if (!cold) this.glow(c, x, y - 2, (78 + S(now * 7 + seed) * 4) * q, 0.5 * a);
      this.piece(c, realm, 'brazier', X, Z);
      if (cold) return;
      c.globalAlpha = a;
      this.flame(c, x, y - 40 * q, 82 * q, now, seed);
      c.globalAlpha = 1;
    },
    /* at the end of the world nobody has lit them yet */
    cold: realm => !!got[realm].data.parts.brazier && !LF.app?.S?.choices.fellsend,
  };
  LF.place = Place;
})();
