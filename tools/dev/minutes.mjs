/* minutes.mjs [minutes] [from minute] [columns]: the first minutes of a new game in pictures, some fifty times faster than life. It plays like somebody attentive who has never seen the game:
   reads what is said, taps what lights up, raises the band when there is silver, looks into every new tab. Each time something shows up for the first time (a scene, a card, a word from Kraka, a tab, a button) there is a picture,
   and the list says at which minute and what was new. So it shows what a new player meets, in which order, and where nothing new happens for too long. W=360 H=640, LARGE=1: another screen, larger text.
   Large names over the board fade by the computer's own clock, so in these pictures they stay longer than they do in life.
   Every whole minute it notes how things stand, so that a later run can begin there: minutes.mjs 12 9 starts at minute 9 if an earlier run came that far */
import fs from 'fs';
import path from 'path';
import { OUT, open, sheet } from './browser.mjs';
import { clock } from './clock.mjs';

const [until = 15, from = 0, columns = 5] = process.argv.slice(2).map(Number),
  E = process.env,
  g = await open({ size: [+(E.W || 390), +(E.H || 844)], dots: 2, early: clock, wait: -1 }),
  { page } = g,
  note = n => path.join(OUT, `minute-${n}.json`),
  really = ms => page.evaluate(ms => new Promise(r => V.really(r, ms)), ms);

const sitDown = ({ large, so }) => {
  V.now = so?.now || V.now;
  V.step(1200);
  const A = LF.app,
    U = LF.ui,
    $ = q => document.querySelector(q),
    all = q => [...document.querySelectorAll(q)],
    met = new Set(so?.met);
  Object.assign(A.S.settings, { sound: false, music: false, large });
  A.applySettings();
  A.tune = () => {};
  // drawing is the slow part, so only what is looked at is drawn
  for (const o of [LF.scene, LF.sail]) {
    const draw = o.draw;
    o.draw = function () {
      if (window.wet) draw.call(this);
    };
  }
  const P = CanvasRenderingContext2D.prototype;
  for (const k of ['drawImage', 'fill', 'stroke', 'fillRect', 'fillText', 'strokeText']) {
    const f = P[k];
    P[k] = function (...a) {
      if (window.wet || !this.canvas.isConnected) return f.apply(this, a);
    };
  }
  const seen = e => {
      if (!e || !e.checkVisibility()) return false;
      const b = e.getBoundingClientRect();
      return b.width > 2 && b.height > 2;
    },
    plain = s =>
      s
        .replace(/[\d.,]+[KMB]?/g, '#')
        .replace(/\s+/g, ' ')
        .trim()
        .slice(0, 90);
  /* everything on the screen that has a name */
  const here = () => {
    const out = [];
    if (LF.tale.on) return ['scene ' + LF.tale.now.s.id];
    if (seen($('#sheet'))) return ['card ' + plain($('#sheet').innerText)];
    if (LF.sail.open) out.push('map of ' + $('#place').textContent);
    if (seen($('#wall'))) out.push('beaten: ' + plain($('#wall').innerText));
    if (seen($('#note'))) out.push('said: ' + plain($('#note').innerText));
    if (seen($('#title'))) out.push('title: ' + plain($('#title').innerText));
    if (U.tab) out.push('tab ' + U.tab);
    for (const b of all('#app button'))
      if (seen(b) && !b.closest('#sheet, #strip, #wall, #tale, #bonds'))
        out.push(
          'button ' +
            (b.dataset.tab ? b.dataset.tab : b.id || plain(b.innerText || b.getAttribute('aria-label') || '')) +
            (b.classList.contains('ready') || b.classList.contains('call') ? ' lit' : ''),
        );
    for (const b of all('#tabs [data-tab] em')) if (seen(b)) out.push('dot on ' + b.parentNode.dataset.tab);
    for (const id in A.S.heroes) out.push('hero ' + id);
    for (const id in A.S.found) out.push('fished out ' + id);
    if (LF.magpie.fly) out.push('a magpie');
    if (A.S.tally.purses) out.push('caught her ' + (A.S.tally.purses > 1 ? 'again' : ''));
    return out;
  };
  window.heard = [];
  window.how = () => ({ now: V.now, met: [...met], kept: { ...localStorage } });
  window.fresh = () => {
    const now = here().filter(k => !met.has(k));
    now.forEach(k => met.add(k));
    return now;
  };
  let wait = 0,
    was = '',
    inTab = 0,
    looked = {},
    raised = 0,
    tried = '', // the line-up in the last tale
    shift = 0;
  const tap = (e, rest = 1) => {
    if (!e || e.disabled || !seen(e)) return false;
    e.click();
    wait = rest;
    return true;
  };
  /* what somebody does in half a second. They need time to read before they do it */
  window.live = () => {
    const S = A.S,
      now = LF.tale.on
        ? 'scene' + LF.tale.now.s.id + LF.tale.i
        : seen($('#sheet'))
          ? 'card' + $('#sheet').innerText.slice(0, 40)
          : A.placing
            ? 'place'
            : LF.sail.stay
              ? 'map'
              : LF.ui.down
                ? 'beaten'
                : 'road';
    if (now !== was) {
      was = now;
      const words = LF.tale.on
        ? $('#tale p').textContent
        : seen($('#sheet'))
          ? $('#sheet').innerText
          : now === 'beaten'
            ? $('#wall').innerText
            : '';
      wait = 1 + words.length * 0.035;
    }
    if ((wait -= 0.5) > 0) return;
    if (LF.tale.on) {
      LF.tale.step();
      return;
    }
    if (seen($('#sheet'))) {
      const pick = $('#sheet [data-c="settle"]');
      if (pick) pick.click();
      if (A.tale && $('#sheet .call')) heard.push('gets up again');
      if (A.tale && tap($('#sheet .call') || $('#sheet [data-ask]') || $('#sheet [data-go]'), 1.5)) return;
      if (
        tap(
          [...all('#sheet .btn.go, #sheet .btn.big, #sheet [data-yes]'), ...all('#sheet .btn')].find(
            b => seen(b) && !b.disabled,
          ),
          1.5,
        )
      )
        return;
      document.elementFromPoint(innerWidth / 2, innerHeight * 0.4).click();
      wait = 1.5;
      return;
    }
    // Kraka tells of a boss again. Whoever loses with a line-up tries another one, until the band is strong enough
    if (A.tale) {
      if ($('#leave').classList.contains('ready') && tap($('#leave'), 1)) {
        heard.push('gets up again');
        return;
      }
      if (!A.placing) return;
      const P = A.band,
        G = LF.game,
        known = G.given(A.S, A.tale.n),
        wrong = known.find(([id, at]) => P.board[id] + '' !== at + ''),
        free = G.owned(P).filter(id => !known.some(k => k[0] === id));
      // whoever Kraka has named goes where she says. Then the others trade squares until it works
      if (wrong || (G.boardKey(P) === tried && free.length)) {
        if (wrong) G.place(P, ...wrong);
        else {
          let at;
          do at = [shift % 3, (shift * 2 + Math.floor(shift / 15)) % 5];
          while (++shift && known.some(k => k[1] + '' === at + ''));
          G.place(P, free[shift % free.length], at);
        }
        A.replaced();
        wait = 1.5;
        return;
      }
      tried = G.boardKey(P);
      tap($('#go'), 2);
      return;
    }
    if (A.placing) {
      const bench = LF.game.owned(S).filter(id => !S.board[id]),
        free = LF.game.places(S) - Object.keys(S.board).length;
      if (!Object.keys(S.board).length) {
        LF.game.place(S, 'ragna', [2, 2]);
        A.replaced();
        wait = 2;
        return;
      }
      // the move that wins, as Kraka has named it
      if (U.way?.key === LF.game.boardKey(S)) {
        LF.game.place(S, U.way.id, U.way.at);
        A.replaced();
        wait = 2;
        return;
      }
      if (bench.length && free > 0) {
        tap($('#auto'), 2);
        return;
      }
      tap($('#go'), 2);
      return;
    }
    // something floats by: out with it, and read what it is
    if (LF.sail.phase === 'wait')
      for (const t of LF.sail.afloat) {
        const M = LF.sail,
          [x, y] = M.lies(t),
          b = M.cv.getBoundingClientRect(),
          at = {
            clientX: b.left + (x - M.x) * M.z + M.w / 2,
            clientY: b.top + (y - M.y) * M.z + M.ay - 14,
            pointerId: 1,
            bubbles: true,
          };
        if (document.elementFromPoint(at.clientX, at.clientY) !== M.cv) continue;
        M.cv.dispatchEvent(new PointerEvent('pointerdown', at));
        wait = 3;
        return;
      }
    if (LF.sail.stay && tap($('#rivergo'), 1)) return;
    if (U.down) {
      if (tap($('#wall .go'), 1) || tap($('#wall [data-do="fire"]'), 1)) return;
      if (U.way && tap($('#wall [data-do="arrange"]'), 1)) return;
      if ($('.q.every.call') && tap($('.q.every'), 2)) return;
      tap($('#wall [data-do="earn"]'), 1);
      return;
    }
    if (LF.sail.open || !/march|fight/.test(A.phase)) return;
    // she needs a moment to be noticed
    if (LF.magpie.fly?.t > 1.6 && LF.magpie.fly.t < 6) {
      const cv = $('#scene'),
        b = cv.getBoundingClientRect(),
        [x, y] = LF.scene.toScreen(...LF.magpie.at);
      cv.dispatchEvent(
        new PointerEvent('pointerdown', { clientX: b.left + x, clientY: b.top + y, pointerId: 1, bubbles: true }),
      );
      wait = 1.5;
      return;
    }
    if ($('#retry').classList.contains('ready') && tap($('#retry'), 1)) return;
    // somebody new sits on the bench, and there is room
    if (
      LF.game.owned(S).some(id => !S.board[id]) &&
      LF.game.places(S) > Object.keys(S.board).length &&
      tap($('#arrange'), 2)
    )
      return;
    // there is a faster way, says the plate: down to the fire. Or another line-up wins: they go once more, and then Kraka names it
    const way = U.behind && U.aim(S).way,
      waits = way === 'levels';
    if (way === 'burn' && !U.tab && U.age > 6 && tap($('#goal'), 3)) {
      heard.push('goes to the fire');
      inTab = 0;
      return;
    }
    if (way === 'move' && U.told === S.wall && !U.tab && U.age > 6 && tap($('#retry'), 1)) return;
    // time for a tale: the book lies there, and nothing else is going on
    if (seen($('#tell')) && waits && ($('#tell.call') || U.age > 25) && LF.magpie.in > 3) {
      tap($('#tell'), 2);
      return;
    }
    const mug = U.tab === 'saga' && waits && all('.mugs button:not(.whole)').at(-1);
    if (mug) {
      heard.push(`sits down. ${$('#goal').innerText.replace(/\s+/g, ' ')}`);
      mug.click();
      wait = 3;
      return;
    }
    if (U.tab) {
      if (inTab++ < 4) {
        const b = all('#panel .btn').find(
          b => seen(b) && !b.disabled && !b.classList.contains('dark') && !/Raise the band/.test(b.textContent),
        );
        if (tap(b, 3)) return;
      }
      tap($('#shut'), 1);
      return;
    }
    if (++raised > 5 && tap($('#strip .every'), 1)) {
      raised = 0;
      return;
    }
    // a tab that is new, or has a dot on it, is worth a look, though not all the time
    const t = all('#tabs [data-tab]').find(
      b =>
        (b.classList.contains('new') || seen(b.querySelector('em'))) && V.now - (looked[b.dataset.tab] || -1e9) > 60e3,
    );
    if (t) {
      looked[t.dataset.tab] = V.now;
      inTab = 0;
      tap(t, 3);
    }
  };
};
let begin = Math.floor(from);
while (begin > 0 && !fs.existsSync(note(begin))) begin--;
const so = begin ? JSON.parse(fs.readFileSync(note(begin), 'utf8')) : null;
if (so)
  await page.addInitScript(kept => {
    for (const k in kept) localStorage.setItem(k, kept[k]);
  }, so.kept);
await page.goto(g.url);
await page.waitForFunction(() => globalThis.LF?.app?.S);
await really(700);
await page.evaluate(sitDown, { large: !!E.LARGE, so });

let shots = [],
  told = [],
  part = 0,
  last = begin,
  minute = begin,
  noted = begin,
  stage = 0;
const flush = async () => {
  if (!shots.length) return;
  console.log(await sheet(g, 'minutes-' + ++part, shots, columns));
  console.log(told.join('\n'));
  shots = [];
  told = [];
};
while (minute < until) {
  const now = await page.evaluate(async () => {
    let fresh = [];
    for (let i = 0; i < 6 && !fresh.length; i++) {
      live();
      V.step(500);
      await new Promise(r => V.really(r, 0));
      fresh = window.fresh();
    }
    return { fresh, minute: V.now / 60e3, stage: LF.app.S.stage, best: LF.app.S.best, heard: heard.splice(0) };
  });
  minute = now.minute;
  for (const s of now.heard) told.push(`      ${minute.toFixed(1)} min: ${s}`);
  if (Math.floor(minute) > noted) {
    noted = Math.floor(minute);
    await page.evaluate(() => LF.save.store(LF.app.S));
    fs.writeFileSync(note(noted), JSON.stringify(await page.evaluate(() => how())));
  }
  if (now.stage !== stage) {
    if (now.stage > stage && now.stage % 10 === 1 && stage)
      told.push(`      ${minute.toFixed(1)} min: stage ${now.stage}`);
    stage = now.stage;
  }
  if (!now.fresh.length || minute < from) continue;
  await page.evaluate(async () => {
    await Promise.race([
      Promise.all([LF.sail.warm(LF.app.S.stage), document.fonts.ready]),
      new Promise(r => V.really(r, 300)),
    ]);
    window.wet = true;
    V.step(34);
    window.wet = false;
    await new Promise(r => V.really(r, 260));
  });
  shots.push(await page.screenshot());
  told.push(
    `${String(shots.length).padStart(3)}  ${minute.toFixed(1)} min, stage ${now.stage}${minute - last > 0.5 ? ` (${Math.round((minute - last) * 60)} s after the last new thing)` : ''}: ${now.fresh.join(' | ')}`,
  );
  last = minute;
  if (shots.length === columns * 2) await flush();
}
await flush();
process.exit((await g.close()) ? 1 : 0);
