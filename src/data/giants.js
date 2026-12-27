/* giants.js: who comes out of the gate each week once all four halls burn. They can't be beaten, only hit. They take turns, one a week.
   Who they are and what is said about them is in LF.home.giant (data/home.js). Here is only how each one fights, and might,
   found with tools/gate.mjs -tune, so that they all fell a good band after about a minute. */
(() => {
  const LF = globalThis.LF,
    sweep = (says, o) => ({ kind: 'sweep', first: 5, every: 9, power: 2, says, ...o }),
    HOW = {
      skrymir: { might: 0.95, every: 2.2, trick: sweep('He turns over in his sleep') },
      logi: { might: 1, every: 1.5, trick: sweep('He’s seen something to eat', { every: 7, power: 1.8 }) },
      hugi: {
        might: 0.65,
        every: 1.1,
        trick: { kind: 'spear', first: 4, every: 6, power: 2, says: 'He’s already there' },
      },
      cat: {
        look: 'greycat',
        might: 1.4,
        every: 1.8,
        trick: { kind: 'sweep', first: 6, every: 9, power: 2.2, says: 'It stretches' },
      },
      elli: {
        might: 1.95,
        every: 2,
        trick: { turns: ['half', 'sweep'], first: 6, every: 6, power: 2, share: 0.5, says: 'She holds out her hand' },
      },
      host: {
        might: 0.75,
        every: 1.8,
        trick: { kind: 'breath', first: 5, every: 9, power: 2.4, says: 'He yawns, and you all step closer' },
      },
    };
  LF.giants = LF.home.giant.giants;
  LF.scenes.utgard = [{ ...LF.home.giant.opens, n: 201, when: 'gate' }];
  for (const g of LF.giants) {
    const { look = g.id, ...how } = HOW[g.id];
    g.look = look;
    LF.foes[g.id] = {
      name: g.name,
      boss: true,
      giant: true,
      hp: 1,
      dps: 1,
      reach: 2,
      walk: 0,
      size: 1,
      box: [2, 3],
      ...how,
    };
    if (LF.looks && look !== g.id) LF.looks.foes[g.id] = { as: look, k: 1 };
  }
})();
