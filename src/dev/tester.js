/* tester.js: shortcuts for trying things out. Only in the browser build: tools/build.mjs leaves this file out of what the stores get. */
(() => {
  const LF = globalThis.LF,
    A = LF.app,
    U = LF.ui,
    G = LF.game,
    E = LF.economy,
    give = f => () => {
      f(A.S);
      A.changed();
      U.build();
    };
  /* everything up to the next boss, as if it had been played. Whoever already stands before one gets past it */
  A.jump = function () {
    const S = this.S,
      at = Math.max(S.stage, S.best + 1),
      n = (Math.floor(at / 10) + 1) * 10;
    for (let k = S.best + 1; k < n; k++) {
      S.best = Math.max(S.best, k);
      if (LF.cairn(k).boss && !S.bosses[k]) G.bossFirst(S, k);
    }
    LF.halls.forEach((h, i) => {
      if (n > i * 50 + 50 && !S.choices[h.id]) G.choose(S, h.id, 'settle');
    });
    S.runBest = Math.max(S.runBest, S.best);
    G.join(S);
    while (G.feed(S));
    S.stage = n;
    S.wall = 0;
    for (const id in S.heroes) S.heroes[id].lv = Math.max(S.heroes[id].lv, Math.min(G.cap(S), n + 3));
    G.forgeAll(S);
    G.autoBoard(S);
    LF.tale.catchUp(S);
    this.changed();
    U.build();
    this.enter(true);
  };
  /* as if the player had been gone this long */
  A.pretendAway = function (ms) {
    const S = this.S;
    S.hour.at &&= S.hour.at - ms;
    for (const i in S.boats) S.boats[i].at &&= S.boats[i].at - ms;
    this.comeBack(ms);
  };
  /* the giants take turns, one a week. This brings the next one round at once */
  let weeks = 0;
  const thisWeek = G.giantNow;
  G.giantNow = (S, now = Date.now()) => thisWeek(S, now + weeks * 168 * 3600e3);
  A.nextGiant = () => {
    if (!A.S.doors.giant) {
      U.toast(null, 'The gate opens once all four halls burn, after stage 200.');
      return;
    }
    weeks = (weeks + 1) % LF.giants.length;
    U.toast(null, `At the gate: <b>${G.giantNow(A.S).name}</b>`);
    A.wants = null;
    A.ahead();
    U.build();
  };
  const H1 = 3600e3;
  LF.tester = [
    ['Away 1 hour', () => A.pretendAway(H1)],
    ['Away 8 hours', () => A.pretendAway(8 * H1)],
    [
      'Next morning',
      () => {
        const S = A.S;
        S.day.date = S.hour.day = S.boatDay = S.cub.day = '';
        A.pretendAway(8 * H1);
      },
    ],
    ['Next boss', () => A.jump()],
    [
      'More silver',
      give(S => {
        S.silver += LF.stageRow(Math.max(1, S.runBest)).silver * 40;
      }),
    ],
    [
      '500 iron',
      give(S => {
        S.iron += 500;
      }),
    ],
    [
      '10 feathers',
      give(S => {
        S.feathers += 10;
        if (S.best < E.draws.from) U.toast(null, `Feathers can be burned from cairn ${E.draws.from}.`);
      }),
    ],
    [
      '100 marks',
      give(S => {
        S.marks += 100;
      }),
    ],
    ['Next giant', () => A.nextGiant()],
    [
      'Fill the shelf',
      give(S => {
        for (const h of LF.halls) for (const t of G.finds(h.id)) S.found[t.id] = 1;
        S.doors.shelf ||= 1;
      }),
    ],
  ];
})();
