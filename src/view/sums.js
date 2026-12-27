/* sums.js: the few small sums everything that moves is made of, and one for words on a coloured ground */
(globalThis.LF ??= {}).sums = {
  /* v, but never less than a or more than b */
  clamp: (v, a, b) => (v < a ? a : v > b ? b : v),
  /* the way from a to b, k of it (0 to 1) */
  lerp: (a, b, k) => a + (b - a) * k,
  /* 0 to 1, starting and stopping gently */
  ease: k => k * k * (3 - 2 * k),
  /* a colour (#rrggbb) so light that words on it have to be dark */
  pale: c => {
    const [r, g, b] = [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16));
    return r * 0.3 + g * 0.59 + b * 0.11 > 125;
  },
};
