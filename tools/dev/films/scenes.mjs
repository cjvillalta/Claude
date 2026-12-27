/* the scenes between the fights, a picture for every line. LIST=fellsend.settle,fellsend.the_hearthstone which ones, one after the other. ONLY=4,5,6 only these lines (from 0) of each.
   LIT=1 how many halls are won already (so many lamps burn at Vaka), CHOICE=settle or raid what they chose there. WAIT=1500 how long after a tap, CALM=1 without movement, QUICK=1 every tap at once */
import { quiet } from '../browser.mjs';

export default async ({ page, say, wait, shot }) => {
  const see = (f, q) => page.evaluate(f, q),
    only = say.ONLY && say.ONLY.split(',').map(Number);
  await quiet(page);
  await see(
    ([lit, choice, calm]) => {
      LF.app.S.choices = Object.fromEntries(LF.halls.slice(0, lit).map(h => [h.id, choice]));
      if (calm) LF.scene.calm = true;
    },
    [+(say.LIT || 1), say.CHOICE || 'settle', !!say.CALM],
  );
  for (const name of (say.LIST || 'fellsend.settle').split(',')) {
    const [hall, id] = name.split('.'),
      lines = await see(
        ([hall, id]) => {
          const s = LF.scenes[hall].find(s => s.id === id);
          LF.tale.play([{ hall, s }], () => {});
          return s.lines.length;
        },
        [hall, id],
      );
    for (let i = 0; i < lines; i++) {
      if (!only || only.includes(i)) {
        await wait(+(say.WAIT || 1500));
        await shot();
      } else await wait(say.QUICK ? 30 : 250);
      if (i === lines - 1) break;
      // one tap for the rest of the line and one for the next
      for (let n = 0; n < 3 && (await see(() => LF.tale.i)) === i; n++) await page.tap('#tale .words');
    }
    await see(() => LF.tale.end());
    await wait(400);
  }
};
