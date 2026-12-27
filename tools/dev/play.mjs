/* play.mjs [first stage] [last stage] [seconds] [chance]: a tireless player. It plays the real game in a real browser with a clock of its own, some hundred times faster than life:
   puts the band on the board, taps through the scenes, answers the big questions, looks into every tab and presses whatever button is there. Now and then it shuffles the band, puts the phone away for hours, starts over, goes to the gate or lets Kraka tell of a boss again, and sometimes the phone closes the game in the middle of whatever it was doing.
   The foes are made weaker, so that it gets on. A player who starts further on has every hero. chance: a number that decides what it presses, so the same number always plays the same way.
   It ends with a fault when the game threw an error, asked for a file that isn't there, forgot a question or a night's pay, showed a map that doesn't fill the screen, or got stuck. W=360 H=640, LARGE=1, CALM=1: another screen, larger text, less movement */
import path from 'path';
import { OUT, open } from './browser.mjs';
import { clock } from './clock.mjs';

const [first = 1, last = 50, seconds = 45, chance = 1] = process.argv.slice(2).map(Number),
  began = Date.now(),
  E = process.env;

const g = await open({
    size: [+(E.W || 390), +(E.H || 844)],
    dots: 1,
    early: clock,
    flags: ['--enable-precise-memory-info', '--js-flags=--expose-gc'],
    wait: 0,
  }),
  { page } = g;
/* runs once the game stands there. so: how it went before the last restart */
const settle = async (first, chance, so) => {
  await page.evaluate(() => new Promise(r => V.really(r, 700)));
  await page.evaluate(sitDown, { first, chance, so, large: !!E.LARGE, calm: !!E.CALM });
};
const sitDown = ({ first, chance, so, large, calm }) => {
  Object.assign(LF.economy.magpie, { road: [6, 15], wall: [4, 9] }); // she comes ten times as often as in life
  V.step(1500);
  const A = LF.app,
    S = A.S,
    G = LF.game,
    M = LF.sail,
    U = LF.ui,
    $ = s => document.querySelector(s),
    seen = (window.seen = so?.seen || {
      seconds: 0,
      scenes: 0,
      trips: 0,
      questions: 0,
      lost: 0,
      away: 0,
      again: 0,
      gate: 0,
      shuffled: 0,
      closed: 0,
      fished: 0,
      caught: 0,
      tales: 0,
      told: 0,
    }),
    pressed = (window.pressed = new Set(so?.pressed));
  let seed = (chance * 7919) % 233280;
  const luck = () => (seed = (seed * 9301 + 49297) % 233280) / 233280,
    any = l => l[Math.floor(luck() * l.length)];
  Math.random = luck;
  window.soft = so?.soft || 0.35;
  /* drawing is the slow part. Every fortieth picture is really drawn, and the first after every change of scene */
  for (const o of [LF.scene, M]) {
    const draw = o.draw;
    let n = 0,
      was = '';
    o.draw = function () {
      const now = A.phase + M.phase;
      if (n++ % 40 && now === was) return;
      was = now;
      draw.call(this);
    };
  }
  /* the map always reaches from one side of the screen to the other */
  const { update } = M;
  M.update = function (dt) {
    update.call(this, dt);
    if (this.open && !this.all && this.z * 1080 < this.w - 1)
      A.S.forgot = `shows the fight beside the map (${this.phase})`;
  };
  A.tune = () => {};
  const battle = G.battle;
  G.battle = function (...a) {
    const b = battle.apply(this, a);
    if (!A.atGate)
      for (const u of b.units)
        if (u.side) {
          u.hp = u.max = u.max * soft;
          u.atk *= 0.5;
        }
    return b;
  };
  const count = (o, f, key, when = () => true) => {
    const was = o[f];
    o[f] = function (...a) {
      if (when(...a)) seen[key]++;
      return was.apply(this, a);
    };
  };
  count(M, 'trip', 'trips');
  count(LF.tale, 'play', 'scenes', l => l?.length);
  count(A, 'enter', 'lost', (_, back) => back);
  count(U, 'toldCard', 'told', (q, out) => out.win);
  if (first > 1 && !so) {
    LF.tale.end();
    for (let n = 1; n < first; n++) {
      S.best = n;
      if (LF.cairn(n).boss) G.bossFirst(S, n);
      if (n % 50 === 0 && n <= 200) G.choose(S, LF.cairn(n).hall.id, n % 100 ? 'raid' : 'settle');
    }
    G.join(S);
    for (const id of LF.heroOrder) S.heroes[id] ??= { lv: 1, n: 1 };
    LF.tale.catchUp(S);
    S.runBest = S.best;
    S.stage = first;
    S.auto = true;
    G.autoBoard(S);
    A.placing = false;
    A.enter(true);
    U.build();
  }
  Object.assign(S.settings, { speed: 2, sound: false, music: false, large, calm });
  A.applySettings();

  const seesIt = e => {
    const b = e.getBoundingClientRect();
    return b.width > 2 && b.height > 2 && !e.disabled && e.checkVisibility();
  };
  /* a finger only reaches what lies on top */
  const press = e => {
    if (!e) return;
    e.scrollIntoView({ block: 'nearest' });
    const b = e.getBoundingClientRect(),
      top = document.elementFromPoint(b.x + b.width / 2, b.y + b.height / 2);
    if (!top || !e.contains(top)) return;
    pressed.add(e.id || e.className || e.textContent.slice(0, 30));
    e.click();
  };
  const HOURS = 3600e3,
    NEVER = /Start over|Use this save|Let it burn down|save code|Copy|Share|Next boss|Skip/i; // wipes the save, leaves the game, or jumps ahead
  /* what a player does in one second */
  window.live = () => {
    seen.seconds++;
    if (luck() < 0.006 && !A.placing) {
      seen.away++;
      V.sleep((1 + luck() * 30) * HOURS);
      return;
    }
    if (LF.tale.on) {
      for (let i = 0; i < 3 && LF.tale.on; i++) $('#tale').click();
      return;
    }
    if (!$('#sheet').hidden) {
      const answers = [...document.querySelectorAll('#sheet [data-c]')];
      if (answers.length) {
        any(answers).click();
        [...document.querySelectorAll('#sheet button')].find(b => !b.dataset.c && seesIt(b))?.click();
        seen.questions++;
        return;
      }
      const r = luck();
      if (r < 0.3) {
        U.back();
        return;
      }
      if (r < 0.6) {
        document
          .elementFromPoint(innerWidth / 2, innerHeight * 0.4)
          .dispatchEvent(new MouseEvent('click', { bubbles: true }));
        return;
      }
      press(any([...document.querySelectorAll('#sheet button')].filter(b => seesIt(b) && !NEVER.test(b.textContent))));
      return;
    }
    if (A.apart && luck() < 0.02) {
      A.leave();
      return;
    }
    if (A.atGate) return;
    if (A.tale && A.phase !== 'place') {
      press($(luck() < 0.8 ? '#point' : '#anew'));
      return;
    }
    if (A.phase !== 'place') {
      if (luck() < 0.012 && G.tellings(S).length) {
        seen.tales++;
        A.toTale(any(G.tellings(S)));
        return;
      }
      if (luck() < 0.012 && S.doors.giant) {
        seen.gate++;
        A.toGate();
        return;
      }
      if (luck() < 0.003 && G.rekindleGain(S)) {
        seen.again++;
        A.rekindle();
        return;
      }
      if (luck() < 0.03 && first > 1) A.arrange();
    }
    // rich enough to buy whatever it presses
    for (const [k, n] of [
      ['silver', 1e15],
      ['iron', 1e6],
      ['marks', 1e4],
      ['embers', 50],
    ])
      S[k] = Math.max(S[k] || 0, n);
    while (S.fire * 8 < S.best) {
      S.embers = 1e9;
      if (!G.feed(S)) break;
    }
    for (const id in S.heroes)
      if (luck() < 0.3) S.heroes[id].lv = Math.max(S.heroes[id].lv, Math.min(G.cap(S), S.best + 6));
    if (A.phase === 'place') {
      const P = A.band;
      if (first > 1 && luck() < 0.7) {
        seen.shuffled++;
        for (const id in P.board) if (luck() < 0.5) G.place(P, id);
        for (let i = 0; i < 9; i++) G.place(P, any(G.owned(P)), [Math.floor(luck() * 3), Math.floor(luck() * 5)]);
        A.replaced();
      }
      if (!Object.keys(P.board).length) {
        G.place(P, G.owned(P)[0], [1, 2]);
        A.replaced();
      }
      if (U.look) {
        U.look = false;
        U.build(true);
      }
      $('#go')?.click();
      return;
    }
    // the magpie, once she is where a finger can reach her
    if (LF.magpie.fly && luck() < 0.5) {
      const cv = $('#scene'),
        b = cv.getBoundingClientRect(),
        [x, y] = LF.scene.toScreen(...LF.magpie.at),
        at = { clientX: b.left + x, clientY: b.top + y, pointerId: 1, bubbles: true },
        n = S.tally.purses;
      if (x > 8 && x < b.width - 8 && document.elementFromPoint(at.clientX, at.clientY) === cv) {
        for (const e of ['pointerdown', 'pointerup']) cv.dispatchEvent(new PointerEvent(e, at));
        if (S.tally.purses > n) seen.caught++;
        else S.forgot = `can’t catch the magpie (${A.phase})`;
        return;
      }
    }
    // whatever floats where a finger can reach it
    if (M.open && ['wait', 'look'].includes(M.phase) && luck() < 0.6)
      for (const t of M.afloat) {
        const [x, y] = M.lies(t),
          b = M.cv.getBoundingClientRect(),
          at = {
            clientX: b.left + (x - M.x) * M.z + M.w / 2,
            clientY: b.top + (y - M.y) * M.z + M.ay - 14,
            pointerId: 1,
            bubbles: true,
          };
        if (document.elementFromPoint(at.clientX, at.clientY) !== M.cv) continue;
        for (const e of ['pointerdown', 'pointerup']) M.cv.dispatchEvent(new PointerEvent(e, at));
        if (S.found[t.id]) seen.fished++;
        else S.forgot = `can’t fish out ${t.id} (${M.phase})`;
        return;
      }
    // the boat waits for the word, and so does whoever beat them
    if (LF.sail.stay && luck() < 0.6) {
      press($('#rivergo'));
      return;
    }
    if (S.wall && S.stage !== S.wall && luck() < 0.15) press($('#retry'));
    if (luck() < 0.3) press(any([...document.querySelectorAll('[data-tab]')].filter(seesIt)));
    if (luck() < 0.5)
      press(
        any(
          [...document.querySelectorAll('#app button, #sheet button')].filter(
            b => seesIt(b) && !NEVER.test(b.textContent),
          ),
        ),
      );
  };
};
await settle(first, chance);

/* top: the furthest since the last new start. Whoever loses for long gets weaker foes, and after four times it counts as stuck */
let dice = (chance * 104729) % 233280,
  far = 0,
  top = 0,
  starts = 0,
  waited = 0,
  stuck = 0;
const luck = () => (dice = (dice * 9301 + 49297) % 233280) / 233280;
while (Date.now() - began < seconds * 1000 - 2500) {
  if (luck() < 0.03) {
    const so = await page.evaluate(
      gap => {
        seen.closed++;
        localStorage.setItem('play.clock', V.base + V.now + gap);
        return { seen, soft, pressed: [...pressed] };
      },
      luck() < 0.5 ? 4000 : luck() * 20 * 3600e3,
    );
    await page.reload();
    await page.waitForFunction(() => globalThis.LF?.app?.S);
    await settle(first, chance + so.seen.closed, so);
  }
  const now = await page.evaluate(async () => {
    const S = LF.app.S;
    for (let i = 0; i < 5; i++) {
      live();
      V.step(1000);
      await new Promise(r => V.really(r, 0));
    }
    await Promise.race([LF.sail.warm(S.stage), new Promise(r => V.really(r, 400))]);
    const sheet = document.querySelector('#sheet'),
      phase = LF.app.phase,
      busy = LF.tale.on
        ? 'a scene'
        : !sheet.hidden
          ? sheet.textContent.slice(0, 60)
          : /place|march|fight/.test(phase)
            ? ''
            : phase;
    if (!busy && LF.game.unanswered(S))
      S.forgot = 'walks on without an answer to the question of ' + LF.game.unanswered(S);
    else if (!busy && S.owed) S.forgot = 'still owes the pay of the last night';
    return { stage: S.stage, starts: seen.again, lost: S.tries, phase, busy, forgot: S.forgot };
  });
  if (now.forgot) {
    g.faults.set(`${now.forgot}, stage ${now.stage}`, 1);
    break;
  }
  far = Math.max(far, now.stage);
  if (now.stage > top || now.starts > starts) {
    top = now.stage;
    starts = now.starts;
    waited = 0;
  } else if (++waited === 40) {
    waited = 0;
    stuck++;
    console.log(`No further than stage ${top} for 200 seconds, lost there ${now.lost} times: ${now.phase} ${now.busy}`);
    await page.screenshot({ path: path.join(OUT, `play-${first}-stuck.png`) });
    if (stuck > 3) break;
    await page.evaluate(() => {
      soft *= 0.5;
    });
  }
  if (far > last && !now.busy) break;
}
const end = await page.evaluate(() => {
  window.gc?.();
  const n = seen.seconds;
  return `${Math.round(n / 60)} minutes of play, ${JSON.stringify({ ...seen, seconds: undefined })}, ${pressed.size} different buttons, ${document.querySelectorAll('*').length} things on the page, ${Math.round(performance.memory.usedJSHeapSize / 1e6)} MB`;
});
console.log(`Stage ${first} to ${far} in ${Math.round((Date.now() - began) / 1000)} s: ${end}`);
process.exit((await g.close()) || stuck > 3 ? 1 : 0);
