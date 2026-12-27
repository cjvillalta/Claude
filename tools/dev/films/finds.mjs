/* the small things in the rivers. LIST=horse,whistle which ones (all of them if left out), one picture each, looking along the river. NOTE=1 fishes each out as well, for its note.
   TRIP=1 in real time and with a real finger instead: a stage is won, the thing lies there, it is tapped, the boat goes on and Kraka says that the shelf is up. SHELF=1 only the shelf at home, with N things on it (24), as somebody at stage AT sees it, after a tap on each of TAP=3,17 */
import { quiet, stand } from '../browser.mjs';

export default async ({ page, say, wait, shot }) => {
  await quiet(page);
  const all = await page.evaluate(() =>
      LF.halls.flatMap((h, i) => LF.game.finds(h.id).map(t => ({ id: t.id, hall: h.id, n: i * 50 + t.stop }))),
    ),
    list = say.LIST ? say.LIST.split(',').map(id => all.find(t => t.id === id)) : all;
  if (say.SHELF) {
    const n = +(say.N || 24);
    await stand(page, say.AT ? +say.AT : 200, 12);
    await page.evaluate(
      ids => {
        const S = LF.app.S;
        for (const id of ids) S.found[id] = 1;
        S.doors.shelf = 2;
        LF.ui.open('hall');
        LF.ui.room = 'shelf';
        LF.ui.build();
      },
      all.slice(0, n).map(t => t.id),
    );
    await wait(900);
    await shot();
    for (const i of (say.TAP || '').split(',').filter(Boolean).map(Number)) {
      const p = await page.evaluate(i => {
        const b = document.querySelector('.hearth').getBoundingClientRect(),
          k = b.width / 1170,
          want = ((i / 6) | 0) * 158 + 90;
        return [b.left + (125 + 184 * (i % 6)) * k, b.top + Math.min(b.height - 6, Math.max(6, want * k))];
      }, i);
      await page.touchscreen.tap(...p);
      await wait(900);
      await shot();
    }
    return;
  }
  /* where it lies on the screen, in css pixels */
  const where = id =>
    page.evaluate(id => {
      const M = LF.sail,
        b = M.cv.getBoundingClientRect(),
        t = M.afloat.find(t => t.id === id);
      if (!t) return null;
      const [x, y] = M.lies(t);
      return [b.left + (x - M.x) * M.z + M.w / 2, b.top + (y - M.y) * M.z + M.ay - 14];
    }, id);
  for (const t of list) {
    if (say.TRIP) {
      await stand(page, t.n, 6);
      await page.evaluate(() => {
        const A = LF.app;
        for (const u of A.battle.units) if (u.side) u.hp = u.max = 1;
        for (let i = 0; i < 4000 && A.phase !== 'won'; i++) A.advance(0.05);
      });
      await wait(2600);
      await shot();
      const p = await where(t.id);
      console.log(t.id, p && p.map(Math.round), await page.evaluate(() => LF.sail.phase));
      if (p) await page.touchscreen.tap(...p);
      await wait(350);
      await shot();
      await wait(1000);
      await shot();
      await page.tap('#rivergo');
      await wait(1500);
      await shot();
      await wait(3600);
      await shot();
      continue;
    }
    await stand(page, t.n + 1, 6);
    await page.evaluate(
      y => {
        const M = LF.sail;
        M.stop();
        M.browse();
        M.look = M.hold(y);
      },
      await page.evaluate(({ hall, id }) => LF.finds[hall][id][1], t),
    );
    await wait(1700);
    const p = await where(t.id);
    if (!p) console.log(`${t.id} is not there`);
    if (say.NOTE && p) {
      await page.touchscreen.tap(...p);
      await wait(500);
    }
    await shot();
  }
};
