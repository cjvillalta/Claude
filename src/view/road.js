/* road.js: the ground the band walks on, seen from behind them. The road runs up the screen and the far range lies across the top.
   Everything here is placed on the ground as [X, Z]: X in squares from the middle of the road, Z in squares up the road.
   Z 0 is the near edge of the board, Z 7 its far edge. Past that the ground rolls away to the horizon. */
(() => {
  const LF = globalThis.LF,
    S = Math.sin,
    W = 390,
    AHEAD = 10; // AHEAD: squares of road between two cairns
  const FAR = 0.69,
    LAST = 0.3,
    D = (7 * FAR) / (1 - FAR); // size of things at the board's far edge and at the horizon, against the near edge
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v),
    lerp = (a, b, k) => a + (b - a) * k;
  /* the view: where the horizon and the board sit. All in scene units, 390 wide */
  const V = { H: 700, hud: 44, hz: 118, top: 196, bot: 580, vp: 0, slope: 40, cell: 76, fig: 1 };
  function setView(H, hud, dock) {
    const room = Math.max(200, H - dock - hud);
    V.H = H;
    V.hud = hud;
    V.hz = hud + clamp((room - 240) * 0.4, 20, 200);
    V.top = V.hz + clamp(room * 0.075, 26, 54);
    V.bot = H - dock - clamp(room * 0.03, 6, 20);
    V.vp = (V.top - FAR * V.bot) / (1 - FAR);
    V.slope = ((V.bot - V.vp) * D) / (7 + D) ** 2;
    V.fig = clamp((V.bot - V.top) / 385, 0.62, 1.05);
  }
  const yAt = Z =>
    Z <= 7
      ? V.vp + ((V.bot - V.vp) * D) / (Math.max(Z, -8) + D)
      : V.hz + (V.top - V.hz) * Math.exp((-(Z - 7) * V.slope) / (V.top - V.hz));
  const kAt = Z => (Z <= 7 ? D / (Math.max(Z, -8) + D) : LAST + ((FAR - LAST) * (yAt(Z) - V.hz)) / (V.top - V.hz));
  const xAt = (X, Z) => W / 2 + X * V.cell * kAt(Z);
  /* screen back to ground, for fingers. Only right on the board and below it */
  const groundAt = (x, y) => {
    const Z = y <= V.vp + 1 ? 99 : ((V.bot - V.vp) * D) / (y - V.vp) - D;
    return [(x - W / 2) / (V.cell * kAt(Z)), Z];
  };
  /* how far up the road a height on the screen is, all the way to the horizon */
  const zAt = y =>
    y >= V.top
      ? ((V.bot - V.vp) * D) / (y - V.vp) - D
      : 7 - (Math.log(Math.max(1e-4, (y - V.hz) / (V.top - V.hz))) * (V.top - V.hz)) / V.slope;
  const rnd = (n, k) => {
    let h = Math.imul(n ^ 0x9e3779b9, 0x85ebca6b) ^ Math.imul(k + 77, 0xc2b2ae35);
    h = Math.imul(h ^ (h >>> 15), 0x27d4eb2f);
    return ((h ^ (h >>> 13)) >>> 0) / 4294967296;
  };

  const Road = {
    W,
    AHEAD,
    V,
    setView,
    yAt,
    kAt,
    xAt,
    zAt,
    groundAt,
    rnd,
    /* roadside pieces from far to near: [name, X, Z, flipped, size]. The same stretch of road always looks the same */
    pieces(realm, w) {
      const side = LF.place.side(realm),
        all = side.reduce((s, q) => s + q[1], 0),
        out = [],
        n0 = Math.floor(w) - 4;
      for (let n = n0 + 27; n >= n0; n--)
        for (const s of [-1, 1])
          for (let i = 0; i < 3; i++) {
            const a = 200 + i * 10 + (s > 0 ? 50 : 0);
            if (rnd(n, a) > (i ? 0.62 : 0.66)) continue;
            let v = rnd(n, a + 1) * all,
              q = side[0];
            for (const o of side) {
              v -= o[1];
              if (v <= 0) {
                q = o;
                break;
              }
            }
            const X = s * (q[2] + (i * 1.9 + rnd(n, a + 2) * 1.7)),
              Z = n + rnd(n, a + 3);
            if (s < 0 && LF.place.wet(realm, X, Z, q[0])) continue;
            out.push([q[0], X, Z - w, rnd(n, a + 4) < 0.5, 0.86 + rnd(n, a + 5) * 0.3]);
          }
      return out;
    },
    /* the cairns that count the road, one at the far corner of every board: [lit, X, Z]. before and mile: where the last board and this one stand */
    cairns(w, before, mile, won) {
      const out = [],
        put = (at, lit, s) => {
          if (at !== null && at !== undefined) out.push([lit, s * 2.98, at + 7.1 - w]);
        },
        s = Math.round(mile / AHEAD) % 2 ? 1 : -1;
      put(before, true, -s);
      put(mile, won, s);
      if (mile !== undefined) put(mile + AHEAD, false, -s);
      return out;
    },
  };
  LF.road = Road;
})();
