/* dark.mjs: a phone can go dark at any moment, for a minute or for a night, and the system may close the game meanwhile. Nothing the player has earned or been asked may be lost by it,
   and nobody goes to the next level before the player has said so. Every line below is one such moment. Ends with a fault when something is not as it should be */
import { open } from './browser.mjs';

/* a clock that can jump, also from one start of the game to the next, and a phone that can go dark */
const clock = () => {
  const now = Date.now.bind(Date),
    key = 'dark.clock';
  let ahead = +(localStorage.getItem(key) || 0),
    dark = false;
  Date.now = () => now() + ahead;
  Object.defineProperty(document, 'hidden', { get: () => dark });
  window.later = ms => localStorage.setItem(key, (ahead += ms));
  window.sleep = ms => {
    for (dark of [true, false]) {
      document.dispatchEvent(new Event('visibilitychange'));
      if (dark) later(ms);
    }
  };
};
const HOUR = 3600e3,
  g = await open({ dots: 1, early: clock }),
  { page } = g,
  wait = ms => page.waitForTimeout(ms);
let wrong = 0;
const check = (what, ok, more = '') => {
  if (!ok) wrong++;
  console.log(`${ok ? 'yes ' : 'NO  '} ${what}${ok ? '' : ' ' + JSON.stringify(more)}`);
};
/* a band that stands before a stage, with the next fight an easy one */
const begin = (stage, strong = 60) =>
  page.evaluate(
    ([stage, strong]) => {
      const A = LF.app,
        G = LF.game;
      LF.tale.end();
      if (!document.querySelector('#sheet').hidden) LF.ui.close();
      localStorage.removeItem('longfire.save');
      A.S = G.fresh();
      const S = A.S;
      for (let n = 1; n < stage; n++) {
        S.best = n;
        if (LF.cairn(n).boss) G.bossFirst(S, n);
        if (n % 50 === 0) G.choose(S, LF.cairn(n).hall.id, 'settle');
      }
      G.join(S);
      Object.assign(S, { stage, runBest: S.best, fire: 200 });
      S.tally.clears = stage;
      for (const id in S.heroes) S.heroes[id].lv = strong;
      LF.tale.catchUp(S);
      A.placing = false;
      A.enter(true);
      LF.ui.build();
      LF.save.store(S);
    },
    [stage, strong],
  );
/* the system closes the game, and the player opens it again some time later */
const again = async (ms = 0) => {
  await page.evaluate(ms => {
    LF.save.store(LF.app.S);
    LF.save.store = () => {}; // closed: nothing is written any more
    later(ms);
  }, ms);
  await page.reload();
  await page.waitForFunction(() => globalThis.LF?.app?.S);
  await wait(900);
};
const see = (f, q) => page.evaluate(f, q),
  asked = () => see(() => !!document.querySelector('#sheet [data-c]') && !document.querySelector('#sheet').hidden),
  told = () => see(() => !!document.querySelector('#sheet .kraka') && !document.querySelector('#sheet').hidden),
  purse = () => see(() => LF.app.S.silver),
  goesOn = async () => {
    for (let i = 0; i < 60; i++) {
      if (await see(() => ['march', 'fight'].includes(LF.app.phase) && !LF.sail.open)) return true;
      await see(() => LF.sail.skip?.());
      await wait(200);
    }
    return false;
  },
  dark = async hours => {
    await page.evaluate(ms => sleep(ms), hours * HOUR);
    await wait(400);
  },
  take = async () => {
    await page.click('#sheet .btn.big');
    await wait(400);
  },
  tap = async () => {
    for (let i = 0; i < 90 && (await see(() => LF.tale.on)); i++) {
      await see(() => document.querySelector('#tale').click());
      await wait(40);
    }
  };
/* wins the fight in front of the band, and taps through whatever is said until the question stands there */
const win = async () => {
  await see(() => {
    const A = LF.app;
    A.S.settings.speed = 2;
    for (let i = 0; i < 4000 && !['won', 'choice', 'lost'].includes(A.phase); i++) A.advance(0.05);
  });
  // the last blow on a boss takes its time
  for (let i = 0; i < 25; i++) {
    await tap();
    if (await see(() => !LF.tale.on && (LF.sail.open || !document.querySelector('#sheet').hidden))) break;
    await wait(200);
  }
  await wait(300);
};
const answer = async w => {
  await page.click(`#sheet [data-c="${w}"]`);
  await page.click('#sheet .btn.big');
  await wait(300);
  await tap();
  await wait(600);
};

/* the boat waits on the map for the player's word */
const waits = () => see(() => LF.sail.phase === 'wait' && !document.querySelector('#rivergo').hidden),
  waiting = async () => {
    for (let i = 0; i < 40 && !(await waits()); i++) await wait(100);
    return waits();
  },
  cast = async () => {
    if (await waiting()) await page.tap('#rivergo');
  };
const mouth = () => see(() => [LF.sail.hall, LF.sail.at, LF.sail.phase].join());
/* the moments below, one after the other. Each has the game to itself */
const moments = [];

/* ---------- the question at the end of a hall ---------- */
moments.push(async () => {
  await begin(50);
  await win();
  check('Fenrir falls, and the question is there', await asked(), await see(() => [LF.app.phase, LF.app.S.stage]));
  await again();
  check('closed at the question, opened at once: it is asked again', await asked());
  await again(9 * HOUR);
  check('closed at the question for a night: first the telling', await told());
  check('nobody went on without an answer', await see(() => LF.app.S.best === 50), await see(() => LF.app.S.best));
  await take();
  await tap();
  check('then the question', await asked());
  await dark(2);
  check('dark for two hours at the question: a telling again', await told());
  await take();
  check('and the question again', await asked());
  await answer('settle');
  check('the answer counts', await see(() => LF.app.S.choices.fellsend === 'settle' && LF.app.S.people === 12));
  check('and nobody asks twice', !(await asked()));
  check('the band goes on', await goesOn(), await see(() => LF.app.phase));
  await again();
  check('nor after the next start', !(await asked()));

  await page.reload();
  await wait(1500);
  await begin(50);
  await see(() => {
    const A = LF.app;
    for (let i = 0; i < 4000 && A.phase !== 'choice'; i++) {
      if (LF.tale.on) LF.tale.end();
      A.advance(0.05);
    }
    A.rekindle();
  });
  await tap();
  await wait(300);
  check('they start over before the question has come: it comes first', await asked(), await see(() => LF.app.phase));
  check('and the fire has not burned down', await see(() => LF.app.S.runs === 0 && LF.app.S.stage === 51));
});

/* ---------- somebody joins on the road ---------- */
moments.push(async () => {
  const hisCard = () => see(() => !!document.querySelector('#strip [data-id="bersi"]')),
    hisScene = async () => {
      for (let i = 0; i < 40 && !(await see(() => LF.tale.on)); i++) await wait(100);
      return see(() => LF.tale.on && LF.tale.now.s.id === 'bersi_joins');
    };
  await page.reload();
  await wait(1500);
  await begin(3);
  check(
    'Bersi has joined, but nobody has met him: no card',
    (await see(() => !!LF.app.S.heroes.bersi && !LF.tale.on)) && !(await hisCard()),
  );
  await again();
  await cast();
  check('closed before the scene: the scene still comes', await hisScene());
  check('and until then there is no card', !(await hisCard()));
  await tap();
  await wait(700);
  check('then he stands there large', await see(() => !!document.querySelector('#sheet .burn')));
  await wait(1200);
  await page.click('#sheet .burn');
  await wait(500);
  check('and after that he has his card', await hisCard(), await see(() => LF.app.newcomers));
});

/* ---------- a hall that is won while the player is away ---------- */
moments.push(async () => {
  await begin(98);
  await dark(8);
  check('won in the night: the telling', (await told()) && (await see(() => LF.app.S.best === 100)));
  await again();
  check('closed before it was read: the question is still asked', await asked());
  await answer('raid');
  check('and answered', await see(() => LF.app.S.choices.keelroof === 'raid'));
  check('the band goes on', await goesOn(), await see(() => LF.app.phase));
});

/* ---------- the same with no fight won since the start ---------- */
moments.push(async () => {
  await begin(149);
  await again(8 * HOUR);
  await take();
  await answer('settle');
  check('won in the night, answered in the morning: the band goes on', await goesOn(), await see(() => LF.app.phase));
});

/* ---------- past the fires they know ---------- */
moments.push(async () => {
  const ride = async () => {
      await begin(61);
      await see(() => {
        Object.assign(LF.app.S, { runs: 1, stage: 13, runBest: 12 });
        LF.app.enter(true);
      });
      await win();
      return on(15);
    },
    on = async stage => {
      for (let i = 0; i < 100; i++) {
        if (await see(stage => LF.app.S.stage >= stage && !!LF.sail.by, stage)) return true;
        await wait(60);
      }
      return false;
    };
  check('on ground they know the ship goes past the fires', await ride(), await see(() => LF.sail.phase));
  await dark(1 / 120);
  check(
    'dark for half a minute on the way: it goes on',
    await on(17),
    await see(() => [LF.app.S.stage, LF.sail.phase]),
  );
  check('they get out at the boss', (await goesOn()) && (await see(() => LF.app.S.stage === 20)));
  await ride();
  await again(60e3);
  check(
    'closed on the way: what they passed is behind them',
    await see(() => LF.app.S.stage >= 15 && LF.app.S.runBest === LF.app.S.stage - 1),
    await see(() => [LF.app.S.stage, LF.app.S.runBest]),
  );
  await ride();
  await dark(2);
  await take();
  check(
    'two hours on the way: the band goes on behind the boss',
    (await goesOn()) && (await see(() => LF.app.S.stage > 20)),
  );
});

/* ---------- the boat waits for the word ---------- */
moments.push(async () => {
  await begin(13);
  await win();
  const earned = await purse();
  check('after a win the boat waits on the map', await waits(), await see(() => [LF.app.phase, LF.sail.phase]));
  await wait(5000);
  check('and goes on waiting', (await waits()) && (await see(() => LF.app.phase === 'sail')));
  check('and they earn while it does', (await purse()) > earned);
  await page.tap('#where');
  await wait(500);
  check('the river can be looked along meanwhile', await see(() => LF.sail.phase === 'look'));
  await page.tap('#rivershut');
  await wait(500);
  check('and the boat still waits', await waits(), await see(() => [LF.app.phase, LF.sail.phase]));
  await dark(1 / 120);
  check('dark for half a minute: it still waits', await waits());
  await again();
  check('closed and opened again: it still waits', await waiting(), await see(() => [LF.app.phase, LF.app.S.stage]));
  await page.tap('#rivergo');
  check('a tap, and the boat sails', await see(() => LF.sail.phase === 'sail'));
  check('and the next level begins', (await goesOn()) && (await see(() => LF.app.S.stage === 14)));
  await see(() => {
    const A = LF.app;
    while (A.phase !== 'fight') A.advance(0.05);
    for (const u of A.battle.units) if (u.side) u.atk = u.hp = u.max = 1e30;
    for (let i = 0; i < 9000 && A.phase !== 'lost'; i++) A.advance(0.05);
  });
  await wait(400);
  check('beaten: they fall back one', await see(() => LF.app.S.stage === 13 && LF.app.S.wall === 14));
  const card = () =>
    see(() => !document.querySelector('#wall').hidden && !!document.querySelector('#wall b').textContent);
  check('and a card says how close it was', await card());
  check('the same again is not on offer', await see(() => document.querySelector('#wall [data-do="again"]').disabled));
  await see(() => {
    for (let i = 0; i < 900 && LF.app.phase === 'lost'; i++) LF.app.advance(0.05);
  });
  check('left alone they go and earn', !(await card()) && (await see(() => LF.app.phase === 'march')));
  await see(() => {
    const A = LF.app;
    LF.sail.trip = () => (window.sailed = true);
    for (let k = 0, i = 0; k < 30 && i < 90000; i++) {
      const was = A.phase;
      A.advance(0.05);
      if (A.phase === 'won' && was !== 'won') k++;
    }
  });
  check('and earn there until they are sent again', await see(() => LF.app.S.stage === 13 && !window.sailed));
  // the button turns red when that fight would be won, and not before
  const red = async more => {
    await see(more => {
      for (const id in LF.app.S.board) LF.app.S.heroes[id].lv += more;
    }, more);
    await wait(500);
    return see(() => document.querySelector('#retry').classList.contains('ready'));
  };
  await see(() => {
    const S = LF.app.S;
    S.board = { ragna: [2, 2] };
    S.auto = false;
    S.fire = 1;
    LF.game.seat(S);
    for (const id in S.heroes) S.heroes[id].lv = 1;
  });
  const lacks = await see(() => {
    const q = LF.game.lacks(LF.app.S);
    for (;;) {
      const n = q.next();
      if (n.done) return n.value;
    }
  });
  check('too few levels: the button stays dark', !(await red(lacks - 1)), lacks);
  check('enough levels: it turns red', await red(1));
  await page.tap('#retry');
  await wait(300);
  check('a tap sends them back', await see(() => LF.app.S.stage === 14));
  check(
    'and they win, as promised',
    await see(() => {
      const A = LF.app;
      for (let i = 0; i < 9000 && !['won', 'lost'].includes(A.phase); i++) A.advance(0.05);
      return A.phase === 'won';
    }),
  );
});

/* ---------- with Kraka, while she tells of a boss again ---------- */
moments.push(async () => {
  const sit = async () => {
      await see(() => LF.app.toTale(10));
      for (let i = 0; i < 40 && !(await tale()); i++) await wait(100);
    },
    tale = () => see(() => LF.app.tale?.n === 10 && LF.app.placing),
    told10 = () => see(() => LF.app.S.retold[10]?.n || 0);
  await begin(13);
  await win();
  await waiting();
  await sit();
  check('from the map to a tale: Ogmund stands there', await tale());
  const before = await purse();
  await wait(2500);
  check('and the band earns meanwhile', (await purse()) > before);
  await page.click('#leave');
  check('back from it, and the boat still waits', await waiting(), await see(() => [LF.app.phase, LF.app.S.stage]));
  await sit();
  await dark(1 / 120);
  check('dark for half a minute in a tale: it goes on', await tale());
  await page.click('#go');
  await wait(300);
  await page.click('#point');
  await wait(200);
  check('the first telling is won', (await told10()) > 0, await see(() => LF.app.S.retold));
  const far = await told10();
  await again();
  check('closed before the card has come: it counts all the same', far > 0 && (await told10()) === far);
  check('and the boat waits', await waiting());
  await sit();
  await dark(2);
  check('dark for two hours in a tale: a telling of the band', (await told()) && !(await tale()));
  await take();
  await tap();
  check('and then they go on, or have a hall to decide about', (await asked()) || (await goesOn()));
  // the pictures take their time, and the fight is won meanwhile. Geri's last scene comes after the tale, not in the middle of it
  await begin(20);
  await see(() => {
    const { realm } = LF.scene;
    LF.app.tales = []; // what is said before the fight has been said
    LF.scene.realm = function (r) {
      return Promise.all([realm.call(this, r), new Promise(f => setTimeout(f, 2500))]);
    };
    LF.app.toTale(10);
    for (const u of LF.app.battle.units) if (u.side) u.hp = u.max = 1;
    for (let i = 0; i < 4000 && LF.app.phase !== 'won'; i++) LF.app.advance(0.05);
  });
  await wait(1500);
  check('while the pictures come, nobody walks on', await see(() => !LF.tale.on && !LF.sail.open && !LF.app.tale));
  await wait(1700);
  check(
    'then the tale begins, and nothing runs into it',
    (await tale()) && (await see(() => !LF.tale.on && !LF.sail.open)),
  );
  await page.click('#leave');
  for (let i = 0; i < 40 && !(await see(() => LF.tale.on)); i++) await wait(100);
  check('the scene after the fight comes when they are back', await see(() => LF.tale.now?.s.id === 'geri_after'));
  await tap();
  check('and then the boat waits', await waiting(), await see(() => [LF.app.phase, LF.app.S.stage]));
  await begin(13);
  await see(() => {
    const S = LF.app.S;
    Object.assign(S, { stage: 12, best: 13, runBest: 13, wall: 14, tries: 1 });
    LF.app.enter(true);
  });
  await sit();
  const fights = await see(() => LF.app.S.tally.clears);
  await see(() => {
    for (let i = 0; i < 700; i++) LF.app.meanwhile(0.05);
  });
  check(
    'behind a boss the band fights on while she tells',
    await see(fights => LF.app.S.tally.clears >= fights + 3 && LF.app.S.stage === 12 && LF.app.S.wall === 14, fights),
    await see(() => [LF.app.S.tally.clears, LF.app.S.stage, LF.app.S.wall]),
  );
  await page.click('#leave');
  await wait(300);
  check(
    'and is still there afterwards',
    await see(() => LF.app.phase === 'march' && LF.app.S.stage === 12 && !LF.app.tale),
  );
});

/* ---------- the boat waits where one river ends and the next one begins ---------- */
moments.push(async () => {
  await begin(50);
  await win();
  await answer('settle');
  for (let i = 0; i < 60 && !(await waits()); i++) {
    await tap();
    await wait(200);
  }
  check(
    'after a hall the boat waits at the mouth of the next river',
    (await waits()) && /^keelroof,0,/.test(await mouth()),
    await mouth(),
  );
  await page.tap('#where');
  await wait(700);
  check(
    'and that one can be looked along as well',
    await see(() => LF.sail.phase === 'look' && LF.sail.next === 1),
    await mouth(),
  );
  await page.tap('#rivershut');
  await wait(500);
  check('and the boat still waits there', await waits(), await mouth());
  await page.tap('#rivergo');
  check('and sails on a tap', (await goesOn()) && (await see(() => LF.app.S.stage === 51)));
});

/* ---------- the fire has burned down, and they wait in the hall ---------- */
moments.push(async () => {
  await begin(60, 40);
  const burn = async () => {
      await see(() => {
        const S = LF.app.S;
        Object.assign(S, { fire: 4, embers: 300, runBest: S.best });
        LF.app.rekindle();
      });
      for (let i = 0; i < 60 && !(await hall()); i++) await wait(200);
    },
    hall = () => see(() => !!document.querySelector('.ashes') && !document.querySelector('#sheet').hidden),
    fed = async () => {
      for (let i = 0; i < 40 && !(await see(() => !!document.querySelector('.ashes .btn.go'))); i++) await wait(150);
    };
  await burn();
  check('started over: they stand at the burned down fire', await hall());
  const still = await see(() => [LF.app.S.stage, LF.app.S.tally.clears, LF.app.S.fire].join());
  await wait(2500);
  await see(() => LF.ui.back());
  check(
    'and nobody sets out before the player says so',
    (await hall()) && still === (await see(() => [LF.app.S.stage, LF.app.S.tally.clears, LF.app.S.fire].join())),
  );
  await again();
  check('closed before the fire is fed: it is still there', await hall());
  await page.click('.ashes .btn');
  await wait(150);
  await again();
  check('closed in the middle of feeding it: still there', await hall(), await see(() => LF.app.S.fire));
  await dark(1 / 120);
  check('dark for half a minute: still there', await hall());
  if (!(await see(() => !!document.querySelector('.ashes .btn.go')))) await page.click('.ashes .btn');
  await fed();
  check('everything is in the fire', await see(() => LF.app.S.embers < LF.game.fireCost(LF.app.S)));
  await again();
  check('closed after that: only the door is left', await see(() => !!document.querySelector('.ashes .btn.go')));
  await page.click('.ashes .btn');
  check('they set out', (await goesOn()) && !(await hall()) && (await see(() => LF.app.S.ashes === 0)));
  check(
    'and nobody as a beginner',
    await see(() => Object.keys(LF.app.S.board).every(id => LF.app.S.heroes[id].lv > 10)),
  );
  await again();
  check('nor does the hall come back', !(await hall()));
  await see(() => (LF.app.S.best = LF.app.S.runBest = 60));
  await burn();
  const from = await see(() => LF.app.S.stage);
  await dark(8);
  check(
    'a night with the fire burned down: they have fed it and gone',
    (await told()) && (await see(from => LF.app.S.ashes === 0 && LF.app.S.stage > from, from)),
    await see(() => [LF.app.S.ashes, LF.app.S.stage]),
  );
  await take();
  await tap();
  check('and they go on', await goesOn(), await see(() => LF.app.phase));
});

/* ---------- something floats in the river ---------- */
moments.push(async () => {
  await begin(8);
  await win();
  const floats = () => see(() => LF.sail.afloat.map(t => t.id).join()),
    found = () => see(() => Object.keys(LF.app.S.found).join());
  check(
    'something lies in the water past the eighth stop',
    (await waits()) && (await floats()) === 'horse',
    await floats(),
  );
  await dark(1 / 120);
  check('dark for half a minute: it is still there', (await waits()) && (await floats()) === 'horse', await mouth());
  const poor = await purse();
  await page.touchscreen.tap(
    ...(await see(() => {
      const M = LF.sail,
        [x, y] = M.lies(M.afloat[0]),
        b = M.cv.getBoundingClientRect();
      return [b.left + (x - M.x) * M.z + M.w / 2, b.top + (y - M.y) * M.z + M.ay - 14];
    })),
  );
  await wait(200);
  check(
    'a finger fishes it out, it pays, and the boat still waits',
    (await found()) === 'horse' && (await purse()) > poor && (await waits()),
    [await found(), poor, await purse()],
  );
  await again();
  check(
    'closed right after that: it is on the shelf, and no longer in the water',
    (await found()) === 'horse' &&
      (await see(() => LF.app.S.doors.shelf === 1 && !LF.game.inWater(LF.app.S, 'fellsend', 8).length)),
  );
  await begin(9);
  await win();
  check('nobody fished it out: at the next stop it is still there', (await floats()) === 'horse', await floats());
});

/* ---------- a night's pay ---------- */
moments.push(async () => {
  await begin(20, 12);
  const before = await purse();
  await dark(8);
  const first = await see(() => LF.app.S.owed?.silver);
  check('a night away earns something', first > 0, first);
  await dark(3);
  const both = await see(() => LF.app.S.owed?.silver);
  check('put away with the telling still open: both are owed', both > first * 1.2, [first, both]);
  await take();
  const after = await purse();
  check('and both are paid', Math.abs(after - before - both) < both * 0.02, [before, both, after]);
  await dark(5);
  const owed = await see(() => LF.app.S.owed?.silver),
    had = await purse();
  await again();
  check('closed before the pay was taken: it is there at the next start', (await purse()) >= had + owed, [had, owed]);
  check('and nothing is owed any more', await see(() => !LF.app.S.owed));
});

/* dark.mjs 2/4: only the second of every four, so that four can run side by side */
const [part, of] = (process.argv[2] || '1/1').split('/').map(Number);
for (const [i, moment] of moments.entries())
  if (i % of === part - 1) {
    await page.reload();
    await page.waitForFunction(() => globalThis.LF?.app?.S);
    await wait(900);
    await moment();
  }
wrong += await g.close();
console.log(wrong ? `${wrong} things went wrong` : 'Nothing was lost.');
process.exit(wrong ? 1 : 0);
