/* looks.js: lends a drawn figure or a painted place to one that isn't drawn yet, dyed another colour (data/looks.js),
   and dresses changelings in the picture of the hero they copy. Dyed pictures are big, so the scene drops the ones it no longer needs. */
(() => {
  const LF = globalThis.LF,
    size = i => [i.naturalWidth || i.width, i.naturalHeight || i.height];
  const dyed = (im, d) => {
    if (!im || !d) return im;
    const [w, h] = size(im),
      c = document.createElement('canvas'),
      x = c.getContext('2d');
    c.width = w;
    c.height = h;
    x.drawImage(im, 0, 0);
    const lay = (mode, col, a = 1) => {
      x.globalCompositeOperation = mode;
      x.globalAlpha = a;
      x.fillStyle = col;
      x.fillRect(0, 0, w, h);
    };
    if (d.sat) lay('saturation', '#808080', d.sat);
    if (d.hue) lay('color', d.hue, d.by ?? 0.7);
    if (d.mul) lay('multiply', d.mul);
    if (d.add) lay('lighter', d.add);
    x.globalAlpha = 1;
    x.globalCompositeOperation = 'destination-in';
    x.drawImage(im, 0, 0);
    return c;
  };
  /* the same frames, k times as big: sizes follow the sheet's scale, places on the figure are stretched here */
  const grown = (F, k) => {
    const v = q =>
      q &&
      Object.fromEntries(
        Object.entries(q).map(([n, f]) => [
          n,
          [
            f[0],
            f[1],
            f[2],
            f[3],
            f[4] * k,
            f[5] * k,
            f[6] && Object.fromEntries(Object.entries(f[6]).map(([a, p]) => [a, [p[0] * k, p[1] * k]])),
          ],
        ]),
      );
    return { ...F, k: (F.k || 1) / k, up: v(F.up), down: v(F.down), lent: true };
  };
  /* heroes have only standing pictures from the front, so a copy glides, and throws up its arms to strike */
  const worn = F => {
    const d = F.down || {},
      a = d.front1 || d.idle1,
      b = d.front2 || a,
      up = d.cheer || b;
    return {
      ...F,
      down: {
        ...d,
        idle1: a,
        idle2: b,
        front1: a,
        front2: b,
        walk1: a,
        walk2: a,
        walk3: b,
        walk4: b,
        walk5: b,
        walk6: a,
        wind: b,
        hit: up,
        after: a,
        hurt: b,
      },
      lent: true,
    };
  };
  LF.look = {
    dyed,
    /* who lends their pictures to this figure: { as, dye, make } or nothing when it has its own */
    of(id) {
      if (LF.film[id] && !LF.film[id].lent) return null;
      if (id.startsWith('copy-')) {
        const as = id.slice(5);
        return LF.film[as] ? { as, dye: LF.looks.copy, make: worn } : null;
      }
      const q = LF.looks.foes[id];
      return q ? { as: q.as, dye: q, make: F => grown(F, q.k || 1), k: q.k || 1 } : null;
    },
    place(realm) {
      return LF.places?.[realm] ? null : LF.looks.places[realm] || null;
    },
  };
})();
