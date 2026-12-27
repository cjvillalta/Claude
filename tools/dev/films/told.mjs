/* a boss told again: the book beside the plate, the page with the faces, a telling won, the same lost three times, and Kraka's hint. STAGE=60 which boss, WON=8 how many tellings of him have been won, ALL=1 every boss they have beaten, only on the board */
import { stand } from '../browser.mjs';

export default async ({ page, say, wait, shot }) => {
  const stage = +(say.STAGE || 10),
    click = s => page.evaluate(s => document.querySelector(s)?.click(), s),
    sit = async n => {
      await page.evaluate(n => LF.app.toTale(n), n);
      await wait(900);
    };
  await page.evaluate(() => {
    LF.tale.due = () => [];
    LF.tale.end();
    LF.app.S.settings.sound = LF.app.S.settings.music = false;
    LF.app.applySettings();
  });
  await stand(page, Math.max(stage + 7, 57), 6);
  await page.evaluate(
    ([stage, won]) => {
      const { S } = LF.app;
      Object.assign(S, { wall: S.stage + 1, best: S.stage, tries: 1, silver: 0 });
      while (LF.game.wouldWin(S)) S.wall++; // somebody who is too strong for them
      Object.assign(S.told, { magpie: 1, auto: 1, hand: 1 });
      if (won) S.retold[stage] = { n: won, miss: 0, shown: 0 };
      LF.app.enter(true);
      LF.ui.notes.length = 0;
    },
    [stage, +(say.WON || 0)],
  );
  if (say.ALL) {
    for (const n of await page.evaluate(() => LF.game.tellings(LF.app.S))) {
      await sit(n);
      await shot();
      await page.evaluate(() => LF.app.leave());
    }
    return;
  }
  await wait(5200);
  await shot();
  await click('#tell');
  await wait(500);
  await shot();
  await sit(stage);
  await shot();
  await click('#go');
  for (const t of [1200, 2600]) {
    await wait(t);
    await shot();
  }
  await click('#point');
  await wait(2300);
  await shot();
  await click('[data-go]');
  // everybody in the corners loses it, whoever he is
  await page.evaluate(() => {
    const A = LF.app,
      P = A.band;
    P.board = Object.fromEntries(Object.keys(P.board).map((id, i) => [id, [i % 3, i < 3 ? 0 : i < 6 ? 4 : 2]]));
    A.replaced();
  });
  for (let k = 0; k < 3; k++) {
    await click('#go');
    await wait(400);
    await click('#point');
    await wait(1200);
    if (k !== 1) await shot();
    if (k < 2) await click('[data-go]');
  }
  await click('[data-ask]');
  await wait(1700);
  await shot();
  // the silver comes in meanwhile: half of it, and then all
  for (const part of [0.5, 1]) {
    await page.evaluate(part => {
      const { S } = LF.app,
        U = LF.ui;
      Object.assign(U, { ready: false, found: false, adding: null, lacks: 3 });
      S.silver = 0;
      S.goal = null;
      S.silver = U.aim(S).silver * part;
      U.notes.length = 0;
    }, part);
    await wait(900);
    await shot();
  }
  await click('#go');
  await wait(400);
  await click('#point');
  await wait(1200);
  await shot();
  await click('[data-back]');
  await wait(1200);
  await shot();
};
