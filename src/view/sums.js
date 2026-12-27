/* sums.js: the few small sums everything that moves is made of */
(globalThis.LF ??= {}).sums = {
  /* v, but never less than a or more than b */
  clamp: (v, a, b) => (v < a ? a : v > b ? b : v),
  /* the way from a to b, k of it (0 to 1) */
  lerp: (a, b, k) => a + (b - a) * k,
  /* 0 to 1, starting and stopping gently */
  ease: k => k * k * (3 - 2 * k),
};
