/* vows.js: how the heroes' Oaths look. Whoever begins one stands in a ring of light, with the sign of their god behind them. What comes of it looks different for each of the twelve.
   What an Oath does is in engine/battle.js; this only draws it. Everything here gets the scene (scene.js) as `s` and its canvas as `c`. */
(() => {
  const LF = globalThis.LF,
    R = LF.road,
    V = R.V,
    { xAt, yAt, kAt } = R,
    { clamp, lerp, ease } = LF.sums,
    S = Math.sin,
    C = Math.cos,
    W = R.W,
    TAU = Math.PI * 2;
  /* [the light, its brightest part] */
  const LIGHT = {
    ragna: ['255,134,52', '255,234,184'],
    bersi: ['255,178,58', '255,244,204'],
    thyra: ['58,206,180', '222,255,246'],
    yrsa: ['112,200,255', '238,251,255'],
    dagny: ['150,142,255', '240,238,255'],
    jorunn: ['104,154,255', '241,248,255'],
    hakon: ['255,150,78', '255,238,208'],
    skeggi: ['132,206,78', '246,255,210'],
    valgard: ['90,146,255', '232,242,255'],
    eldrid: ['255,100,32', '255,230,160'],
    ingolf: ['255,166,142', '255,246,232'],
    groa: ['255,200,76', '255,251,220'],
  };
  const HIGH = { ragna: 104, dagny: 116, yrsa: 120, groa: 120 }; // how high behind them the middle of the sign is. Everyone else's: 132, so that it is seen over their head
  const DARK = '36,12,48'; // what lies behind a light, so that it also shows on snow

  /* pictures that never change are drawn once. fine: how many dots to a point */
  const kept = new Map();
  const keep = (key, w, h, draw, fine = 2) => {
    if (!kept.has(key)) {
      const v = document.createElement('canvas'),
        c = v.getContext('2d');
      v.width = w * fine;
      v.height = h * fine;
      c.scale(fine, fine);
      c.translate(w / 2, h / 2);
      c.lineJoin = c.lineCap = 'round';
      draw(c);
      kept.set(key, v);
    }
    return kept.get(key);
  };
  const put = (c, v, x, y, w, h = (w * v.height) / v.width) => c.drawImage(v, x - w / 2, y - h / 2, w, h);
  /* light has no sharp edges: it may be drawn the quick way */
  const start = c => {
    c.save();
    c.imageSmoothingQuality = 'low';
  };
  /* a soft ball of light */
  const glow = hue =>
    keep('glow' + hue, 64, 64, c => {
      const g = c.createRadialGradient(0, 0, 0, 0, 0, 32);
      g.addColorStop(0, `rgba(${hue},1)`);
      g.addColorStop(0.3, `rgba(${hue},.55)`);
      g.addColorStop(1, `rgba(${hue},0)`);
      c.fillStyle = g;
      c.fillRect(-32, -32, 64, 64);
    });

  /* ---------- the signs ----------
     Each is a list of shapes in a box of 200 by 200. Overlapping shapes melt into one */
  const at = (x, y, a) => (u, v) => [x + u * C(a) - v * S(a), y + u * S(a) + v * C(a)];
  const feather = (x, y, a, len, wide) => {
    const p = new Path2D(),
      q = at(x, y, a);
    p.moveTo(...q(0, 0));
    p.bezierCurveTo(...q(len * 0.2, -wide), ...q(len * 0.8, -wide), ...q(len, 0));
    p.bezierCurveTo(...q(len * 0.82, wide * 0.7), ...q(len * 0.25, wide * 0.8), ...q(0, 0));
    return p;
  };
  const bar = (x, y, a, len, wide) => {
    const p = new Path2D(),
      q = at(x, y, a),
      r = wide / 2;
    p.moveTo(...q(0, -r));
    p.lineTo(...q(len, -r));
    p.arc(...q(len, 0), r, a - Math.PI / 2, a + Math.PI / 2);
    p.lineTo(...q(0, r));
    p.arc(x, y, r, a + Math.PI / 2, a + Math.PI * 1.5);
    return p;
  };
  const ball = (x, y, r) => {
    const p = new Path2D();
    p.arc(x, y, r, 0, TAU);
    return p;
  };
  const line = (...q) => {
    const p = new Path2D();
    q.forEach(([x, y], i) => (i ? p.lineTo(x, y) : p.moveTo(x, y)));
    return p;
  };
  const RUNES = {
    f: [
      [-4, 10, -4, -10, 6, -15],
      [-4, -1, 5, -6],
    ],
    u: [[-6, 10, -6, -10, 6, -4, 6, 10]],
    th: [
      [-4, 10, -4, -10],
      [-4, -5, 5, 0, -4, 5],
    ],
    a: [
      [-4, 10, -4, -10, 5, -5],
      [-4, -3, 5, 2],
    ],
    r: [[-5, 10, -5, -10, 5, -5, -5, 1, 6, 10]],
    k: [[4, -8, -5, 0, 4, 8]],
    g: [
      [-6, -9, 6, 9],
      [6, -9, -6, 9],
    ],
    w: [[-4, 10, -4, -10, 5, -5, -4, 0]],
    n: [
      [0, -10, 0, 10],
      [-5, -3, 5, 3],
    ],
    m: [
      [-6, 10, -6, -10, 6, -1],
      [6, 10, 6, -10, -6, -1],
    ],
    l: [[-3, 10, -3, -10, 5, -4]],
    b: [[-4, 10, -4, -10, 5, -5, -4, 0, 5, 5, -4, 10]],
  };
  const rune = (name, x, y, k) => {
    const p = new Path2D();
    for (const l of RUNES[name])
      for (let i = 0; i < l.length; i += 2) p[i ? 'lineTo' : 'moveTo'](x + l[i] * k, y + l[i + 1] * k);
    return p;
  };
  /* solid: shapes with a bright edge. lines: only bright lines. fine: thin lines on top. bold: how thick the lines are */
  const SIGNS = {
    /* the falcon's wings */
    ragna() {
      const solid = [],
        fine = [];
      for (const s of [-1, 1]) {
        const one = (x, y, a, len, wide) => {
          const turn = s > 0 ? a : Math.PI - a;
          solid.push(feather(s * x, y, turn, len, s * wide));
          const q = at(s * x, y, turn);
          fine.push(line(q(len * 0.15, 0), q(len * 0.86, 0)));
        };
        for (let i = 0; i < 7; i++)
          one(38 + i * 1.5, -34 + i * 3, -1.36 + i * 0.3, [58, 66, 68, 64, 57, 49, 41][i], 9 - i * 0.4);
        for (let i = 0; i < 5; i++) one(34 - i * 7, -22 + i * 11, 0.72 + i * 0.16, 46 - i * 3, 8);
        for (let i = 0; i < 6; i++) one(42 - i * 7, -38 + i * 10, -0.4 + i * 0.22, 27, 6.5);
      }
      return { solid, fine };
    },
    /* Týr's open hand */
    bersi() {
      const palm = new Path2D();
      palm.moveTo(-30, 4);
      palm.quadraticCurveTo(0, -8, 30, 4);
      palm.quadraticCurveTo(34, 48, 18, 78);
      palm.lineTo(-18, 78);
      palm.quadraticCurveTo(-34, 48, -30, 4);
      return {
        solid: [
          bar(-22, 6, -1.76, 52, 15),
          bar(-7.5, 0, -1.62, 68, 16),
          bar(8, 0, -1.5, 65, 16),
          bar(22.5, 6, -1.36, 50, 14.5),
          bar(22, 50, -0.72, 48, 16),
          palm,
        ],
        fine: [
          line([-22, 18], [-6, 14], [12, 20], [26, 30]),
          line([-24, 32], [-4, 30], [14, 42]),
          line([-12, 72], [-4, 50], [10, 34]),
          line([-30, -22], [-18, -23]),
          line([-16, -33], [-3, -33]),
          line([6, -32], [19, -31]),
        ],
      };
    },
    /* a wave about to break */
    thyra() {
      const p = new Path2D();
      p.moveTo(-96, 62);
      p.bezierCurveTo(-70, 20, -62, -56, 6, -76);
      p.bezierCurveTo(48, -88, 84, -58, 80, -22);
      p.bezierCurveTo(72, -44, 50, -50, 34, -40);
      p.bezierCurveTo(12, -26, 18, 14, 48, 30);
      p.bezierCurveTo(66, 40, 84, 44, 96, 62);
      p.closePath();
      const curl = (x0, y0, a, b, d, e, x, y) => {
        const q = new Path2D();
        q.moveTo(x0, y0);
        q.bezierCurveTo(a, b, d, e, x, y);
        return q;
      };
      return {
        solid: [p, ball(80, -14, 5), ball(68, -30, 6), ball(90, 0, 3.4), ball(56, -40, 6), ball(74, 4, 2.6)],
        fine: [
          curl(-80, 58, -58, 14, -44, -44, 10, -62),
          curl(-58, 58, -42, 20, -26, -30, 18, -50),
          curl(-34, 58, -26, 28, -12, -8, 12, -30),
          curl(-8, 58, -8, 40, -4, 18, 8, 0),
          curl(20, 58, 18, 50, 16, 40, 22, 28),
        ],
      };
    },
    /* a flake of Skaði's snow */
    yrsa() {
      const lines = [];
      for (let i = 0; i < 6; i++) {
        const q = at(0, 0, (i / 6) * TAU - Math.PI / 2);
        lines.push(line(q(8, 0), q(90, 0)));
        for (const [x, l] of [
          [34, 22],
          [54, 20],
          [74, 11],
        ])
          lines.push(line(q(x + l * 0.6, -l * 0.8), q(x, 0), q(x + l * 0.6, l * 0.8)));
      }
      return { lines, bold: 6 };
    },
    /* Hel's moon: one half of it is dark */
    dagny() {
      const half = new Path2D();
      half.arc(0, 0, 72, Math.PI / 2, Math.PI * 1.5);
      half.bezierCurveTo(-16, -30, 16, 30, 0, 72);
      const lines = [ball(0, 0, 72), ball(0, 0, 88)],
        stars = [
          [30, -38, 5],
          [46, 2, 3.4],
          [26, 34, 4.4],
          [54, -24, 2.4],
          [36, 52, 2.4],
          [20, -8, 2.6],
        ].map(q => ball(...q));
      return { solid: [half, ...stars], lines, bold: 3 };
    },
    /* Thor's hammer, lifted, with the sparks still on it */
    jorunn() {
      const head = line([-62, -58], [-52, -70], [52, -70], [62, -58], [62, -30], [48, -18], [-48, -18], [-62, -30]);
      head.closePath();
      const bolt = s =>
        line([s * 64, -96], [s * 84, -62], [s * 72, -60], [s * 92, -20], [s * 78, -20], [s * 90, 22], [s * 76, 52]);
      return {
        solid: [bar(0, -14, Math.PI / 2, 88, 17), ball(0, 84, 11), head],
        lines: [bolt(-1), bolt(1)],
        bold: 4,
        fine: [
          line([-46, -58], [46, -58]),
          line([-46, -30], [46, -30]),
          line([-34, -44], [-22, -54], [-10, -44], [-22, -34], [-34, -44]),
          line([-12, -44], [0, -54], [12, -44], [0, -34], [-12, -44]),
          line([10, -44], [22, -54], [34, -44], [22, -34], [10, -44]),
          line([-7, 4], [7, 14]),
          line([-7, 22], [7, 32]),
          line([-7, 40], [7, 50]),
        ],
      };
    },
    /* the gable of a hall with its door open */
    hakon() {
      const roof = s => {
        const p = new Path2D();
        p.moveTo(s * 100, 14);
        p.lineTo(s * -16, -78);
        p.bezierCurveTo(s * -26, -88, s * -36, -84, s * -34, -74);
        p.bezierCurveTo(s * -44, -86, s * -32, -102, s * -14, -92);
        p.lineTo(s * 104, 2);
        p.closePath();
        return p;
      };
      const door = new Path2D();
      door.moveTo(-28, 78);
      door.lineTo(-28, 14);
      door.quadraticCurveTo(0, -22, 28, 14);
      door.lineTo(28, 78);
      door.closePath();
      return {
        solid: [
          roof(1),
          roof(-1),
          bar(-66, 0, Math.PI / 2, 78, 13),
          bar(66, 0, Math.PI / 2, 78, 13),
          bar(-70, 2, 0, 140, 9),
        ],
        lines: [door, line([-14, 78], [-14, 26]), line([0, 78], [0, 14]), line([14, 78], [14, 26])],
        bold: 4,
      };
    },
    /* an oak */
    skeggi() {
      const trunk = new Path2D();
      trunk.moveTo(-9, -10);
      trunk.bezierCurveTo(-8, 40, -14, 70, -46, 88);
      trunk.bezierCurveTo(-24, 86, -10, 84, 0, 78);
      trunk.bezierCurveTo(10, 84, 24, 86, 46, 88);
      trunk.bezierCurveTo(14, 70, 8, 40, 9, -10);
      trunk.closePath();
      const lobe = (x, y) => {
        const p = new Path2D();
        p.moveTo(x - 9, y + 4);
        p.quadraticCurveTo(x - 7, y - 7, x, y - 2);
        p.quadraticCurveTo(x + 8, y - 8, x + 9, y + 3);
        return p;
      };
      return {
        solid: [
          trunk,
          bar(-6, 22, -2.5, 46, 9),
          bar(6, 22, -0.64, 46, 9),
          ball(0, -56, 36),
          ball(-34, -40, 30),
          ball(34, -40, 30),
          ball(-58, -10, 25),
          ball(58, -10, 25),
          ball(-30, -4, 22),
          ball(30, -4, 22),
          ball(0, -24, 30),
        ],
        fine: [
          lobe(-52, -8),
          lobe(-36, -38),
          lobe(-10, -66),
          lobe(20, -58),
          lobe(42, -36),
          lobe(56, -8),
          lobe(0, -30),
          lobe(-24, -14),
          lobe(26, -12),
          line([-2, 20], [-5, 60]),
          line([4, 30], [4, 66]),
        ],
      };
    },
    /* a name in runes. He writes it so that somebody has */
    valgard: () => ({
      lines: [rune('n', -66, 8, 3), rune('a', -24, -46, 3), rune('f', 26, -44, 3), rune('n', 66, 8, 3)],
      bold: 9,
    }),
    /* a fire nobody can put out */
    eldrid() {
      const flame = (x, y, k) => {
        const p = new Path2D(),
          q = (u, v) => [x + u * k, y + v * k];
        p.moveTo(...q(0, 88));
        p.bezierCurveTo(...q(-58, 88), ...q(-74, 36), ...q(-46, 0));
        p.bezierCurveTo(...q(-44, 18), ...q(-34, 24), ...q(-26, 20));
        p.bezierCurveTo(...q(-38, -30), ...q(-6, -58), ...q(6, -96));
        p.bezierCurveTo(...q(16, -64), ...q(48, -36), ...q(40, -2));
        p.bezierCurveTo(...q(50, -6), ...q(54, -18), ...q(52, -28));
        p.bezierCurveTo(...q(80, 14), ...q(66, 88), ...q(0, 88));
        return p;
      };
      return { solid: [flame(0, 0, 1)], fine: [flame(0, 34, 0.6), flame(0, 60, 0.3)] };
    },
    /* the horn that wakes everybody */
    ingolf() {
      const p = new Path2D();
      p.moveTo(-84, 44);
      p.bezierCurveTo(-50, 74, 20, 62, 44, -8);
      p.lineTo(84, 14);
      p.bezierCurveTo(48, 100, -48, 96, -88, 52);
      p.closePath();
      const bell = new Path2D();
      bell.ellipse(64, 3, 23.5, 9, 0.5, 0, TAU);
      const lines = [];
      for (let i = 0; i < 6; i++) {
        const q = at(66, 0, -2.5 + i * 0.36);
        lines.push(line(q(24, 0), q(i % 2 ? 44 : 60, 0)));
      }
      return {
        solid: [p, bell],
        lines,
        bold: 6,
        fine: [
          line([20, 32], [48, 58]),
          line([8, 45], [30, 72]),
          line([-48, 58], [-54, 74]),
          line([-36, 62], [-40, 80]),
        ],
      };
    },
    /* the sun on the first morning */
    groa() {
      const solid = [],
        fine = [];
      for (let i = 0; i < 16; i++) {
        const a = (i / 16) * TAU,
          far = i % 2 ? 40 : 56,
          q = at(0, 0, a);
        solid.push(feather(...q(32, 0), a, far, i % 2 ? 8 : 11));
        fine.push(line(q(40, 0), q(32 + far * 0.7, 0)));
      }
      solid.push(ball(0, 0, 32));
      fine.push(ball(0, 0, 24));
      return { solid, fine };
    },
  };
  const sign = id =>
    keep(
      'sign' + id,
      240,
      240,
      c => {
        const [hue, core] = LIGHT[id],
          q = SIGNS[id]();
        let g = c.createRadialGradient(0, 0, 20, 0, 0, 118);
        g.addColorStop(0, `rgba(${DARK},.62)`);
        g.addColorStop(0.6, `rgba(${DARK},.34)`);
        g.addColorStop(1, `rgba(${DARK},0)`);
        c.fillStyle = g;
        c.fillRect(-120, -120, 240, 240);
        c.strokeStyle = c.shadowColor = `rgb(${hue})`;
        c.shadowBlur = 24;
        for (const [w, col] of [
          [9, hue],
          [5.5, core],
        ]) {
          c.strokeStyle = `rgb(${col})`;
          c.lineWidth = w;
          for (const p of q.solid || []) c.stroke(p);
          c.lineWidth = w - 5.5 + (q.bold || 0);
          for (const p of q.lines || []) c.stroke(p);
          c.shadowBlur = 0;
        }
        g = c.createLinearGradient(0, -90, 0, 90);
        g.addColorStop(0, `rgb(${core})`);
        g.addColorStop(0.5, `rgb(${hue})`);
        g.addColorStop(
          1,
          `rgb(${hue
            .split(',')
            .map(v => Math.round(v * 0.62))
            .join()})`,
        );
        c.fillStyle = g;
        for (const p of q.solid || []) c.fill(p);
        c.strokeStyle = `rgba(${core},.85)`;
        c.lineWidth = 2;
        for (const p of q.fine || []) c.stroke(p);
      },
      1.7,
    );
  /* the same small, and brighter */
  const badge = id =>
    keep(
      'badge' + id,
      120,
      120,
      c => {
        c.imageSmoothingQuality = 'high';
        put(c, sign(id), 0, 0, 120);
        c.globalCompositeOperation = 'lighter';
        c.globalAlpha = 0.4;
        put(c, sign(id), 0, 0, 120);
      },
      1.7,
    );
  /* the ring on the ground: two circles with runes between them, and the knot of the High Seat in the middle */
  const ring = id =>
    keep(
      'ring' + id,
      240,
      240,
      c => {
        const [hue, core] = LIGHT[id];
        const g = c.createRadialGradient(0, 0, 30, 0, 0, 118);
        g.addColorStop(0, `rgba(${hue},.5)`);
        g.addColorStop(0.75, `rgba(${DARK},.4)`);
        g.addColorStop(1, `rgba(${DARK},0)`);
        c.fillStyle = g;
        c.beginPath();
        c.arc(0, 0, 118, 0, TAU);
        c.fill();
        c.shadowColor = `rgb(${hue})`;
        c.shadowBlur = 14;
        c.strokeStyle = `rgb(${core})`;
        for (const [r, w] of [
          [106, 4],
          [97, 1.6],
          [66, 2.4],
        ]) {
          c.lineWidth = w;
          c.stroke(ball(0, 0, r));
        }
        c.lineWidth = 2.6;
        Object.keys(RUNES).forEach((name, i, all) => {
          c.save();
          c.rotate((i / all.length) * TAU);
          c.stroke(rune(name, 0, -81.5, 0.95));
          c.restore();
        });
        for (let i = 0; i < 8; i++) {
          c.save();
          c.rotate((i / 8) * TAU);
          c.beginPath();
          c.ellipse(0, -30, 15, 29, 0, 0, TAU);
          c.stroke();
          c.restore();
        }
      },
      1.4,
    );

  /* a column of light, brightest at the ground */
  const beam = hue =>
    keep(
      'beam' + hue,
      100,
      200,
      c => {
        const g = c.createLinearGradient(-50, 0, 50, 0);
        for (const [x, a] of [
          [0, 0],
          [0.2, 0.18],
          [0.38, 0.62],
          [0.5, 0.8],
          [0.62, 0.62],
          [0.8, 0.18],
          [1, 0],
        ])
          g.addColorStop(x, `rgba(${hue},${a})`);
        c.fillStyle = g;
        c.fillRect(-50, -100, 100, 200);
        const up = c.createLinearGradient(0, -100, 0, 100);
        up.addColorStop(0, 'rgba(0,0,0,0)');
        up.addColorStop(0.55, 'rgba(0,0,0,.5)');
        up.addColorStop(0.93, 'rgba(0,0,0,1)');
        up.addColorStop(1, 'rgba(0,0,0,0)');
        c.globalCompositeOperation = 'destination-in';
        c.fillStyle = up;
        c.fillRect(-50, -100, 100, 200);
      },
      0.6,
    );
  /* small things that fly: a falcon's feather, an oak leaf, a petal */
  const plume = keep.bind(null, 'plume', 48, 20, c => {
    const g = c.createLinearGradient(-22, 0, 22, 0);
    g.addColorStop(0, '#fff3cf');
    g.addColorStop(0.45, '#f3a04a');
    g.addColorStop(1, '#a83c20');
    c.fillStyle = g;
    c.strokeStyle = '#5a1c1c';
    c.lineWidth = 1.6;
    const p = feather(-22, 0, 0, 44, 8);
    c.stroke(p);
    c.fill(p);
    c.strokeStyle = 'rgba(255,248,224,.9)';
    c.lineWidth = 1.2;
    c.stroke(line([-22, 0], [18, 0]));
  });
  const leaf = keep.bind(null, 'leaf', 36, 24, c => {
    const p = new Path2D();
    p.moveTo(-15, 0);
    for (const s of [-1, 1]) {
      const b = [
        [-10, 7, -7, 4],
        [-3, 11, 1, 5],
        [6, 11, 8, 4],
        [14, 6, 15, 0],
      ];
      if (s > 0) for (const [x, y, u, v] of b) p.quadraticCurveTo(x, -y, u, -v);
      else {
        p.quadraticCurveTo(14, 6, 8, 4);
        p.quadraticCurveTo(6, 11, 1, 5);
        p.quadraticCurveTo(-3, 11, -7, 4);
        p.quadraticCurveTo(-10, 7, -15, 0);
      }
    }
    c.strokeStyle = '#27401f';
    c.lineWidth = 2;
    c.stroke(p);
    const g = c.createLinearGradient(-15, 0, 15, 0);
    g.addColorStop(0, '#5f9a3e');
    g.addColorStop(1, '#e8d45c');
    c.fillStyle = g;
    c.fill(p);
    c.strokeStyle = 'rgba(255,255,220,.8)';
    c.lineWidth = 1;
    c.stroke(line([-15, 0], [11, 0]));
  });
  const petal = keep.bind(null, 'petal', 24, 14, c => {
    const p = feather(-10, 0, 0, 20, 5.5),
      g = c.createLinearGradient(-10, 0, 10, 0);
    g.addColorStop(0, '#ffb62e');
    g.addColorStop(1, '#fffbd8');
    c.strokeStyle = 'rgba(150,84,10,.8)';
    c.lineWidth = 1.4;
    c.stroke(p);
    c.fillStyle = g;
    c.fill(p);
  });
  const fly = (c, v, x, y, w, turn) => {
    c.save();
    c.translate(x, y);
    c.rotate(turn);
    put(c, v, 0, 0, w);
    c.restore();
  };

  /* the way of an axe that goes right round, brightest at the blade, which is where the picture's right side is */
  const swing = () =>
    keep('swing', 280, 280, c => {
      const [hue, core] = LIGHT.skeggi;
      c.lineCap = 'butt';
      for (const [r, wide, col, a] of [
        [98, 40, hue, 0.075],
        [104, 22, hue, 0.09],
        [112, 9, core, 0.13],
      ])
        for (let i = 0; i < 26; i++) {
          const p = i / 26;
          c.strokeStyle = `rgba(${col},${a})`;
          c.lineWidth = wide * (0.25 + 0.75 * p);
          c.beginPath();
          c.arc(0, 0, r, -4.4 * (1 - p) ** 1.2, 0);
          c.stroke();
        }
    });
  const FLAT = 0.66; // how much lower than wide a circle on the ground looks
  /* a circle of light running over the ground */
  const wave = (c, x, y, r, [hue, core], wide, a) => {
    if (r <= 0 || a <= 0) return;
    for (const [w, col, b] of [
      [wide, hue, 0.5],
      [wide * 0.42, hue, 0.95],
      [wide * 0.16, core, 1],
    ]) {
      c.strokeStyle = `rgba(${col},${a * b})`;
      c.lineWidth = w;
      c.beginPath();
      c.ellipse(x, y, r, r * FLAT, 0, 0, TAU);
      c.stroke();
    }
  };
  /* a dome of light, 58 to either side and 126 high, its foot in the middle of the picture's lower part */
  const dome = (hue, core) =>
    keep(
      'dome' + hue,
      128,
      160,
      c => {
        const g = c.createRadialGradient(0, 3, 20, 0, 3, 91);
        g.addColorStop(0, `rgba(${hue},0)`);
        g.addColorStop(0.62, `rgba(${hue},.1)`);
        g.addColorStop(1, `rgba(${hue},.55)`);
        c.fillStyle = g;
        c.beginPath();
        c.ellipse(0, 56, 58, 126, 0, Math.PI, TAU);
        c.ellipse(0, 56, 58, 19.7, 0, 0, Math.PI);
        c.fill();
        for (const [lw, col, b] of [
          [4.4, hue, 0.5],
          [1.6, core, 0.95],
        ]) {
          c.strokeStyle = `rgba(${col},${b})`;
          c.lineWidth = lw;
          c.stroke();
        }
      },
      2,
    );
  /* how large things are where a figure stands */
  const size = f => f.s * V.fig;
  const friends = s => [...s.figs.values()].filter(f => !f.side && f.u && !f.u.dead);
  /* a friend gets something from an Oath: its sign lights up small behind them. on: it lights up over them instead, for whoever is struck */
  const gift = (s, f, id, on, wait = 0) => s.gifts.push({ f, id, on, t: -wait });

  /* what comes of an Oath, the moment it does */
  const LAND = {
    ragna(s, f) {
      s.add('choosing', f.x, f.y, 1.15, { f });
      for (const x of friends(s)) if (x !== f) gift(s, x, 'ragna', false, 0.12);
    },
    bersi(s, f) {
      s.add('wave', f.x, f.y, 0.6, { id: 'bersi', r: 118 * size(f), wide: 12 });
      for (const x of friends(s))
        if (x !== f && Math.abs(x.u.c - f.u.c) <= 1 && Math.abs(x.u.r - f.u.r) <= 1) gift(s, x, 'bersi', false, 0.1);
    },
    hakon(s, f) {
      s.add('wave', f.x, f.y - 30 * size(f), 0.5, { id: 'hakon', r: 130 * size(f), wide: 10 });
    },
    ingolf(s, f) {
      s.add('call', f.x, f.y, 1.4, { f });
      for (const x of friends(s))
        if (x !== f) gift(s, x, 'ingolf', false, 0.1 + Math.hypot(x.x - f.x, x.y - f.y) / 520);
    },
    groa(s, f) {
      s.add('dawn', f.x, f.y, 1.5, { f, all: friends(s) });
      for (const x of friends(s)) if (x !== f) gift(s, x, 'groa', false, 0.1 + Math.hypot(x.x - f.x, x.y - f.y) / 520);
    },
  };

  const FLOOR = {
    wave(s, c, q, k, out) {
      wave(c, q.x, q.y, q.r * (0.25 + 0.75 * (1 - out ** 2.4)), LIGHT[q.id], q.wide * out + 2, out);
    },
    /* the horn is heard over the whole board */
    call(s, c, q) {
      for (let i = 0; i < 4; i++) {
        const k = clamp((q.t - i * 0.16) / 0.85, 0, 1);
        if (k > 0 && k < 1) wave(c, q.x, q.y, 430 * k ** 0.8, LIGHT.ingolf, 20 * (1 - k) + 5, (1 - k) ** 0.8);
      }
    },
    /* the sea comes with the net */
    spray(s, c, q, k, out) {
      wave(c, q.x, q.y, 150 * q.k * (1 - out ** 2.4), LIGHT.thyra, 18 * out + 2, out);
    },
    /* it gets light, from her feet outwards */
    dawn(s, c, q, k, out) {
      const r = 330 * (1 - out ** 2.6);
      c.save();
      c.translate(q.x, q.y);
      c.scale(1, FLAT);
      c.globalAlpha = S(Math.min(1, k * 1.15) * Math.PI) * 0.8;
      put(c, glow(LIGHT.groa[0]), 0, 0, r * 2);
      c.restore();
      wave(c, q.x, q.y, r, LIGHT.groa, 16 * out + 3, out);
    },
  };

  const EFFECTS = {
    /* feathers fly off the falcon cloak, and everybody within two squares looks at her */
    choosing(s, c, q, k, out) {
      const K = size(q.f),
        far = 1 - out ** 2.4;
      wave(c, q.x, q.y, 188 * K * far, LIGHT.ragna, 14 * out + 2, out);
      for (let i = 0; i < 18; i++) {
        const a = (i / 18) * TAU + 0.2,
          r = (i % 3 ? 170 : 116) * K * far,
          x = q.x + C(a) * r,
          y = q.y - 46 * K + S(a) * r * FLAT - S(Math.min(1, k * 1.25) * Math.PI) * 40 * K + k * k * 44 * K;
        c.globalAlpha = Math.min(1, out * 2.2);
        fly(c, plume(), x, y, (i % 2 ? 40 : 30) * K, Math.atan2(S(a) * FLAT, C(a)) + (i % 2 ? 2.6 : -2.2) * k * k);
      }
    },
    /* what grows warm grows: petals rise all over the band */
    dawn(s, c, q, k, out) {
      for (const [n, f] of q.all.entries())
        for (let i = 0; i < 5; i++) {
          const p = clamp((q.t - 0.12 - i * 0.07 - n * 0.03) / 0.95, 0, 1),
            a = i * 2.4 + n;
          if (p <= 0 || p >= 1) continue;
          c.globalAlpha = S(p * Math.PI) ** 0.6;
          fly(
            c,
            petal(),
            f.x + C(a + p * 2.4) * (16 + 14 * p) * size(f),
            f.y - (4 + p * 108) * size(f),
            15 * size(f),
            a + p * 5,
          );
        }
    },
    spray(s, c, q, k, out) {
      for (let i = 0; i < 20; i++) {
        const a = (i / 20) * TAU,
          d = (58 + 74 * k * (0.7 + 0.3 * (i % 3))) * q.k,
          r = (5.6 - (i % 3) * 1.3) * q.k * (1 - k * 0.5),
          x = q.x + C(a) * d,
          y = q.y + S(a) * d * FLAT - S(k * Math.PI) * (36 + 30 * (i % 2)) * q.k;
        c.globalAlpha = Math.min(1, out * 2);
        c.fillStyle = 'rgba(18,84,92,.8)';
        c.beginPath();
        c.arc(x, y, r + 1.3, 0, TAU);
        c.fill();
        c.fillStyle = `rgb(${LIGHT.thyra[i % 2]})`;
        c.beginPath();
        c.arc(x, y, r, 0, TAU);
        c.fill();
      }
    },
    /* lightning */
    bolt(s, c, q, k, out) {
      const K = size(q.f),
        steady = s.calm || q.t < 0.1,
        a = steady ? out : out * (0.55 + 0.45 * S(q.t * 90)),
        seed = Math.floor(q.x) + (steady ? 0 : Math.floor(q.t / 0.09)),
        [hue, core] = LIGHT.jorunn;
      c.globalCompositeOperation = 'lighter';
      c.globalAlpha = out ** 1.5;
      put(c, glow(hue), q.x, q.y - 20 * K, 270 * K, 190 * K);
      c.globalAlpha = 1;
      const top = -30,
        n = 9,
        pts = [];
      for (let i = 0; i <= n; i++) {
        const p = i / n;
        pts.push([
          lerp(q.x + 46, q.x, p) + (i && i < n ? (R.rnd(seed, i) - 0.5) * 54 : 0),
          lerp(top, q.y - 6, p) + (i && i < n ? (R.rnd(seed, i + 20) - 0.5) * 22 : 0),
        ]);
      }
      const arms = [3, 5, 7].map(i => {
        const s0 = R.rnd(seed, i + 40) < 0.5 ? -1 : 1,
          [x, y] = pts[i];
        return [
          [x, y],
          [x + s0 * 26, y + 24],
          [x + s0 * 34, y + 52],
          [x + s0 * 62, y + 78],
        ];
      });
      for (const [w, col, b] of [
        [20, hue, 0.35],
        [8, hue, 0.9],
        [3.2, core, 1],
      ]) {
        c.strokeStyle = `rgba(${col},${a * b})`;
        c.lineWidth = w;
        c.stroke(line(...pts));
        c.lineWidth = w * 0.5;
        for (const arm of arms) c.stroke(line(...arm));
      }
      c.globalCompositeOperation = 'source-over';
      wave(c, q.x, q.y, 128 * K * (1 - out ** 2.6), LIGHT.jorunn, 14 * out + 2, out);
      c.strokeStyle = `rgba(${core},${out})`;
      c.lineWidth = 2.4;
      for (let i = 0; i < 12; i++) {
        const b = (i / 12) * TAU + 0.3,
          r0 = 40 + 120 * k,
          r1 = r0 + 26 * out;
        c.stroke(
          line(
            [q.x + C(b) * r0 * K, q.y - 10 * K + S(b) * r0 * K * FLAT],
            [q.x + C(b) * r1 * K, q.y - 10 * K + S(b) * r1 * K * FLAT],
          ),
        );
      }
    },
    /* the axe goes right round, and leaves fly */
    felling(s, c, q, k, out) {
      const K = size(q.f),
        [hue, core] = LIGHT.skeggi,
        head = -0.6 + TAU * 1.12 * (1 - (1 - Math.min(1, k * 1.7)) ** 2),
        y = q.y - 26 * K,
        fade = Math.min(1, out * 1.9);
      wave(c, q.x, q.y, 126 * K * (1 - out ** 2.4), LIGHT.skeggi, 10 * out + 2, out * 0.8);
      c.save();
      c.globalAlpha = fade;
      c.translate(q.x, y);
      c.scale(K, K * FLAT);
      c.rotate(head);
      put(c, swing(), 0, 0, 280);
      c.restore();
      const far = 1 - out ** 2;
      for (let i = 0; i < 14; i++) {
        const a = (i / 14) * TAU + (i % 3) * 0.3,
          d = (60 + 96 * far * (0.7 + 0.3 * (i % 4))) * K;
        c.globalAlpha = Math.min(1, k * 9, out * 2.4);
        fly(
          c,
          leaf(),
          q.x + C(a + far * 0.9) * d,
          y + S(a + far * 0.9) * d * FLAT - S(k * Math.PI) * 34 * K,
          (i % 2 ? 24 : 18) * K,
          a * 3 + k * 7,
        );
      }
    },
    /* ice splinters where the arrow went in */
    shards(s, c, q, k, out) {
      const K = q.big,
        [hue, core] = LIGHT.yrsa,
        [x, y] = s.chest(q.f),
        far = 1 - out ** 3;
      c.globalCompositeOperation = 'lighter';
      c.globalAlpha = out ** 1.4 * 0.9;
      put(c, glow(hue), x, y, 190 * K);
      c.globalCompositeOperation = 'source-over';
      c.translate(x, y);
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * TAU + 0.25 + (i % 3) * 0.12,
          l = (i % 2 ? 62 : 44) * K * far,
          d = 12 * K + 30 * K * far * k;
        c.save();
        c.rotate(a);
        c.globalAlpha = Math.min(1, out * 2);
        c.beginPath();
        c.moveTo(d, 0);
        c.lineTo(d + l * 0.3, -5.5 * K);
        c.lineTo(d + l, 0);
        c.lineTo(d + l * 0.3, 5.5 * K);
        c.closePath();
        c.strokeStyle = 'rgba(24,60,92,.75)';
        c.lineWidth = 2.6;
        c.stroke();
        c.fillStyle = `rgb(${hue})`;
        c.fill();
        c.beginPath();
        c.moveTo(d, 0);
        c.lineTo(d + l * 0.3, -5.5 * K);
        c.lineTo(d + l, 0);
        c.fillStyle = `rgb(${core})`;
        c.fill();
        c.restore();
      }
    },
    /* life goes out of one, past her lantern, into another */
    breath(s, c, q, k) {
      const [ax, ay] = s.chest(q.a),
        [mx, my] = s.chest(q.m, 74),
        [bx, by] = s.chest(q.b),
        [hue, core] = LIGHT.dagny,
        way = (p, side) => {
          const one = p < 0.5,
            h = one ? p * 2 : p * 2 - 1,
            [x0, y0, x1, y1] = one ? [ax, ay, mx, my] : [mx, my, bx, by],
            bend = S(h * Math.PI) * side * (one ? 46 : -46) + S(p * 19 + q.t * 9) * 5 * S(p * Math.PI);
          return [lerp(x0, x1, ease(h)) + bend, lerp(y0, y1, h)];
        },
        head = ease(clamp(k * 1.5, 0, 1)),
        tail = ease(clamp(k * 1.5 - 0.5, 0, 1));
      c.globalCompositeOperation = 'lighter';
      for (const [side, thick] of [
        [1, 1],
        [0.35, 0.7],
        [-0.6, 0.55],
      ])
        for (let i = 0; i < 26; i++) {
          const p = lerp(tail, head, i / 25),
            near = i / 25, // brightest in front
            [x, y] = way(p, side);
          c.globalAlpha = 0.16 + 0.5 * near ** 2;
          put(c, glow(i % 5 ? hue : core), x, y, (13 + 21 * near) * thick);
        }
      const [x, y] = way(head, 1);
      c.globalAlpha = head < 1 ? 1 : 0;
      put(c, glow(core), x, y, 44);
    },
    /* the barrel goes up */
    blast(s, c, q, k, out) {
      const K = q.big,
        far = 1 - out ** 3;
      wave(c, q.x, q.y, 168 * K * far, LIGHT.eldrid, 22 * out + 2, out);
      for (let i = 0; i < 9; i++) {
        const a = (i / 9) * TAU,
          p = clamp(k * 1.25 - (i % 3) * 0.06, 0, 1),
          d = (26 + 58 * (1 - (1 - p) ** 2)) * K,
          x = q.x + C(a) * d,
          y = q.y - (16 + 74 * p * (0.6 + 0.4 * (i % 2))) * K + S(a) * d * 0.5,
          r = (104 + 34 * (i % 3)) * K * (0.45 + 0.55 * p);
        c.globalAlpha = clamp(1.7 * (1 - p), 0, 1) * 0.34;
        put(c, glow('64,26,40'), x, y - 14 * K, r * 1.15);
        c.globalCompositeOperation = 'lighter';
        c.globalAlpha = 0.62 * (1 - p) ** 1.2;
        put(c, glow(p < 0.22 ? '255,190,90' : '255,104,30'), x, y, r * 0.95);
        c.globalCompositeOperation = 'source-over';
      }
      c.globalCompositeOperation = 'lighter';
      c.globalAlpha = Math.max(0, 1 - k * 4) * 0.9;
      put(c, glow('255,226,160'), q.x, q.y - 26 * K, 250 * K);
    },
    /* somebody who had fallen gets up in the light */
    raised(s, c, q, k, out) {
      const K = size(q.f);
      c.globalCompositeOperation = 'lighter';
      c.globalAlpha = Math.min(1, k * 8) * out;
      c.drawImage(beam(LIGHT.ingolf[0]), q.x - 70 * K, q.y - 268 * K, 140 * K, 290 * K);
      put(c, glow(LIGHT.ingolf[1]), q.x, q.y - 8 * K, 170 * K, 80 * K);
    },
    /* a name goes from the one who had it onto his arm */
    written(s, c, q, k) {
      const [ax, ay] = s.chest(q.a, 80),
        [bx, by] = s.chest(q.b),
        p = ease(clamp((k - 0.15) / 0.85, 0, 1));
      c.globalAlpha = Math.min(1, k * 8, (1 - k) * 5);
      put(c, sign('valgard'), lerp(ax, bx, p), lerp(ay, by, p) - S(p * Math.PI) * 60, lerp(130, 40, p));
    },
  };

  /* Rán's net comes down from above and hangs over whoever stands there, for as long as it holds them. fall: how far down it is, 0 to 1 */
  const net = (c, q, fall, box) => {
    const N = 8,
      drop = (1 - fall * fall) * 190,
      k = kAt(q.c + 1) * V.fig,
      wide = 0.55 + 0.45 * ease(fall),
      spot = (u, v) => {
        const a = 2 * u - 1,
          b = 2 * v - 1,
          x = a * (1 - 0.2 * (1 - b * b)) * wide, // the weights are at the corners, so the edges between them draw in
          z = b * (1 - 0.2 * (1 - a * a)) * wide,
          h = 100 * k * (Math.max(0, 1 - a * a) * Math.max(0, 1 - b * b)) ** 0.5;
        return [xAt(q.r - 1.5 + x * 1.32, q.c + 1 + z), yAt(q.c + 1 + z) - h - drop];
      },
      mesh = new Path2D(),
      edge = new Path2D(),
      rim = [];
    // only asked how large it is: left, top, width and height
    if (box) {
      const at = [
          [0, 0],
          [1, 0],
          [0, 1],
          [1, 1],
          [0.5, 0.5],
        ].map(p => spot(...p)),
        side = i => at.map(p => p[i]),
        [l, t] = [0, 1].map(i => Math.min(...side(i)) - 12);
      return [l, t, Math.max(...side(0)) + 12 - l, Math.max(...side(1)) + 14 - t];
    }
    // two sets of slanting ropes, so that the holes are diamonds
    for (let i = 1 - N; i < N; i++)
      for (const way of [1, -1]) {
        let on = false;
        for (let j = 0; j <= N * 2; j++) {
          const u = j / (N * 2),
            v = way > 0 ? u + i / N : 1 - u + i / N;
          if (v < 0 || v > 1) continue;
          mesh[on ? 'lineTo' : 'moveTo'](...spot(u, v));
          on = true;
        }
      }
    for (let i = 0; i < 4 * N; i++) {
      const p = (i % N) / N,
        [u, v] = [
          [p, 0],
          [1, p],
          [1 - p, 1],
          [0, 1 - p],
        ][Math.floor(i / N)];
      rim.push(spot(u, v));
      edge[i ? 'lineTo' : 'moveTo'](...rim[i]);
    }
    edge.closePath();
    c.lineJoin = 'round';
    for (const [w, col] of [
      [3, 'rgba(20,46,52,.6)'],
      [1.3, '#f4ecd6'],
    ]) {
      c.strokeStyle = col;
      c.lineWidth = w;
      c.stroke(mesh);
      c.lineWidth = w * 1.8;
      c.stroke(edge);
    }
    rim.forEach(([x, y], i) => {
      if (i % 2) return;
      c.fillStyle = '#28343a';
      c.beginPath();
      c.arc(x, y + 2, 5.6 * k, 0, TAU);
      c.fill();
      c.fillStyle = '#a9babd';
      c.beginPath();
      c.arc(x - 1.5 * k, y + 0.4, 2.2 * k, 0, TAU);
      c.fill();
    });
  };
  /* once it is down it is drawn as one picture, which only sways while they pull at it */
  const hang = (s, c, q) => {
    start(c);
    c.globalAlpha = clamp((q.life - q.t) / 0.3, 0, 1);
    const fall = clamp(q.t / 0.26, 0, 1),
      key = V.top + ' ' + V.bot + ' ' + s.dpr * s.scale;
    if (fall < 1) net(c, q, fall);
    else {
      if (q.key !== key) {
        const k = s.dpr * s.scale,
          v = document.createElement('canvas'),
          at = v.getContext('2d');
        q.key = key;
        q.box = net(at, q, 1, true);
        v.width = q.box[2] * k;
        v.height = q.box[3] * k;
        at.scale(k, k);
        at.translate(-q.box[0], -q.box[1]);
        net(at, q, 1);
        q.picture = v;
      }
      const foot = yAt(q.c + 0.6),
        sway = S(q.t * 13) * 0.035 * Math.max(0, 1 - (q.t - 0.26) * 0.8);
      if (sway) c.transform(1, 0, sway, 1, -sway * foot, 0);
      c.drawImage(q.picture, ...q.box);
    }
    c.restore();
  };

  LF.vows = {
    LIGHT,
    LOW: Object.keys(EFFECTS).filter(k => k !== 'written'),
    sign,
    reset(s) {
      s.vows = [];
      s.gifts = [];
      s.toKeep = [...new Set(s.battle.units.map(u => u.id))]
        .filter(id => LIGHT[id])
        .flatMap(id => [
          () => sign(id),
          () => badge(id),
          () => ring(id),
          () => beam(LIGHT[id][0]),
          () => LIGHT[id].forEach(glow),
          () => ({ skeggi: swing, ragna: plume, groa: petal })[id]?.(),
        ]);
    },
    /* somebody begins an Oath. The large sign shows for one at a time. Gives back whether it is theirs */
    begin(s, f) {
      const large = !s.vows.some(q => q.large && q.t < 0.75);
      s.vows.push({ f, id: f.id, act: f.u.act, t: 0, large });
      return large;
    },
    update(s, dt) {
      s.toKeep.shift()?.(); // one picture at a time, long before it is needed
      for (const q of s.vows) {
        q.t += dt;
        const u = q.f.u;
        if (q.landed || !q.act || s.tau < q.act.hit) continue;
        q.landed = true;
        if (!u.dead && (u.act === q.act || s.tau > q.act.end)) LAND[q.id]?.(s, q.f);
      }
      for (const q of s.gifts) q.t += dt;
      if (s.mode !== 'fight') for (const q of s.fx) if (q.kind === 'net') q.life = Math.min(q.life, q.t + 0.3);
      s.vows = s.vows.filter(q => q.t < 1.4);
      s.gifts = s.gifts.filter(q => q.t < 0.9);
    },
    /* what an Oath did, told by the fight. true: it has been drawn */
    event(s, e) {
      const a = e.u !== undefined && s.fig(e.u),
        b = e.v !== undefined && s.fig(e.v),
        soon = t => (t - e.t) / 10 / Math.max(1, s.speed || 1); // the fight's clock in real seconds
      switch (e.k) {
        case 'net': {
          const till = Math.max(...s.battle.units.map(u => u.netTill || 0));
          s.add('net', 0, 0, Math.max(1, soon(till)) + 0.3, { c: e.c, r: e.r });
          s.add('spray', xAt(e.r - 1.5, e.c + 1), yAt(e.c + 1), 0.7, { t: -0.2, k: kAt(e.c + 1) * V.fig });
          break;
        }
        case 'slam':
          if (a?.id === 'jorunn') s.add('bolt', a.x, a.y, 0.62, { f: a });
          else if (a?.id === 'skeggi') s.add('felling', a.x, a.y, 0.62, { f: a });
          break;
        case 'shot':
          if (e.kind !== 'price' || !b) break;
          s.add('shards', 0, 0, 0.6, { t: -soon(e.at), f: b, big: size(b) * Math.min(1.5, b.k) });
          gift(s, b, 'yrsa', true, soon(e.at));
          break;
        case 'drain':
          s.drained = { a: b, m: a };
          break;
        case 'heal':
          if (!s.drained || e.bond) break;
          s.add('breath', 0, 0, 0.95, { ...s.drained, b });
          s.drained = null;
          gift(s, b, 'dagny', false, 0.42);
          break;
        case 'write':
          if (b) gift(s, b, 'valgard', true);
          break;
        case 'name':
          if (a && b) s.add('written', 0, 0, 0.7, { a: b, b: a });
          break;
        case 'woken':
          if (b) s.add('raised', b.x, b.y, 1.1, { f: b });
          break;
        case 'blaze': {
          const mid = i => e.cells.reduce((n, q) => n + q[i], 0) / e.cells.length,
            Z = mid(0) + 0.5,
            x = xAt(mid(1) - 2, Z),
            y = yAt(Z);
          s.add('blast', x, y, 0.95, { big: kAt(Z) * V.fig });
          for (let i = 0; i < 14; i++) {
            const n = Math.random() * TAU;
            s.add('cinder', x, y - 30, 0.8 + Math.random() * 0.6, {
              vx: C(n) * (50 + Math.random() * 90),
              vy: -60 - Math.random() * 120,
              r: 2 + Math.random() * 2.6,
            });
          }
          s.shakeT = Math.max(s.shakeT, 0.35);
        }
      }
    },
    /* a shell of light round whoever has pledged themselves. The strongest one is Bersi's, and it reaches over his neighbours */
    shell(s, c, f) {
      const u = f.u,
        K = size(f),
        [hue, core] = LIGHT[f.id] || LIGHT.bersi,
        a = clamp((Math.max(u.pledge, u.toughTill) - s.tau) / 5, 0, 1) * (0.86 + 0.14 * S(s.now * 5)),
        wide = u.pledge > s.tau ? 1 : 0.76,
        y = f.y + 3 * K;
      start(c);
      c.globalAlpha = a;
      put(c, dome(hue, core), f.x, y - 56 * K, 128 * K * wide, 160 * K);
      // light runs over it
      const p = (s.now * 0.7 + f.seed * 0.3) % 1.6;
      if (p < 1) {
        c.globalAlpha = 0.8 * a * S(p * Math.PI);
        c.strokeStyle = `rgb(${core})`;
        c.lineWidth = 3;
        c.beginPath();
        c.ellipse(f.x, y, 50 * wide * K, 113 * K, 0, Math.PI * (1.12 + 0.6 * p), Math.PI * (1.26 + 0.6 * p));
        c.stroke();
      }
      c.restore();
    },
    /* whoever strikes faster has streaks of light going up beside them */
    haste(s, c, f) {
      const K = size(f),
        a = clamp((f.u.hasteTill - s.tau) / 5, 0, 1);
      start(c);
      c.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 5; i++) {
        const p = (s.now * (1.5 + i * 0.13) + f.seed * 0.31 + i * 0.37) % 1;
        c.globalAlpha = a * S(p * Math.PI) * 0.9;
        put(c, glow('255,168,72'), f.x + [-21, 20, -12, 14, 25][i] * K, f.y - (14 + p * 84) * K, 7 * K, 40 * K);
      }
      c.restore();
    },
    /* what stands among the figures: [how far up the board, draw] */
    standing(s, all, c) {
      for (const q of s.fx) if (q.kind === 'net') all.push([q.c + 0.06, () => hang(s, c, q)]);
    },
    /* what Yrsa's own arrow draws behind it. c already lies along the way it flies */
    trail(c) {
      const [hue, core] = LIGHT.yrsa;
      start(c);
      c.globalCompositeOperation = 'lighter';
      put(c, glow(hue), -46, 0, 150, 34);
      put(c, glow(core), -26, 0, 96, 12);
      put(c, glow(core), 2, 0, 34);
      c.restore();
    },
    /* on the ground, before anybody stands on it */
    floor(s, c) {
      for (const q of s.vows) {
        const f = q.f,
          k = ease(clamp(q.t / 0.2, 0, 1)),
          K = size(f);
        start(c);
        c.globalAlpha = k * clamp((1.35 - q.t) / 0.45, 0, 1);
        c.translate(f.x, f.y);
        c.scale(K, K * FLAT);
        c.rotate(s.calm ? 0 : q.t * 1.2);
        put(c, ring(q.id), 0, 0, 158 * (0.4 + 0.6 * k));
        c.restore();
      }
      for (const q of s.fx)
        if (FLOOR[q.kind] && q.t >= 0) {
          start(c);
          FLOOR[q.kind](s, c, q, q.t / q.life, 1 - q.t / q.life);
          c.restore();
        }
      // tar burns on the ground as well as over it
      if (s.mode === 'fight')
        for (const q of s.battle.fires || [])
          for (const [k, l] of q.cells) {
            const z = kAt(k + 0.5),
              x = xAt(l - 2, k + 0.5),
              y = yAt(k + 0.45),
              a = clamp((q.till - s.tau) / 6, 0, 1) * clamp((s.tau - q.from) / 2, 0, 1);
            start(c);
            c.globalAlpha = 0.5 * a;
            put(c, glow('46,14,22'), x, y, 104 * z, 70 * z);
            c.globalCompositeOperation = 'lighter';
            c.globalAlpha = (0.62 + 0.14 * S(s.now * 9 + k * 2 + l * 3)) * a;
            put(c, glow(LIGHT.eldrid[0]), x, y, 112 * z, 78 * z);
            c.restore();
          }
    },
    /* behind a figure: the light and the sign of whoever is at it, and the small signs of what friends have been given */
    behind(s, c, f) {
      const K = size(f);
      for (const q of s.vows) {
        if (q.f !== f) continue;
        const [hue] = LIGHT[q.id],
          a = S(clamp(q.t / 0.9, 0, 1) ** 0.7 * Math.PI);
        start(c);
        c.globalCompositeOperation = 'lighter';
        c.globalAlpha = a * 0.75;
        c.drawImage(beam(hue), f.x - 50 * K, f.y - 190 * K, 100 * K, 200 * K);
        if (q.large) {
          const p = clamp(q.t / 0.22, 0, 1),
            pop = s.calm ? 1 : 1 + 0.16 * S(p * Math.PI) - 0.45 * (1 - p) ** 2,
            out = clamp((1.25 - q.t) / 0.4, 0, 1),
            w = 206 * K * pop * (1 + 0.12 * (1 - out)),
            x = clamp(f.x, 84 * K, W - 84 * K),
            y = f.y - f.lift - ((HIGH[q.id] || 132) + 10 * q.t) * K;
          c.globalCompositeOperation = 'source-over';
          c.globalAlpha = 0.94 * p * out;
          put(c, sign(q.id), x, y, w);
          const flash = 1 - Math.abs(q.t - 0.5) * 5;
          if (flash > 0) {
            c.globalCompositeOperation = 'lighter';
            c.globalAlpha = 0.5 * flash;
            put(c, sign(q.id), x, y, w * 1.03);
          }
        }
        c.restore();
      }
      for (const q of s.gifts) if (q.f === f && !q.on) this.gift(s, c, q, 1);
    },
    /* one small sign, for a second */
    gift(s, c, q, over) {
      if (q.t < 0) return;
      const f = q.f,
        K = size(f) * (q.on ? Math.min(1.5, f.k) : 1),
        k = q.t / 0.9,
        w = (q.on ? 112 + 70 * k : 104 * (0.6 + 0.4 * Math.min(1, k * 5)) + 10 * k) * K,
        [x, y] = s.chest(f, q.on ? 52 : 66);
      start(c);
      c.globalAlpha = Math.min(1, k * 7, (1 - k) * 2.4) * over;
      put(c, badge(q.id), x, y, w);
      c.restore();
    },
    /* in front of a figure: sparks of the same light going up */
    front(s, c, f) {
      const K = size(f);
      for (const q of s.vows) {
        if (q.f !== f) continue;
        const [hue, core] = LIGHT[q.id];
        start(c);
        c.globalCompositeOperation = 'lighter';
        for (let i = 0; i < 12; i++) {
          const p = (q.t * (0.9 + (i % 4) * 0.22) + i * 0.137) % 1,
            a = i * 2.399 + q.t * 1.6,
            r = (24 + (i % 3) * 13) * K;
          c.globalAlpha = S(p * Math.PI) * clamp((1.3 - q.t) / 0.4, 0, 1) * clamp(q.t / 0.1, 0, 1);
          put(c, glow(i % 3 ? hue : core), f.x + C(a) * r, f.y + S(a) * r * 0.4 - p * 130 * K, (i % 2 ? 15 : 10) * K);
        }
        c.restore();
      }
      for (const q of s.gifts) if (q.f === f && q.on) this.gift(s, c, q, 0.95);
    },
    /* true: this effect is one of ours, and has been drawn (or belongs on the ground, where it has been drawn already) */
    effect(s, c, q, k, out) {
      c.imageSmoothingQuality = 'low';
      if (EFFECTS[q.kind]) EFFECTS[q.kind](s, c, q, k, out);
      else if (!FLOOR[q.kind] && q.kind !== 'net') return false;
      return true;
    },
  };
})();
