/* the ship map after a win, moved by hand. WHAT=sail (STAGE=12), home (the ride past all the fires, CHOICE=settle or raid), ashes (starting over at STAGE, WAS=the last one won)
   or chains (let down inside the mountain, STAGE=154). AT="1 2.4" which seconds */
import { quiet, stand } from '../browser.mjs';

const USUAL = {
  sail: [12, '.2 .5 1 1.5 2 2.5'],
  home: [50, '1.4 2.6 4 7 10 12.5 13.4 14.5'],
  ashes: [1, '.3 .8 1.6 2.6 3.6 4.6 5.6 6.4'],
  chains: [154, '1.9 2.1 2.3 2.5 2.7 2.9 3.1 3.6'],
};
export default async ({ page, say, wait, shot }) => {
  const what = say.WHAT || 'sail',
    stage = +(say.STAGE || USUAL[what][0]),
    was = +(say.WAS || 50);
  await quiet(page);
  await stand(page, what === 'ashes' ? was + 1 : stage, 7);
  await page.evaluate(
    async ({ what, stage, was, choice }) => {
      const A = LF.app,
        S = A.S,
        M = LF.sail,
        done = () => {};
      A.loop = () => {};
      window.step = s => {
        for (let i = 0; i < Math.round(s * 20); i++) {
          M.update(1 / 20);
          for (let k = 0; k < 3; k++) M.draw(); // the ship turns a little with every picture, and there are sixty in a second
        }
      };
      S.choices.fellsend = choice;
      if (what === 'ashes') {
        S.runs = 1;
        S.stage = stage;
        S.runBest = stage - 1;
        M.early(stage);
      } else {
        S.best = S.runBest = stage;
        S.stage = stage + 1;
      }
      await M.warm(stage);
      await new Promise(r => setTimeout(r, 2500));
      if (what === 'ashes') M.ashes(was, done);
      else M.trip(stage, stage + 1, { first: true, done });
    },
    { what, stage, was, choice: say.CHOICE || 'settle' },
  );
  let now = 0;
  for (const t of (say.AT || USUAL[what][1]).split(' ').map(Number)) {
    console.log(
      await page.evaluate(s => {
        step(s);
        const M = LF.sail;
        return `${M.phase || 'over'} at stop ${M.at.toFixed(1)}, ${M.lit} lit  ${document.querySelector('#rivernote').textContent}`;
      }, t - now),
    );
    now = t;
    await wait(60);
    await shot();
  }
};
