/* beaten by whoever holds the stage: the card, the way back, and the wait until they are strong enough. STAGE=50, SHORT=4 so many levels are missing,
   AT="1 8 20 40" seconds after they have fallen back, HOUR=1 during the Wolf's Hour, TAB=band with that tab open, GO=1 the last picture shows them with the silver they need, and one more with the levels */
import { quiet, stand } from '../browser.mjs';

export default async ({ page, say, wait, shot }) => {
  const stage = +(say.STAGE || 50);
  await quiet(page);
  await stand(page, stage, Math.min(12, 2 + stage / 10));
  console.log(
    await page.evaluate(
      ([short, hour]) => {
        const A = LF.app,
          S = A.S,
          G = LF.game,
          lacks = () => {
            const q = G.lacks(S);
            for (;;) {
              const r = q.next();
              if (r.done) return r.value;
            }
          },
          all = lv => {
            for (const id in S.heroes) S.heroes[id].lv = lv;
          };
        S.wall = S.stage; // counted as if they had just been beaten there
        let need = 0;
        for (let lv = 1; !need && lv < 900; lv += 60) {
          all(lv);
          const n = lacks(); // it looks 64 levels ahead
          if (n) need = lv + n;
        }
        S.wall = 0;
        all(Math.max(1, need - short));
        S.silver = 0;
        if (hour) S.hour.at = Date.now();
        A.enter(true);
        LF.ui.build();
        for (let i = 0; i < 6000 && A.phase !== 'lost'; i++) A.advance(0.05);
        return `level ${need} is enough, they are at ${need - short}: ${A.phase}`;
      },
      [+(say.SHORT || 4), !!say.HOUR],
    ),
  );
  await wait(2600);
  await shot();
  await page.evaluate(() => document.querySelector('#wall [data-do="earn"]').click());
  if (say.TAB) await page.evaluate(tab => LF.ui.open(tab), say.TAB);
  let was = 0;
  for (const t of (say.AT || '1 8 20 40').split(' ').map(Number)) {
    await wait((t - was) * 1000);
    was = t;
    await shot();
  }
  if (!say.GO) return;
  for (const step of ['pay', 'ready']) {
    await page.evaluate(step => {
      const S = LF.app.S;
      if (step === 'pay') S.silver += S.goal?.from || 0;
      else document.querySelector('#goal').click(); // a tap on the plate raises them
    }, step);
    await wait(1500);
    console.log(
      step,
      await page.evaluate(
        () =>
          document.querySelector('#goal').className +
          ': ' +
          document.querySelector('#goal').innerText.replace(/\s+/g, ' '),
      ),
    );
    await shot();
  }
};
