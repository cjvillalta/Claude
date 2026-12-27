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
    FROM = 150,
    TALL = { x: 335, y: 14, w: 500, h: 1083 }; // which part of the hall the upright painting shows (assets/scenes/vaka.webp)
  const HUE = { sworn: '#d9974a', storied: '#3fa8e6', godbound: '#ffc02e' },
    dyed = {};
  let hall = null;
  const picture = () => {
    if (!hall) {
      hall = new Image();
      hall.src = 'assets/scenes/hall.webp';
    }
    return hall.complete && hall.naturalWidth ? hall : null;
  };
  /* the painted flames in another colour, for whoever is coming to the fire */
  const flames = key => {
    const im = LF.place.fires;
    if (!im || !HUE[key]) return im;
    return (dyed[key] ??= (() => {
      const v = document.createElement('canvas');
      v.width = im.naturalWidth;
      v.height = im.naturalHeight;
      const c = v.getContext('2d');
      c.drawImage(im, 0, 0);
      c.globalCompositeOperation = 'color';
      c.fillStyle = HUE[key];
      c.fillRect(0, 0, v.width, v.height);
      c.globalCompositeOperation = 'destination-in';
      c.drawImage(im, 0, 0);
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
  /* fetched soon after the game has opened, so that the tab never opens dark */
  globalThis.addEventListener?.('load', () =>
    setTimeout(() => (picture(), [SMITHY.im, SMITHY.gear].forEach(pic)), 2500),
  );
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
        fires = LF.place.fires,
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
      c.fillRect(ox, oy, WIDE * k, 900 * k);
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
    /* eight lamps over the door, one for every dark hall */
    lamps(x, ox, oy, k, t) {
      const lit = Object.keys(LF.app.S.choices).length;
      for (let i = 0; i < 8; i++) {
        const X = ox + (LAMP.x + LAMP.step * i) * k,
          Y = oy + LAMP.y * k,
          on = i < lit,
          b = 13 * k,
          sway = LF.scene.calm ? 0 : S(t * 1.1 + i) * 1.6 * k;
        x.strokeStyle = '#150a1a';
        x.lineWidth = 3 * k;
        x.beginPath();
        x.moveTo(X, Y);
        x.lineTo(X + sway, Y + 16 * k);
        x.stroke();
        if (on) {
          const g = x.createRadialGradient(X, Y + 34 * k, 2 * k, X, Y + 34 * k, 86 * k);
          g.addColorStop(0, `rgba(255,200,104,${0.62 + 0.05 * S(t * 7 + i * 2)})`);
          g.addColorStop(1, 'rgba(255,170,70,0)');
          x.save();
          x.globalCompositeOperation = 'lighter';
          x.fillStyle = g;
          x.fillRect(X - 90 * k, Y - 60 * k, 180 * k, 190 * k);
          x.restore();
        }
        x.save();
        x.translate(X + sway, Y + 16 * k);
        x.beginPath();
        x.moveTo(-b * 0.7, 0);
        x.lineTo(b * 0.7, 0);
        x.lineTo(b, 10 * k);
        x.lineTo(b * 0.8, 38 * k);
        x.lineTo(-b * 0.8, 38 * k);
        x.lineTo(-b, 10 * k);
        x.closePath();
        x.fillStyle = on ? '#ffe9ac' : '#3a2440';
        x.fill();
        x.strokeStyle = '#150a1a';
        x.lineWidth = 4 * k;
        x.stroke();
        if (on) {
          x.fillStyle = '#fffbe8';
          x.beginPath();
          x.ellipse(0, 22 * k, 5 * k, 10 * k, 0, 0, 7);
          x.fill();
        }
        x.restore();
      }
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
       burn: another fire than the one they have, in a hall that may be dark. Returns where the fire is, once the flames have loaded */
    vaka(c, w, h, t, burn) {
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
      this.lamps(c, ox, oy, k, t);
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
    /* the same hall behind a burning feather, on the whole screen */
    drawHall(c, w, h, t, pow, key) {
      const im = picture(),
        k = Math.max(w * 1.85, h * 0.86) / WIDE,
        ox = w / 2 - 585 * k,
        oy = h - 706 * k;
      c.fillStyle = '#150b1f';
      c.fillRect(0, 0, w, h);
      if (im) {
        c.imageSmoothingQuality = 'high';
        c.drawImage(im, ox, oy, WIDE * k, 750 * k);
        const g = c.createLinearGradient(0, Math.max(0, oy) - 2, 0, Math.max(0, oy) + 190 * k);
        g.addColorStop(0, '#150b1f');
        g.addColorStop(1, 'rgba(21,11,31,0)');
        c.fillStyle = g;
        c.fillRect(0, Math.max(0, oy) - 2, w, 192 * k);
      }
      this.lamps(c, ox, oy, k, t);
      this.longfire(c, ox, oy, k, t, pow, 6, key);
    },
  });
})();
