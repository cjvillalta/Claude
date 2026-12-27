/* telling.js: Kraka tells again of a boss the band has beaten, and every time she tells it he is bigger. Everybody in the tale is as strong as on the day they walked in, without stars or gear or a fire behind them, so nothing counts but who stands where.
   Nine tellings of each boss can be won. Who is in them, and how big he gets, is worked out by tools/tell.mjs (data/tellings.js). What the player sees of it is in ui/retold.js, and the fight itself runs in main.js. */
(() => {
  const LF = globalThis.LF,
    G = LF.game,
    E = LF.economy.retold,
    T = LF.tellings;
  /* the band in the tale. For the board and the fight it is the same kind of thing as the player's own. n: the boss's stage, board: where they stand, or nothing for the usual line-up */
  G.sit = ({ places, cast, n }, board) => {
    const P = { ...G.fresh(0), stage: n, places, heroes: Object.fromEntries(cast.map(id => [id, { lv: 1, n: 1 }])) };
    P.auto = !board;
    P.seats = {};
    P.board = board ? structuredClone(board) : G.arrange(P);
    G.seat(P);
    return P;
  };
  /* the bosses she can tell of, how many tellings of one they have won, and the band as it stood the last time */
  G.tellings = S =>
    Object.keys(T)
      .map(Number)
      .filter(n => S.bosses[n]);
  G.toldTo = (S, n) => S.retold[n]?.n || 0;
  G.tale = (S, n) => G.sit({ ...T[n], n }, S.retold[n]?.board);
  G.tellFight = (P, k) =>
    new LF.Battle({ ours: G.muster(P), wave: LF.waveFor(P.stage, T[P.stage].from * T[P.stage].step ** (k - 1)) });
  /* the k-th telling is over. A line-up that wins it goes on at once to the first one it wouldn't win, so nobody has to watch the same people win twice.
     Returns how far that was, and what it brings */
  G.tellDone = (S, P, k, rep) => {
    const n = P.stage,
      q = (S.retold[n] ??= { n: 0, miss: 0, shown: 0 }),
      was = q.n,
      out = { n, k, was, win: rep.win, to: was, marks: 0, feathers: 0 };
    q.board = structuredClone(P.board);
    if (!rep.win) {
      q.miss++;
      return out;
    }
    let to = k;
    while (to < E.most && G.tellFight(P, to + 1).finish().win) to++;
    if (to > was) {
      q.n = out.to = to;
      q.miss = 0;
      out.marks = E.marks * (Math.min(to, E.nine) - Math.min(was, E.nine));
      out.feathers = was < E.nine && to >= E.nine ? E.feathers : 0;
      S.marks += out.marks;
      S.feathers += out.feathers;
    }
    return out;
  };
  /* Kraka knows a line-up for all nine. After so many tellings lost in a row she gives away where one of them stands in it, and the next one after as many again */
  G.mayAsk = (S, n) => {
    const q = S.retold[n];
    return !!q && q.n < E.nine && q.miss >= E.misses && q.shown < T[n].places;
  };
  G.askHer = (S, n) => {
    const q = S.retold[n];
    if (!G.mayAsk(S, n)) return;
    q.shown++;
    q.miss = 0;
  };
  /* those she has given away so far, as [who, where], until all nine are won */
  G.given = (S, n) => {
    const q = S.retold[n];
    return q && q.n < E.nine ? Object.entries(T[n].line).slice(0, q.shown) : [];
  };
})();
