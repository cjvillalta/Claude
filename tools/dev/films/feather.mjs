/* a feather in the fire, whoever sees the light coming up the jetty, and their first words. Or somebody who joins on the road.
   WHO=skeggi one of them, or several with commas for one after the other. ROAD=1 they join after a fight, without a feather. MANY=10 so many feathers at once. STAGE=34 where the band stands
   AT="0.4 1.2 1.9 3 4.4 6.2 8" the seconds after the feather was let go. TAB=1 the page with the hill first */
import { quiet, stand } from '../browser.mjs';

export default async ({ page, say, wait, shot }) => {
  const see = (f, q) => page.evaluate(f, q),
    folk = (say.WHO || 'skeggi').split(','),
    at = (say.AT || '0.4 1.2 1.9 3 4.4 6.2').split(' ').map(Number);
  await quiet(page);
  await see(() => (document.querySelector('#note').style.display = ''));
  await stand(page, +(say.STAGE || 34), 5);
  for (const id of folk) {
    await see(
      ([id, one]) => {
        const S = LF.app.S;
        delete S.board[id];
        delete S.heroes[id];
        S.feathers = 13;
        if (one) LF.game.drawFrom = () => id;
        LF.ui.build();
      },
      [id, !say.MANY],
    );
    if (say.TAB) {
      await page.tap('[data-tab=feathers]');
      await wait(3600);
      await shot();
    }
    if (say.ROAD)
      await see(id => {
        LF.game.verse(LF.app.S, id);
        LF.app.joined(id);
      }, id);
    else await see(n => LF.app.burn(n), +(say.MANY || 1));
    const began = Date.now();
    for (const s of at) {
      await wait(Math.max(0, s * 1000 - (Date.now() - began)));
      await shot();
    }
    // on to the first words at the door, and through them
    for (let i = 0; i < 24 && (await see(() => !document.querySelector('#sheet').hidden || LF.tale.on)); i++) {
      const talk = await see(() => LF.tale.on);
      await page.tap(talk ? '#tale' : '#sheet .burn');
      await wait(700);
      if (talk && i < 5) await shot();
    }
  }
};
