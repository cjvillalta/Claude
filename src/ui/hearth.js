/* hearth.js: the longfire at Vaka. The hall is a painting (assets/scenes/hall.webp, painted by the art thread). Its fire, the eight lamps over the door and the sparks are drawn here, and so is the fire in the smithy. */
(() => {
  const LF = globalThis.LF,
    G = LF.game,
    U = LF.ui,
    S = Math.sin,
    clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  /* where things are in the painting, which is 1170 wide: the bed of the fire from the far end to the near one as [y, width], and the beam the lamps hang from */
  const WIDE = 1170,
    BED = [
      [461, 90],
      [495, 109],
      [531, 130],
      [574, 154],
      [622, 181],
      [672, 206],
    ],
    LAMP = { x: 424, step: 46, y: 186 },
    CELL = [108, 144], // one lamp in assets/scenes/lamps.webp: first a cold one, then one that burns
    FROM = 150,
    TALL = { x: 335, y: 14, w: 500, h: 1083 }, // which part of the hall the upright painting shows (assets/scenes/vaka.webp)
    DOOR = 330, // how far down the middle of the door is
    ARCH = { l: 512, r: 657, top: 225, spring: 275, foot: 427 }, // the opening of the door: its sides, the top of the round, where the round begins, the floor
    CREST = [
      [512, 343],
      [530, 335],
      [551, 344],
      [581, 329],
      [611, 341],
      [642, 333],
      [657, 340],
    ]; // the hills behind the water, from one top to the next dip
  const WALK = ['walk1', 'walk2', 'walk3', 'walk4', 'walk5', 'walk6'];
  const HUE = { storied: '#3fa8e6', godbound: '#ffb61e' }, // for the Sworn it burns as it always does
    dyed = {};
  let hall = null;
  const picture = () => {
    if (!hall) {
      hall = new Image();
      hall.src = 'assets/scenes/hall.webp';
    }
    return hall.complete && hall.naturalWidth ? hall : null;
  };
  /* the painted flames for a bed of coals. On the road they burn in bowls, so their feet are cut off straight: here these are rounded. key: another colour, when somebody rare is coming to the fire */
  const flames = (key = null) => {
    const im = LF.place.fires;
    if (!im) return null;
    return (dyed[HUE[key] ? key : 'plain'] ??= (() => {
      const v = Object.assign(document.createElement('canvas'), { width: im.naturalWidth, height: im.naturalHeight }),
        c = v.getContext('2d'),
        wash = (how, colour) => {
          c.globalCompositeOperation = how;
          c.fillStyle = colour;
          c.fillRect(0, 0, v.width, v.height);
        };
      c.drawImage(im, 0, 0);
      if (key === 'godbound') wash('screen', '#8a5a20'); // the dark parts of a golden flame would be olive
      if (HUE[key]) wash('color', HUE[key]);
      c.globalCompositeOperation = 'destination-in';
      c.drawImage(im, 0, 0);
      c.globalCompositeOperation = 'destination-out';
      c.fillStyle = '#000';
      for (const [part, [x, y, w, h]] of Object.entries(LF.places.fires.parts))
        if (/^flame\d/.test(part)) {
          c.beginPath();
          c.moveTo(x - 1, y + h * 0.8);
          c.quadraticCurveTo(x + w / 2, y + h * 1.2, x + w + 1, y + h * 0.8);
          c.lineTo(x + w + 1, y + h + 1);
          c.lineTo(x - 1, y + h + 1);
          c.fill();
        }
      return v;
    })());
  };
  const flame = (c, im, x, y, h, t, n) => {
    const b = LF.places.fires.parts['flame' + (((Math.floor(t * 10 + n * 3.7) % 8) + 8) % 8)],
      w = (h * b[2]) / b[3];
    c.drawImage(im, b[0], b[1], b[2], b[3], x - w / 2, y - h, w, h);
  };

  /* the smithy (assets/scenes/smithy.webp, 1170 wide): down to where the tab shows it, the coals, and the middle of the anvil's face */
  const SMITHY = {
      im: 'assets/scenes/smithy.webp',
      gear: 'assets/gear.webp',
      to: 472,
      coals: [262, 342],
      anvil: [580, 377],
      piece: 186,
    },
    GLOW = 0.95, // how many seconds a piece glows after a blow
    pics = {};
  const pic = src => {
    const im = (pics[src] ??= Object.assign(new Image(), { src }));
    return im.complete && im.naturalWidth ? im : null;
  };
  /* the hill in the Feathers tab (assets/scenes/farlight.webp, 1170 wide). mid: the line in the middle of the tab, and on a low screen. hole and door: the light of the hall at Vaka. from, to: the way up for whoever hasn't come yet, and size: how large they are there. shore: room for a lamp for everybody who is still out there */
  const HILL = {
    im: 'assets/scenes/farlight.webp',
    mid: [274, 302],
    hole: [372, 268],
    door: [424, 333],
    from: [1010, 548],
    to: [884, 393],
    size: 0.66,
    shore: [
      [650, 292],
      [470, 289],
      [96, 292],
      [560, 291],
      [196, 290],
      [740, 289],
    ],
  };
  /* fetched soon after the game has opened, so that no tab opens dark */
  globalThis.addEventListener?.('load', () =>
    setTimeout(() => (picture(), [SMITHY.im, SMITHY.gear, HILL.im].forEach(pic)), 2500),
  );
  /* one picture of somebody from behind as a dark outline, z times as large, with the light of the hall along their left side and the sky along their right. x, y: where its corner is from the ground under them */
  const outline = (im, [sx, sy, w, h, dx, dy], z, k) => {
    const layer = (at, from, ...tint) => {
        const v = Object.assign(document.createElement('canvas'), {
            width: Math.ceil(w * z) + 8,
            height: Math.ceil(h * z) + 8,
          }),
          c = v.getContext('2d');
        c.imageSmoothingQuality = 'high';
        from(c, 4 + at, 4);
        for (const [how, what] of tint) {
          c.globalCompositeOperation = how;
          if (typeof what === 'string') {
            c.fillStyle = what;
            c.fillRect(0, 0, v.width, v.height);
          } else what(c);
        }
        return v;
      },
      /* mirrored, so that they look towards the hall */
      body = (c, X, Y) => {
        c.save();
        c.translate(X + w * z, Y);
        c.scale(-1, 1);
        c.drawImage(im, sx, sy, w, h, 0, 0, w * z, h * z);
        c.restore();
      },
      edge = (side, col) =>
        layer(0, body, ['destination-out', c => body(c, 4 + side * 1.3 * z ** 0.5, 5)], ['source-in', col]),
      dark = layer(0, body, ['source-atop', 'rgba(20,13,44,.86)']),
      c = dark.getContext('2d');
    c.globalCompositeOperation = 'source-over';
    c.drawImage(edge(1, 'rgba(255,184,104,.95)'), 0, 0);
    c.drawImage(edge(-1, 'rgba(126,226,208,.6)'), 0, 0);
    return { im: dark, x: -dx - w / k, y: dy };
  };
  /* one piece of the sheet, as if it came out of the fire */
  let glowing = { i: -1 };
  const hot = (im, i) => {
    if (glowing.i === i) return glowing.cv;
    const n = im.naturalWidth / 8,
      cv = Object.assign(document.createElement('canvas'), { width: n, height: n }),
      x = cv.getContext('2d'),
      g = x.createLinearGradient(0, 0, 0, n);
    x.drawImage(im, (i % 8) * n, (i >> 3) * n, n, n, 0, 0, n, n);
    g.addColorStop(0, 'rgba(255,214,110,.86)');
    g.addColorStop(1, 'rgba(255,96,30,.86)');
    x.globalCompositeOperation = 'source-atop';
    x.fillStyle = g;
    x.fillRect(0, 0, n, n);
    glowing = { i, cv };
    return cv;
  };
  /* the hammer, turned by a round the hand that holds it at X, Y */
  const hammer = (x, X, Y, k, a, alpha) => {
    x.save();
    x.globalAlpha = alpha;
    x.translate(X, Y);
    x.rotate(a);
    x.scale(k, k);
    x.lineJoin = 'round';
    x.strokeStyle = '#1a0c1c';
    x.lineWidth = 7;
    const part = (c, ...b) => {
      x.fillStyle = c;
      x.strokeRect(...b);
      x.fillRect(...b);
    };
    part('#c07c46', -196, -8, 214, 16);
    x.fillStyle = '#ffcf8c';
    x.fillRect(-196, -8, 214, 5);
    part('#6e6a8e', -226, -44, 46, 88);
    x.fillStyle = '#e8e4f6';
    x.fillRect(-226, -44, 12, 88);
    x.fillStyle = '#3e3a5c';
    x.fillRect(-190, -44, 10, 88);
    x.restore();
  };

  Object.assign(U, {
    /* the smithy in its tab. On the anvil is whatever the iron goes into next */
    drawSmithy(h, t, dt) {
      const { x, d, w } = h,
        k = w / WIDE,
        Y = y => h.h - (SMITHY.to - y) * k,
        im = pic(SMITHY.im),
        sheet = pic(SMITHY.gear),
        fires = flames(),
        [fx, fy] = SMITHY.coals,
        [ax, ay] = SMITHY.anvil,
        m = (this.smith ??= { blows: [], sparks: [], heat: 0, puff: 0 });
      m.puff = Math.max(0, m.puff - dt * 1.1);
      m.heat = Math.max(0, m.heat - dt / GLOW);
      x.setTransform(d, 0, 0, d, 0, 0);
      x.fillStyle = '#1b1024';
      x.fillRect(0, 0, w, h.h);
      if (!im) return;
      x.imageSmoothingQuality = 'high';
      x.drawImage(im, 0, SMITHY.to - h.h / k, WIDE, h.h / k, 0, 0, w, h.h);
      const shine = (X, y, r, a) => {
        const g = x.createRadialGradient(X * k, Y(y), 4 * k, X * k, Y(y), r * k);
        g.addColorStop(0, `rgba(255,144,62,${a})`);
        g.addColorStop(1, 'rgba(255,120,44,0)');
        x.globalCompositeOperation = 'lighter';
        x.fillStyle = g;
        x.fillRect(0, 0, w, h.h);
        x.globalCompositeOperation = 'source-over';
      };
      shine(fx, fy - 20, 420, 0.22 + 0.03 * S(t * 9) + 0.02 * S(t * 23) + 0.3 * m.puff);
      if (fires)
        for (const [u, s, n] of [
          [-66, 0.76, 0],
          [62, 0.7, 1],
          [-34, 1.04, 2],
          [33, 0.96, 3],
          [0, 1.24, 4],
        ])
          flame(x, fires, (fx + u) * k, Y(fy), 88 * s * (0.9 + 0.1 * S(t * 2.3 + n * 1.9) + 0.6 * m.puff) * k, t, n);
      x.fillStyle = '#ffd48a';
      for (let i = 0; i < 9; i++) {
        const a = (t * (0.2 + (i % 4) * 0.06) + i * 0.37) % 1;
        x.globalAlpha = (1 - a) * 0.9;
        x.beginPath();
        x.arc((fx + (((i * 0.61) % 1) - 0.5) * 170 + S(t * 1.6 + i * 2) * 14) * k, Y(fy - 20 - a * 200), 1.2, 0, 7);
        x.fill();
      }
      x.globalAlpha = 1;
      const b = m.blows[0],
        calm = LF.scene.calm,
        on = (b || m.heat) && m.piece ? m.piece : G.forgeNext(LF.app.S),
        it = on && this.gearPic(LF.app.S, on.seat, on.kind),
        top = ay - (it?.turn ? 32 : 92); // where the hammer meets it
      /* a blow: the sound begins with it, so the hammer comes down at once */
      if (b) {
        if (!b.t) LF.audio.play('forge');
        b.t += Math.max(dt, 0.001);
        if (b.t > 0.05 && !b.hit) {
          b.hit = m.heat = m.puff = 1;
          for (let i = 0; i < (calm ? 0 : 20); i++) {
            const a = -0.15 - 2.85 * Math.random(),
              v = 260 + 420 * Math.random();
            m.sparks.push({ x: ax, y: top, u: Math.cos(a) * v, v: S(a) * v, t: 0, life: 0.35 + 0.4 * Math.random() });
          }
        }
        if (b.t > (m.blows.length > 1 ? 0.3 : 0.5)) m.blows.shift();
      }
      if (it && sheet) {
        const { i, turn, air } = it,
          n = sheet.naturalWidth / 8,
          s = SMITHY.piece * k,
          lay = (...from) => {
            x.save();
            x.translate(ax * k, Y(ay));
            if (b?.hit && b.t < 0.16) x.scale(1.03, 0.92);
            x.translate(0, s * (air / 100 - 0.5));
            x.rotate((turn * Math.PI) / 180);
            x.drawImage(...from, n, n, -s / 2, -s / 2, s, s);
            x.restore();
          };
        lay(sheet, (i % 8) * n, (i >> 3) * n);
        if (m.heat) {
          shine(ax, ay - 50, 190, 0.6 * m.heat);
          x.globalAlpha = Math.min(1, m.heat * 1.3);
          lay(hot(sheet, i), 0, 0);
          x.globalAlpha = 1;
        }
      }
      if (b && !calm) {
        const up = b.t < 0.05 ? 1 - b.t / 0.05 : clamp((b.t - 0.12) / 0.3, 0, 1);
        hammer(x, (ax + 222) * k, Y(top - 44), k, 1.15 * up, m.blows.length > 1 ? 1 : clamp((0.5 - b.t) / 0.16, 0, 1));
      }
      x.lineCap = 'round';
      x.lineWidth = Math.max(1.1, 5 * k);
      for (const q of m.sparks) {
        q.t += dt;
        q.v += 900 * dt;
        q.x += q.u * dt;
        q.y += q.v * dt;
        x.globalAlpha = clamp((1 - q.t / q.life) * 1.6, 0, 1);
        x.strokeStyle = q.t < q.life * 0.4 ? '#fff2b8' : '#ffa03c';
        x.beginPath();
        x.moveTo(q.x * k, Y(q.y));
        x.lineTo((q.x - q.u * 0.035) * k, Y(q.y - q.v * 0.035));
        x.stroke();
      }
      x.globalAlpha = 1;
      m.sparks = m.sparks.filter(q => q.t < q.life);
    },
    /* the Feathers tab: the light of the hall at Vaka from a hill far away. A lamp burns on the shore for everybody who hasn't come yet, and one of them has walked up to look at it. away: their ids */
    drawFar(h, t, dt, away) {
      const { x, d, w } = h,
        k = w / WIDE,
        mid = HILL.mid[h.h / k < 400 ? 1 : 0],
        Y = y => h.h / 2 + (y - mid) * k,
        im = pic(HILL.im),
        calm = LF.scene.calm,
        S0 = LF.app.S,
        who = S0.draws ? away[S0.draws % away.length] : LF.economy.draws.first,
        m = (this.hill ??= { flare: 0 });
      x.setTransform(d, 0, 0, d, 0, 0);
      x.fillStyle = '#141034';
      x.fillRect(0, 0, w, h.h);
      if (!im) return;
      x.imageSmoothingQuality = 'high';
      x.drawImage(im, 0, mid - h.h / k / 2, WIDE, h.h / k, 0, 0, w, h.h);
      const glow = (X, y, r, col, a) => {
        const g = x.createRadialGradient(X * k, Y(y), 0, X * k, Y(y), r * k);
        g.addColorStop(0, `rgba(${col},${a})`);
        g.addColorStop(1, `rgba(${col},0)`);
        x.fillStyle = g;
        x.fillRect((X - r) * k, Y(y - r), 2 * r * k, 2 * r * k);
      };
      /* the light of the hall, which leaps after a feather has burned */
      m.flare = Math.max(0, m.flare - dt * 0.4);
      x.globalCompositeOperation = 'lighter';
      const [hx, hy] = HILL.hole,
        beat = 0.5 + 0.3 * S(t * 7) + 0.2 * S(t * 17);
      glow(hx, hy - 40, 210, '255,158,82', 0.05 + 0.05 * beat + 0.5 * m.flare);
      glow(...HILL.door, 80, '255,190,96', 0.14 + 0.12 * beat + 0.3 * m.flare);
      if (m.flare) {
        const g = x.createLinearGradient(0, Y(hy), 0, Y(mid - 260));
        g.addColorStop(0, `rgba(255,200,120,${0.8 * m.flare})`);
        g.addColorStop(1, 'rgba(255,170,90,0)');
        x.fillStyle = g;
        x.fillRect((hx - 26) * k, 0, 52 * k, Y(hy));
      }
      x.globalCompositeOperation = 'source-over';
      away.forEach((id, i) => {
        const [X, y] = HILL.shore[i % HILL.shore.length],
          on = calm ? 1 : 0.75 + 0.25 * S(t * 1.7 + i * 2.4) * S(t * 0.9 + i);
        glow(X, y, 25, '255,190,66', 0.7 * on);
        x.fillStyle = `rgba(255,204,96,${0.34 * on})`;
        x.fillRect((X - 2) * k, Y(y + 10), 4 * k, 20 * k);
        x.fillStyle = '#ffe394';
        x.beginPath();
        x.arc(X * k, Y(y), 3.3 * k + 0.2, 0, 7);
        x.fill();
      });
      x.fillStyle = '#ffdc9a';
      for (let i = 0; i < 9; i++) {
        const a = (t * (0.1 + (i % 4) * 0.03) + i * 0.37) % 1;
        x.globalAlpha = (1 - a) * 0.95;
        x.beginPath();
        x.arc((hx + (((i * 0.61) % 1) - 0.5) * 34 + S(t * 1.3 + i * 2) * 10 * a) * k, Y(hy - 6 - a * 200), 1, 0, 7);
        x.fill();
      }
      x.globalAlpha = 1;
      if (who && away.length) this.onHill(h, m, who, k, Y, t, dt);
      if (!calm) {
        x.fillStyle = '#f2f4ff';
        for (let i = 0; i < 26; i++) {
          const a = (t * (0.05 + (i % 5) * 0.012) + i * 0.381) % 1;
          x.globalAlpha = 0.35 + 0.1 * (i % 5);
          x.beginPath();
          x.arc(
            ((((i * 0.618) % 1) * w + S(t * 0.6 + i) * 9 + t * 5) % (w + 8)) - 4,
            a * (h.h + 8) - 4,
            0.6 + 0.22 * (i % 4),
            0,
            7,
          );
          x.fill();
        }
        x.globalAlpha = 1;
      }
    },
    /* somebody who hasn't come yet walks up the hill, stands there and looks at the light. They start again when the tab has been away for a while */
    onHill({ x, d }, m, id, k, Y, t, dt) {
      const z = HILL.size * k * d;
      if (m.id !== id || m.z !== z) {
        Object.assign(m, { id, z, steps: null, on: 0 });
        LF.scene.sheet(id).then(im => {
          if (!im || m.id !== id || m.z !== z) return;
          const F = LF.film[id],
            q = F.k || 1;
          m.steps = Object.fromEntries(
            [...WALK, 'idle1', 'idle2'].map(n => [n, outline(im, F.up[n] || F.up.idle1, z / q, q)]),
          );
        });
      }
      if (t - (m.seen ?? -9) > 2) m.on = 0;
      m.seen = t;
      if (!m.steps) return;
      m.on += dt;
      const calm = LF.scene.calm,
        p = calm ? 1 : Math.min(1, m.on / 3),
        size = HILL.size * k * (1.22 - 0.22 * p),
        X = (HILL.from[0] + (HILL.to[0] - HILL.from[0]) * p) * k,
        y = Y(HILL.from[1] + (HILL.to[1] - HILL.from[1]) * p),
        put = (n, a) => {
          const f = m.steps[n],
            e = size / z; // the outline is already as large as it stands on the hill
          x.globalAlpha = a;
          x.drawImage(f.im, X + f.x * size - 4 * e, y + f.y * size - 4 * e, f.im.width * e, f.im.height * e);
        },
        there = clamp(m.on * 3, 0, 1);
      x.fillStyle = 'rgba(14,10,46,.45)';
      x.globalAlpha = there;
      x.beginPath();
      x.ellipse(X + 46 * size, y + 2 * size, 74 * size, 11 * size, 0.05, 0, 7);
      x.fill();
      if (p < 1) put(WALK[Math.floor(m.on * 6.4) % 6], there);
      else {
        put('idle1', there);
        if (!calm) put('idle2', there * (0.5 + 0.5 * S(t * 1.8)));
      }
      x.globalAlpha = 1;
    },
    /* iron has gone into a piece: up to three blows on it, while it glows */
    strike(piece, times = 1) {
      const m = this.smith;
      if (!m || !this.hearth) return LF.audio.play('forge');
      m.piece = piece;
      m.blows = Array.from({ length: Math.min(LF.scene.calm ? 1 : 3, times) }, () => ({ t: 0 }));
    },
    /* the fire in its bed. (ox, oy): where the painting's corner is, k: its scale. rows: how many of the six rows burn, counted from the near end. pow: 0 to 1, more for a moment when something goes in */
    longfire(c, ox, oy, k, t, pow, rows = 6, key = null) {
      const im = flames(key);
      if (!im) return;
      const g = c.createRadialGradient(ox + 585 * k, oy + 590 * k, 10 * k, ox + 585 * k, oy + 590 * k, 560 * k),
        col = key === 'storied' ? '70,170,255' : key === 'godbound' ? '255,205,90' : '255,138,58';
      g.addColorStop(0, `rgba(${col},${0.3 * Math.max(0.2, pow) + 0.03 * S(t * 9) + 0.02 * S(t * 23)})`);
      g.addColorStop(1, `rgba(${col},0)`);
      c.save();
      c.globalCompositeOperation = 'lighter';
      c.fillStyle = g;
      c.fillRect(ox, oy, WIDE * k, 1150 * k);
      c.restore();
      BED.forEach(([y, w], i) => {
        if (i < 6 - rows) return;
        const n = 3;
        for (let j = 0; j < n; j++) {
          const u = (j + 0.5 + (i % 2 ? 0.16 : -0.16)) / n - 0.5,
            h = w * (0.72 + 0.85 * pow) * (0.86 + 0.14 * S(t * 2.3 + i * 1.7 + j * 2.9)) * (j === 1 ? 1.12 : 0.86);
          flame(c, im, ox + (585 + u * w * 0.92) * k, oy + (y + 14 + (j === 1 ? 6 : 0)) * k, h * k, t, i * 3 + j);
        }
      });
    },
    /* eight lamps over the door, one for every dark hall. burning: how many of them burn, and how far the last of those has caught (0 to 1) */
    lamps(x, ox, oy, k, t, burning) {
      const [lit, caught] = burning || [Object.keys(LF.app.S.choices).length, 1],
        im = U.pic('lamps');
      for (let i = 0; i < 8; i++) {
        const X = ox + (LAMP.x + LAMP.step * i) * k,
          Y = oy + LAMP.y * k,
          on = i < lit - 1 ? 1 : i < lit ? caught : 0,
          sway = LF.scene.calm ? 0 : S(t * 1.1 + i) * 1.6 * k;
        x.strokeStyle = '#150a1a';
        x.lineWidth = 3 * k;
        x.beginPath();
        x.moveTo(X, Y);
        x.lineTo(X + sway, Y + 16 * k);
        x.stroke();
        if (on) {
          const g = x.createRadialGradient(X, Y + 34 * k, 2 * k, X, Y + 34 * k, 86 * k);
          g.addColorStop(0, `rgba(255,200,104,${(0.62 + 0.05 * S(t * 7 + i * 2)) * on + 0.9 * S(on * Math.PI)})`);
          g.addColorStop(1, 'rgba(255,170,70,0)');
          x.save();
          x.globalCompositeOperation = 'lighter';
          x.fillStyle = g;
          x.fillRect(X - 90 * k, Y - 60 * k, 180 * k, 190 * k);
          x.restore();
        }
        x.save();
        x.translate(X + sway, Y + 14 * k);
        x.rotate(-sway * 0.03);
        if (im) {
          if (on < 1) x.drawImage(im, 0, 0, ...CELL, -18 * k, -4 * k, 36 * k, 48 * k);
          x.globalAlpha = on;
          if (on) x.drawImage(im, CELL[0], 0, ...CELL, -18 * k, -4 * k, 36 * k, 48 * k);
        }
        x.restore();
      }
    },
    /* the Wolf's Hour as they see it from inside: the sun over the hills across the water, and its light on the floor. day: how far it is up, 0 to 1 */
    daylight(x, ox, oy, k, t, day) {
      if (!day) return;
      const up = LF.sums.ease(day),
        { l, r, top, spring, foot } = ARCH,
        mid = (l + r) / 2,
        sx = 551,
        sy = 356 - 46 * up,
        light = (g, stops) => {
          for (const [at, colour, a] of stops) g.addColorStop(at, `rgba(${colour},${a * up})`);
          return g;
        };
      x.save();
      x.translate(ox, oy);
      x.scale(k, k);
      x.save();
      x.beginPath();
      x.moveTo(l, spring);
      x.ellipse(mid, spring, mid - l, spring - top, 0, Math.PI, 2 * Math.PI);
      for (let i = CREST.length - 1; i > 0; i--) {
        const [x1, y1] = CREST[i],
          [x0, y0] = CREST[i - 1];
        for (let n = 0; n <= 6; n++)
          x.lineTo(x1 + ((x0 - x1) * n) / 6, y1 + ((y0 - y1) * (1 - Math.cos((Math.PI * n) / 6))) / 2 - 1.5);
      }
      x.closePath();
      // the ship's sail stays in front of the sky
      x.moveTo(608, 322);
      x.lineTo(645, 322);
      x.lineTo(641, 336);
      x.lineTo(613, 336);
      x.closePath();
      x.rect(625.5, 317, 3, 5);
      x.clip('evenodd');
      x.fillStyle = light(x.createLinearGradient(0, top, 0, 345), [
        [0, '255,170,120', 0.8],
        [0.6, '255,206,136', 0.94],
        [1, '255,238,186', 1],
      ]);
      x.fillRect(l, top, r - l, 125);
      x.fillStyle = light(x.createRadialGradient(sx, sy, 8, sx, sy, 80), [
        [0, '255,252,232', 1],
        [0.25, '255,240,180', 0.7],
        [1, '255,214,130', 0],
      ]);
      x.fillRect(l, top, r - l, 125);
      x.fillStyle = `rgba(255,254,242,${up})`;
      x.beginPath();
      x.arc(sx, sy, 11, 0, 7);
      x.fill();
      x.restore();
      x.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 7; i++) {
        const wide = 9 + i * 4.5 + 4 * S(t * 1.7 + i * 2.1);
        x.fillStyle = `rgba(255,204,112,${(0.62 - i * 0.05) * up})`;
        x.beginPath();
        x.ellipse(sx - i * 1.5 + 2 * S(t * 0.9 + i), 367 + i * 8.6, wide, 1.5 + i * 0.2, 0, 0, 7);
        x.fill();
      }
      x.fillStyle = light(x.createRadialGradient(mid, DOOR, 60, mid, DOOR, 470), [
        [0, '255,206,120', 0.36],
        [0.4, '255,180,100', 0.17],
        [1, '255,160,80', 0],
      ]);
      x.fillRect(mid - 470, DOOR - 470, 940, 940);
      x.fillStyle = light(x.createLinearGradient(0, foot, 0, foot + 300), [
        [0, '255,214,130', 0.4],
        [1, '255,190,100', 0],
      ]);
      x.beginPath();
      x.moveTo(l, foot);
      x.lineTo(r, foot);
      x.lineTo(r + 190, foot + 300);
      x.lineTo(l - 190, foot + 300);
      x.fill();
      x.restore();
    },
    /* the hall in the Hall tab: the fire grows with its level, and a lamp burns for every hall that is lit */
    drawFire(h, t, dt) {
      const { x, d, w } = h,
        S0 = LF.app.S,
        k = w / WIDE,
        oy = -FROM * k,
        im = picture();
      this.flare = Math.max(0, (this.flare || 0) - dt * 0.8);
      x.setTransform(d, 0, 0, d, 0, 0);
      x.fillStyle = '#1b1024';
      x.fillRect(0, 0, w, h.h);
      if (!im) return;
      const grown = clamp(S0.fire / 14, 0, 1),
        pow = 0.3 + 0.5 * grown + this.flare * 0.6;
      x.imageSmoothingQuality = 'high';
      x.drawImage(im, 0, FROM, WIDE, h.h / k, 0, 0, w, h.h);
      x.fillStyle = `rgba(22,10,34,${0.42 * (1 - grown) * (1 - this.flare * 0.7)})`;
      x.fillRect(0, 0, w, h.h);
      this.daylight(x, 0, oy, k, t, LF.scene.day);
      this.lamps(x, 0, oy, k, t);
      this.longfire(x, 0, oy, k, t, pow, Math.min(6, 2 + Math.floor(S0.fire / 2)));
      x.fillStyle = '#ffd48a';
      for (let i = 0; i < 16; i++) {
        const a = (t * (0.16 + (i % 4) * 0.05) + i * 0.37) % 1,
          X = (585 + (((i * 0.61) % 1) - 0.5) * 220) * k + S(t * 1.6 + i * 2) * 9,
          Y = oy + 600 * k - a * 440 * k;
        x.globalAlpha = (1 - a) * 0.95 * Math.min(1, pow + 0.2);
        x.beginPath();
        x.arc(X, Y, 1.3, 0, 7);
        x.fill();
      }
      x.globalAlpha = 1;
    },
    /* the living parts of the upright hall in the story scenes: the lamps over the door, the low fire and its sparks. The painting itself lies under it as `cover` at 50% 30%.
       burn: another fire than the one they have, in a hall that may be dark. burning: see lamps. Returns where the fire is, once the flames have loaded */
    vaka(c, w, h, t, burn, burning) {
      const k = Math.max(w / TALL.w, h / TALL.h),
        ox = w / 2 - 585 * k,
        oy = (h - TALL.h * k) * 0.3 - TALL.y * k,
        fire = LF.app.S.fire,
        {
          pow,
          rows,
          dark = 0,
          sparks = 18,
        } = burn || { pow: 0.08 + 0.6 * clamp((fire - 1) / 13, 0, 1), rows: Math.min(6, 2 + Math.floor(fire / 2)) };
      c.clearRect(0, 0, w, h);
      if (dark) {
        c.fillStyle = `rgba(14,7,24,${dark})`;
        c.fillRect(0, 0, w, h);
      }
      this.lamps(c, ox, oy, k, t, burning);
      this.longfire(c, ox, oy, k, t, pow, rows);
      c.fillStyle = '#ffd48a';
      for (let i = 0; i < sparks; i++) {
        const a = (t * (0.13 + (i % 4) * 0.04) + i * 0.37) % 1;
        c.globalAlpha = (1 - a) * 0.9;
        c.beginPath();
        c.arc(
          ox + (585 + (((i * 0.61) % 1) - 0.5) * 200 + S(t * 1.5 + i * 2) * 12) * k,
          oy + (650 - a * 420) * k,
          1.4 * k + 0.3,
          0,
          7,
        );
        c.fill();
      }
      c.globalAlpha = 1;
      return LF.place.fires && { x: ox + 585 * k, y: oy + 610 * k, k };
    },
    /* the same hall behind a burning feather, on the whole screen.
       near: how many times closer than in the story scenes, with the door as the middle. dark: how much night lies over it. pow and key: how high the fire burns, and in whose colour. who(ox, oy, k): draws whoever is outside, behind the flames */
    drawHall(c, w, h, t, { pow, key = null, near = 1, dark = 0, who = null }) {
      const im = U.pic('vaka'),
        far = Math.max(w / TALL.w, h / TALL.h),
        k = far * near,
        ox = w / 2 - 585 * k,
        oy = (h - TALL.h * far) * 0.3 + (DOOR - TALL.y) * far - DOOR * k;
      c.fillStyle = '#150b1f';
      c.fillRect(0, 0, w, h);
      if (im) {
        c.imageSmoothingQuality = TALL.w * k * c.getTransform().a < im.naturalWidth * 0.55 ? 'high' : 'low'; // `high` is slow, and only needed when the picture gets much smaller
        c.drawImage(im, ox + TALL.x * k, oy + TALL.y * k, TALL.w * k, TALL.h * k);
      }
      who?.(ox, oy, k);
      c.fillStyle = `rgba(22,10,34,${dark})`;
      c.fillRect(0, 0, w, h);
      this.lamps(c, ox, oy, k, t);
      this.longfire(c, ox, oy, k, t, pow, 6, key);
      return [ox, oy, k];
    },
    /* the flames right in front of whoever sits by the fire: a row of them across the screen, with their feet at y */
    blaze(c, w, y, size, t, key) {
      const im = flames(key),
        n = Math.max(7, Math.round(w / (size * 0.36)));
      if (!im) return;
      for (let i = 0; i <= n; i++) {
        const edge = Math.abs(i / n - 0.5) * 2;
        flame(
          c,
          im,
          (i / n) * w,
          y + (i % 2) * size * 0.1,
          size * (0.62 + 0.3 * edge + 0.16 * S(t * 2.1 + i * 2.3) + (i % 2) * 0.14),
          t,
          i,
        );
      }
    },
  });
})();
