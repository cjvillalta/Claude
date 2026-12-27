/* game.js: everything outside the fight. Levels, stars, gear, silver, embers, the longfire, falling back and trying again,
   feathers, Rekindling, raid or settle, the hall's people, and what happens while the player is away. No drawing in here. */
(() => {
  const LF = globalThis.LF,
    E = LF.economy,
    H = LF.heroes,
    KINDS = Object.keys(E.gear.kinds);
  const VERSION = 2,
    HOUR = 3600e3;
  const dayOf = ms => {
    const d = new Date(ms);
    return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
  };
  const bare = () => Object.fromEntries(KINDS.map(k => [k, 0]));
  const fresh = (now = Date.now()) => ({
    v: VERSION,
    born: now,
    seen: now,
    played: 0,
    seed: Math.floor(Math.random() * 2 ** 31),
    stage: 1,
    best: 0,
    runBest: 0,
    silver: 0,
    embers: 0,
    iron: 0,
    marks: 0,
    feathers: 0,
    fire: 1,
    runs: 0,
    heroes: { ragna: { lv: 1, n: 1 } }, // n: how many verses (copies) of them we have
    board: { ragna: [2, 2] },
    seats: { ragna: 0 },
    auto: true, // where everyone stands, and whose gear they carry
    kit: {},
    gear: [],
    named: {}, // kinds found, levels for each place, named pieces ('0.weapon': boss cairn)
    wall: 0,
    tries: 0,
    sinceTry: 0,
    wallLeft: 1,
    sameBoard: 0,
    wallBoard: '', // the cairn that beat us, how often, clears since, what it had left
    goal: null, // { n, from }: what was missing in silver when it did
    ashes: 0, // the fire has burned down, and they haven't set out again yet: the level it had
    bosses: {},
    choices: {},
    owed: null,
    order: 'guard',
    people: 0,
    jobs: { nets: 0, smithy: 0, birds: 0 },
    hour: { day: '', at: 0, n: 0 },
    day: { date: dayOf(now), n: 1 },
    doors: {},
    boats: {},
    boatDay: '',
    cub: { name: '', meals: 0, day: '', gifts: 0, boots: 0 },
    bath: {},
    called: {},
    giant: { week: '', now: 0, best: 0, tries: 0 },
    found: {}, // what has been fished out of the rivers, by name
    retold: {}, // Kraka's tellings, by the boss's stage: how many they have won, where they stood last, how often they've lost since, and how much she has given away
    stars: [], // what is open at home, and how it goes there (home.js)
    paid: [],
    ring: 0, // products handed over, and until when the Ring runs
    draws: 0,
    tally: { foes: {}, kills: {}, oaths: 0, clears: 0, silver: 0, purses: 0 },
    log: [],
    told: {},
    settings: { sound: true, music: true, calm: false, speed: 1 },
  });
  const G = { VERSION, HOUR, KINDS, fresh, dayOf }; // home.js adds what opens at Vaka later on

  /* ---------- strength ---------- */
  G.levelPower = L => E.level.growth ** (L - 1) * E.level.jump ** Math.floor(L / E.level.every);
  G.levelCost = L => E.level.cost * E.level.costGrowth ** (L - 1) * (1 + (L / E.level.bendAt) ** E.level.bend);
  G.firePower = S => E.fire.power ** (S.fire - 1);
  G.fireCost = S => Math.round(E.fire.cost * E.fire.costGrowth ** (S.fire - 1));
  G.fireSilver = S => E.fire.silver ** (S.fire - 1);
  G.cap = S => E.fire.cap + E.fire.capStep * (S.fire - 1);
  G.hoursOut = S =>
    Math.min(E.fire.hoursMax, E.fire.hours + E.fire.hoursStep * (S.fire - 1)) +
    G.cubHours(S) +
    (G.ringed(S) ? E.shop.ring.hours : 0);
  G.places = S => S.places || Math.min(E.mostPlaces, E.places + Object.keys(S.choices).length); // a relit hall adds a place at the board, up to seven. In a tale there are as many as Kraka says
  G.owned = S => LF.heroOrder.filter(id => S.heroes[id]);
  /* stars come from copies: 3 for two stars, 9 for three, 27 for four */
  G.stars = n => E.stars.at.filter(k => n >= k).length;
  G.star = (S, id) => G.stars(S.heroes[id]?.n || 1);
  G.nextStar = (S, id) => E.stars.at.find(k => k > (S.heroes[id]?.n || 1)) || 0;
  /* anyone you own fights at least at the level of your fifth-best */
  G.level = (S, id) => {
    const all = Object.values(S.heroes)
        .map(h => h.lv)
        .sort((a, b) => b - a),
      floor = all.length > 5 ? all[4] : 1;
    return Math.max(S.heroes[id].lv, floor);
  };
  G.stats = (S, id, lv = G.level(S, id)) => {
    const h = H[id],
      star = G.star(S, id),
      p = G.levelPower(lv) * G.firePower(S) * E.stars.power ** (star - 1),
      seat = S.board[id] ? S.seats[id] : -1,
      g = k => (seat >= 0 ? G.gearWorth(S, seat, k) : 1),
      w = E.forge,
      b = seat >= 0 ? G.baths(S, seat) : { sea: 0, snow: 0, soup: 0 };
    return {
      attack: h.attack * p * g('weapon') * (1 + w.sea * b.sea),
      hp: h.hp * p * g('armour') * (1 + w.snow * b.snow),
      star,
      oath: g('keepsake'),
      quick: 1 + w.soup * b.soup,
    };
  };
  G.might = (S, id) => {
    const h = H[id],
      p = G.levelPower(G.level(S, id)) * E.stars.power ** (G.star(S, id) - 1);
    return (
      p *
      ((h.attack / h.every) * 6 * (1 + (h.cleave || 0) * 0.6 + (h.burn ? h.burn.per * h.burn.seconds * 0.8 : 0)) +
        h.hp * 0.55)
    );
  };
  G.muster = S =>
    Object.entries(S.board)
      .map(([id, [c, r]]) => ({ id, c, r, lv: G.level(S, id), ...G.stats(S, id) }))
      .sort((a, b) => LF.heroOrder.indexOf(a.id) - LF.heroOrder.indexOf(b.id));

  /* ---------- gear: three pieces hang on each place on the board, so whoever takes the place takes them up ---------- */
  G.gearCost = (kind, lv) => Math.round(E.gear.kinds[kind].cost * E.gear.costGrowth ** lv);
  G.gearWorth = (S, seat, kind) =>
    S.kit[kind] ? E.gear.each ** (S.gear[seat]?.[kind] || 0) * (S.named[seat + '.' + kind] ? E.gear.named : 1) : 1;
  G.gearRows = S => {
    const n = G.places(S);
    while (S.gear.length < n) {
      const row = bare();
      for (const k of KINDS) row[k] = S.gear.length ? Math.min(...S.gear.map(g => g[k])) : 0;
      S.gear.push(row);
    }
    return S.gear.slice(0, n);
  };
  G.forge = (S, seat, kind) => {
    const c = G.gearCost(kind, S.gear[seat][kind]);
    if (!S.kit[kind] || S.iron < c) return false;
    S.iron -= c;
    S.gear[seat][kind]++;
    return true;
  };
  /* spend the iron on whatever is cheapest, again and again */
  G.forgeNext = S => {
    let best = null;
    G.gearRows(S).forEach((row, seat) => {
      for (const k of KINDS)
        if (S.kit[k]) {
          const c = G.gearCost(k, row[k]);
          if (!best || c < best.c) best = { seat, kind: k, c };
        }
    });
    return best;
  };
  G.forgeAll = S => {
    let n = 0;
    for (let b = G.forgeNext(S); b && S.iron >= b.c && n < 5000; b = G.forgeNext(S)) {
      G.forge(S, b.seat, b.kind);
      n++;
    }
    return n;
  };
  /* everyone on the board holds one place, and keeps it for as long as they stand there */
  G.seat = S => {
    const n = G.places(S),
      used = new Set();
    for (const id in S.seats)
      if (!S.board[id] || S.seats[id] >= n || used.has(S.seats[id])) delete S.seats[id];
      else used.add(S.seats[id]);
    for (const id of LF.heroOrder)
      if (S.board[id] && S.seats[id] === undefined) {
        let i = 0;
        while (used.has(i)) i++;
        S.seats[id] = i;
        used.add(i);
      }
    G.gearRows(S);
    return S.seats;
  };

  /* ---------- placing ---------- */
  const PREFER = {
    hakon: [
      [2, 2],
      [2, 1],
      [2, 3],
    ],
    bersi: [
      [2, 2],
      [2, 1],
      [2, 3],
    ],
    ragna: [
      [2, 1],
      [2, 3],
      [1, 2],
      [2, 2],
    ],
    skeggi: [
      [2, 3],
      [2, 1],
      [2, 2],
    ],
    jorunn: [
      [2, 3],
      [2, 1],
      [2, 2],
      [1, 3],
    ],
    ingolf: [
      [1, 2],
      [1, 1],
      [1, 3],
    ],
    thyra: [
      [1, 3],
      [1, 1],
      [1, 2],
      [0, 3],
    ],
    dagny: [
      [1, 2],
      [0, 2],
      [1, 1],
      [1, 3],
    ],
    groa: [
      [1, 1],
      [1, 3],
      [0, 2],
      [1, 2],
    ],
    valgard: [
      [2, 4],
      [2, 0],
      [1, 4],
      [1, 0],
    ],
    eldrid: [
      [0, 3],
      [0, 1],
      [0, 2],
      [0, 4],
    ],
    yrsa: [
      [0, 1],
      [0, 3],
      [0, 2],
      [0, 0],
    ],
  };
  const FIRST = Object.keys(PREFER); // the front line chooses first
  /* who should fight. Strength and bonds pick a shortlist, then the shortlist plays the next hard fight and the best one stands.
   It only decides who. Where they stand is the usual order, so there is always something left for the player to improve. */
  G.suggest = (S, own = G.ashore(S)) => {
    const n = Math.min(own.length, G.places(S));
    if (own.length <= n) return own;
    const M = Object.fromEntries(own.map(id => [id, G.might(S, id)])),
      list = [];
    const pick = (from, ids) => {
      if (ids.length < n) {
        for (let i = from; i <= own.length - (n - ids.length); i++) pick(i + 1, [...ids, own[i]]);
        return;
      }
      const B = LF.countBonds(ids);
      let s = 0;
      for (const id of ids) s += M[id];
      for (const b in B) s *= 1 + B[b].value * (b === 'keepers' ? 0.5 : 0.16);
      if (ids.includes('dagny')) s *= 1.12;
      else if (ids.includes('groa')) s *= 1.07;
      if (!ids.some(id => H[id].calling === 'shieldwall')) s *= 0.9;
      list.push({ ids, s });
    };
    pick(0, []);
    list.sort((a, b) => b.s - a.s);
    const at = Math.max(S.stage, S.wall || 0),
      wave = LF.waveFor(at);
    let best = null;
    for (const { ids } of list.slice(0, 14)) {
      const board = G.arrange(S, ids),
        T = { ...S, board, seats: { ...S.seats } };
      G.seat(T);
      const r = new LF.Battle({ ours: G.muster(T), wave }).finish(),
        v = (r.win ? 1 + r.bandLeft : 1 - r.left) + (ids.includes('ragna') ? 0.06 : 0);
      if (!best || v > best.v) best = { ids, v };
    }
    return best.ids;
  };
  G.arrange = (S, ids = G.suggest(S)) => {
    const taken = new Set(),
      board = {},
      rest = id =>
        H[id].reach > 2
          ? [
              [0, 2],
              [0, 1],
              [0, 3],
              [0, 4],
              [0, 0],
              [1, 0],
              [1, 4],
              [1, 2],
              [1, 1],
              [1, 3],
            ]
          : [
              [2, 0],
              [2, 4],
              [1, 1],
              [1, 3],
              [1, 0],
              [1, 4],
              [2, 2],
              [2, 1],
              [2, 3],
              [1, 2],
            ];
    for (const id of ids.slice().sort((a, b) => FIRST.indexOf(a) - FIRST.indexOf(b))) {
      const at = [...(PREFER[id] || []), ...rest(id)].find(q => !taken.has(q + ''));
      if (at) {
        taken.add(at + '');
        board[id] = at;
      }
    }
    return board;
  };
  /* who would be picked if they weren't out at sea */
  G.missed = S => {
    const sea = G.owned(S).filter(id => G.atSea(S, id)),
      best = sea.length ? G.suggest(S, G.owned(S)) : [];
    return sea.filter(id => best.includes(id));
  };
  G.autoBoard = S => {
    if (S.auto) S.board = G.arrange(S);
    G.seat(S);
  };
  /* somebody takes a square. Whoever stood there gets theirs in return, or goes to the bench and leaves them the gear of that place. Returns who that was */
  const take = (S, id, at) => {
    const was = S.board[id],
      other = Object.keys(S.board).find(o => o !== id && S.board[o] + '' === at + '');
    if (other && was) S.board[other] = was;
    else if (other) {
      delete S.board[other];
      S.seats[id] = S.seats[other];
      delete S.seats[other];
    }
    S.board[id] = at;
    G.seat(S);
    return other;
  };
  /* move a hero to a square (or to the bench with at = null). Two heroes on one square swap. Returns what happened. */
  G.place = (S, id, at) => {
    const was = S.board[id];
    S.auto = false;
    if (!at) {
      if (!was || Object.keys(S.board).length < 2) return 'stay';
      delete S.board[id];
      G.seat(S);
      return 'bench';
    }
    const [c, r] = at;
    if (c < 0 || c > 2 || r < 0 || r > 4) return 'stay';
    if (G.atSea(S, id)) return 'sea';
    const full = Object.keys(S.board).length >= G.places(S) && !Object.values(S.board).some(q => q + '' === at + '');
    if (!was && full) return 'full';
    const other = take(S, id, [c, r]);
    G.ashoreAgain(S, id);
    return other ? 'swap' : was ? 'move' : 'join';
  };
  G.boardKey = S =>
    Object.entries(S.board)
      .map(([id, at]) => id + at)
      .sort()
      .join();

  /* ---------- what a clear is worth ---------- */
  G.hurry = S => S.runs > 0 && S.runBest < S.best; // after a Rekindling, until the old best is passed
  G.hourLeft = (S, now = Date.now()) => (S.hour.at ? Math.max(0, S.hour.at + E.wolfsHour.ms - now) : 0);
  G.hoursADay = (S, now) => 1 + (G.ringed(S, now) ? E.shop.ring.wolfsHours : 0);
  G.hourReady = (S, now = Date.now()) =>
    Object.keys(S.choices).length > 0 &&
    (S.hour.day !== dayOf(now) || (S.hour.n || 1) < G.hoursADay(S, now)) &&
    !G.hourLeft(S, now);
  G.startHour = (S, now = Date.now()) => {
    if (!G.hourReady(S, now)) return false;
    S.hour = { day: dayOf(now), at: now, n: S.hour.day === dayOf(now) ? (S.hour.n || 1) + 1 : 1 };
    return true;
  };
  G.silverBonus = S => G.fireSilver(S) * (G.hurry(S) ? E.rekindle.silver : 1);
  G.jobBonus = (S, job) => 1 + E.people.each * (S.jobs[job] || 0);
  G.silverFor = (S, n, now) => LF.stageRow(n).silver * G.silverBonus(S) * (G.hourLeft(S, now) ? E.wolfsHour.times : 1);
  G.ironHour = S => 8 * 1.01 ** S.best * E.flow.iron * G.jobBonus(S, 'smithy');
  G.marksHour = S => E.marks.hour * E.flow.marks * G.jobBonus(S, 'birds');
  G.payOf = (S, hours) => ({
    silver: LF.stageRow(Math.max(1, S.runBest)).hour * hours * G.silverBonus(S) * G.jobBonus(S, 'nets'),
    iron: S.best >= E.gear.from ? G.ironHour(S) * hours : 0,
    marks: S.best >= E.orders.from ? G.marksHour(S) * hours : 0,
  });

  G.battle = S => new LF.Battle({ ours: G.muster(S), wave: LF.waveFor(S.stage) });
  /* everything about the band that decides a fight, as one line. While it reads the same, the same fight ends the same way */
  G.shape = S => JSON.stringify(G.muster(S));
  /* the fight they were beaten in, fought once more in the head. more: with so many more levels for everybody on the board */
  G.wouldWin = (S, more = 0) => {
    const T = { ...S, stage: S.wall, heroes: { ...S.heroes } };
    if (more) for (const id in S.board) T.heroes[id] = { ...S.heroes[id], lv: S.heroes[id].lv + more };
    return G.battle(T).finish().win;
  };
  /* how many more levels each would turn that fight round. It takes about ten fights to find out, so it is done one at a time: every next() is one fight, and the last value is the answer. 0 when not even LOOK levels would do */
  const LOOK = 64;
  G.lacks = function* (S) {
    let lose = 0,
      win = 1;
    while (!G.wouldWin(S, win)) {
      yield;
      if (win === LOOK) return 0;
      lose = win;
      win *= 2;
    }
    while (win - lose > 1) {
      yield;
      const m = (lose + win) >> 1;
      if (G.wouldWin(S, m)) win = m;
      else lose = m;
    }
    return win;
  };
  /* is there another line-up that wins that fight, just as strong as they are now? Every change that takes one move is tried: two trade places, somebody steps to a free square, somebody comes in from the bench.
     About a hundred fights, one to every next(). The last value is the list of the changes that win, the safest first: { id, at, other }, other being whoever stood there */
  G.ways = function* (S) {
    const on = Object.keys(S.board),
      bench = G.ashore(S).filter(id => !S.board[id]),
      room = on.length < G.places(S),
      won = [];
    for (let c = 0; c < 3; c++)
      for (let r = 0; r < 5; r++) {
        const at = [c, r],
          there = on.find(id => S.board[id] + '' === at + '');
        for (const id of there || room ? [...on, ...bench] : on) {
          if (id === there || (S.board[id] && there && on.indexOf(id) > on.indexOf(there))) continue; // a trade counts once
          const T = { ...S, stage: S.wall, board: { ...S.board }, seats: { ...S.seats } },
            other = take(T, id, at),
            rep = G.battle(T).finish();
          if (rep.win) won.push({ id, at, other, left: rep.bandLeft });
          yield;
        }
      }
    return won.sort((a, b) => b.left - a.left);
  };
  /* book the result of a fight. returns what changed, for the screen and the saga */
  G.settleFight = (S, rep, away) => {
    const n = S.stage,
      C = LF.cairn(n),
      out = {
        n,
        win: rep.win,
        boss: C.boss && C.place.boss,
        silver: 0,
        iron: 0,
        marks: 0,
        embers: 0,
        feathers: 0,
        kit: null,
        named: null,
        joined: [],
        first: false,
        choice: null,
        rep,
      };
    for (const f in rep.slain) S.tally.foes[f] = (S.tally.foes[f] || 0) + rep.slain[f];
    for (const h in rep.kills) S.tally.kills[h] = (S.tally.kills[h] || 0) + rep.kills[h];
    for (const h in rep.oaths) S.tally.oaths += rep.oaths[h];
    if (rep.win) {
      if (!away) {
        const row = G.payOf(S, E.timing.clear / 3600);
        out.silver = G.silverFor(S, n);
        S.silver += out.silver;
        S.tally.silver += out.silver;
        S.iron += row.iron;
        S.marks += row.marks;
      }
      S.tally.clears++;
      if (n > S.best) out.first = true;
      S.best = Math.max(S.best, n);
      S.runBest = Math.max(S.runBest, n);
      if (C.boss && !S.bosses[n]) {
        Object.assign(out, G.bossFirst(S, n));
        if (C.hallBoss && !C.again && !S.choices[C.hall.id]) out.choice = C.hall.id;
      }
      if (S.wall && n < S.wall) S.sinceTry++;
      if (n === S.wall) {
        out.fell = S.tries;
        out.moved = S.wallBoard && S.wallBoard !== G.boardKey(S);
        S.wall = 0;
        S.tries = 0;
        S.sinceTry = 0;
        S.wallLeft = 1;
        S.sameBoard = 0;
      }
      out.joined = G.join(S);
      if (!S.wall) S.stage = n + 1;
      else if (S.sinceTry >= G.restFor(S) && !away) {
        S.stage = S.wall;
        S.sinceTry = 0;
      }
    } else {
      const key = G.boardKey(S);
      if (S.wall !== n) {
        S.wall = n;
        S.tries = 0;
        S.wallBoard = '';
      }
      S.sameBoard = S.wallBoard === key ? S.sameBoard + 1 : 1;
      S.wallBoard = key;
      S.tries++;
      S.sinceTry = 0;
      S.wallLeft = rep.left;
      if (n > 1) S.stage = n - 1;
    }
    out.next = S.stage;
    return out;
  };
  /* what the first win over a boss brings, for the word on the map before the fight: [what, how many or which] */
  G.guarded = (S, n) => {
    const C = LF.cairn(n),
      out = [];
    if (!C.boss || S.bosses[n]) return out;
    if (n === E.ship) out.push(['ship']);
    for (const k of KINDS) if (!S.kit[k] && n >= E.gear.kinds[k].boss) out.push([k]);
    if (n === E.orders.from) out.push(['orders']);
    if (n === E.draws.from) out.push(['burn']);
    if (C.hallBoss && !S.choices[C.hall.id]) {
      out.push(['lamp']);
      if (G.places(S) < E.mostPlaces) out.push(['place', G.places(S) + 1]);
      if (!Object.keys(S.choices).length) out.push(['hour']);
    }
    if (LF.pieces[n] && !S.named[LF.pieceFor(n, G.places(S)).key]) out.push(['named', n]);
    if (Object.values(H).some(h => h.join === n + 1)) out.push(['somebody']);
    out.push(['feathers', (C.hallBoss ? E.hallBoss : E.boss).feathers]);
    return out;
  };
  /* the first time a boss falls: embers, iron, feathers, and something to carry */
  G.bossFirst = (S, n) => {
    const B = LF.cairn(n).hallBoss ? E.hallBoss : E.boss,
      out = { embers: B.embers, iron: Math.round(B.iron * (1 + n / 100)), feathers: B.feathers };
    S.bosses[n] = 1;
    S.embers += out.embers;
    S.iron += out.iron;
    S.feathers += out.feathers;
    for (const k of KINDS)
      if (!S.kit[k] && n >= E.gear.kinds[k].boss) {
        S.kit[k] = true;
        out.kit = k;
      }
    if (n >= E.gear.namedFrom) {
      const spot = LF.pieceFor(n, G.places(S));
      if (!S.named[spot.key]) {
        S.named[spot.key] = n;
        out.named = spot;
      }
    }
    G.gearRows(S);
    return out;
  };
  /* heroes who join when the band reaches their cairn */
  G.join = S => {
    const got = [];
    for (const id of LF.storyHeroes)
      if (!S.heroes[id] && H[id].join <= S.best + 1) {
        G.welcome(S, id);
        got.push(id);
      }
    return got;
  };
  G.welcome = (S, id) => {
    const low = Math.min(...Object.values(S.heroes).map(h => h.lv));
    S.heroes[id] = { lv: Math.max(1, low - 4), n: 1 };
    S.heroes[id].lv = G.level(S, id);
    if (S.auto) S.board = G.arrange(S);
    else if (Object.keys(S.board).length < G.places(S)) {
      const used = new Set(Object.values(S.board).map(String));
      S.board[id] = [...(PREFER[id] || []), ...[2, 1, 0].flatMap(c => [2, 1, 3, 0, 4].map(r => [c, r]))].find(
        at => !used.has(at + ''),
      );
    }
    G.seat(S);
  };
  /* clears before the band tries again by itself: the worse it went, the longer they earn first */
  G.restFor = S => E.retryAfter + Math.round(S.wallLeft * 8);
  G.challenge = S => {
    if (S.wall) {
      S.stage = S.wall;
      S.sinceTry = 0;
    }
  };

  /* ---------- spending ---------- */
  G.costOf = (S, id, n) => {
    let c = 0;
    const L = S.heroes[id].lv;
    for (let i = 0; i < n; i++) c += G.levelCost(L + i);
    return Math.ceil(c);
  };
  G.canRaise = (S, id, want) => {
    const room = G.cap(S) - S.heroes[id].lv;
    let n = 0,
      c = 0;
    const L = S.heroes[id].lv;
    while (n < Math.min(want, room) && c + G.levelCost(L + n) <= S.silver + 1e-6) {
      c += G.levelCost(L + n);
      n++;
    }
    return { n, cost: Math.ceil(c) };
  };
  /* whoever is below the fifth fights at that level anyway (G.level), so they get there for nothing: only five are ever paid for */
  G.raise = (S, id, want) => {
    const { n, cost } = G.canRaise(S, id, want);
    if (!n) return 0;
    S.silver = Math.max(0, S.silver - cost);
    S.heroes[id].lv += n;
    for (const k in S.heroes) S.heroes[k].lv = G.level(S, k);
    return n;
  };
  /* what it costs to get everyone on the board n levels further, the lowest first, as raiseAll does it */
  G.costAll = (S, n) => {
    const T = { ...S, heroes: Object.fromEntries(Object.entries(S.heroes).map(([id, h]) => [id, { ...h }])) },
      short = () => Object.keys(S.board).filter(id => T.heroes[id].lv < S.heroes[id].lv + n);
    let c = 0;
    for (let ids = short(); ids.length; ids = short()) {
      const id = ids.reduce((a, b) => (T.heroes[b].lv < T.heroes[a].lv ? b : a));
      c += Math.ceil(G.levelCost(T.heroes[id].lv++));
      for (const k in T.heroes) T.heroes[k].lv = G.level(T, k);
    }
    return c;
  };
  /* spend silver on whoever is lowest, those on the board only */
  G.raiseAll = S => {
    let n = 0;
    for (let guard = 0; guard < 4000; guard++) {
      const ids = Object.keys(S.board).filter(id => S.heroes[id].lv < G.cap(S));
      if (!ids.length) break;
      const id = ids.reduce((a, b) => (S.heroes[b].lv < S.heroes[a].lv ? b : a));
      if (!G.raise(S, id, 1)) break;
      n++;
    }
    return n;
  };
  G.feed = S => {
    const c = G.fireCost(S);
    if (S.embers < c) return false;
    S.embers -= c;
    S.fire++;
    return true;
  };
  /* if all the embers went into it: the level it gets to, how many levels that is, and how many times as strong it makes everyone */
  G.fed = (S, embers = S.embers) => {
    const T = { embers, fire: S.fire };
    while (G.feed(T));
    return { fire: T.fire, up: T.fire - S.fire, power: G.firePower(T) / G.firePower(S) };
  };

  /* ---------- verses, marks and feathers ---------- */
  /* one more verse about a hero: a new face at the door, a step towards the next star, or marks when there is nothing left to add */
  G.verse = (S, id, n = 1) => {
    const h = S.heroes[id],
      most = E.stars.at[E.stars.at.length - 1],
      out = { id, fresh: !h, star: 0, marks: 0, n: 0 };
    if (!h) {
      G.welcome(S, id);
      n--;
    }
    const was = G.star(S, id),
      room = most - S.heroes[id].n,
      add = Math.min(room, n);
    S.heroes[id].n += add;
    if (n > add) {
      out.marks = E.marks.spare[H[id].rank] * (n - add);
      S.marks += out.marks;
    }
    out.n = S.heroes[id].n;
    if (G.star(S, id) > was) out.star = G.star(S, id);
    return out;
  };
  G.markPrice = id => E.marks.price[H[id].rank];
  G.buyVerse = (S, id) => {
    const c = G.markPrice(id);
    if (!S.heroes[id] || S.marks < c || !G.nextStar(S, id)) return null;
    S.marks -= c;
    return G.verse(S, id);
  };
  /* the same save always draws the same heroes, so closing the game changes nothing */
  const chance = (seed, k) => {
    let t = (seed + k * 0x6d2b79f5) | 0;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  G.untilSure = S => E.draws.sure - (S.draws % E.draws.sure);
  G.drawFrom = (S, k = S.draws) => {
    if (k === 0) return E.draws.first;
    const open = LF.heroOrder.filter(id => !H[id].soon && (!H[id].join || S.heroes[id])),
      of = r => open.filter(id => H[id].rank === r),
      one = (list, x) => list[Math.floor(x * list.length)];
    if ((k + 1) % E.draws.sure === 0) {
      const all = of('godbound'),
        lack = all.filter(id => !S.heroes[id]);
      return one(lack.length ? lack : all, chance(S.seed, k * 2 + 1));
    }
    let x = chance(S.seed, k * 2),
      rank = 'sworn';
    for (const r in E.draws.odds) {
      rank = r;
      if ((x -= E.draws.odds[r]) < 0) break;
    }
    return one(of(rank), chance(S.seed, k * 2 + 1));
  };
  G.draw = S => {
    if (S.feathers < 1 || S.best < E.draws.from) return null;
    const id = G.drawFrom(S);
    S.feathers--;
    S.draws++;
    return G.verse(S, id);
  };

  /* ---------- starting again, and what to do with a hall ---------- */
  G.rekindleGain = S => (S.runBest >= E.rekindle.from ? E.rekindle.embers(S.runBest) : 0);
  G.rekindleTo = S => Math.max(1, Math.floor(S.best * E.rekindle.startAt));
  /* what it would bring: the embers, and what they'd make of the fire */
  G.ashes = S => {
    const got = G.rekindleGain(S);
    return got ? { got, ...G.fed(S, S.embers + got) } : null;
  };
  /* how far they get in so many seconds, if the player raises them whenever there's silver and sends them as soon as they'd win. fire: they let it burn down first, and walk the whole way again.
     It is fought on a copy, one fight at a time. The last value says at which stop they stand by then, after how many seconds they are past the one where they are stuck, and after how many they have won the hall. They don't go past the end of it */
  G.reach = function* (S, seconds, fire = false) {
    const T = JSON.parse(JSON.stringify(S));
    if (fire) G.rekindle(T);
    while (G.feed(T));
    yield;
    if (fire) {
      G.setOut(T);
      yield;
    }
    let s = 0,
      past = 0,
      known = '',
      asked = '',
      shape = '', // as G.shape says it, or nothing when something about them has changed
      rep;
    while (s < seconds && !G.unanswered(T)) {
      const n = T.stage,
        fast = G.speed(T);
      shape ||= G.shape(T);
      if (shape + n !== known) {
        known = shape + n;
        rep = G.battle(T).finish();
        yield;
      }
      const by = rep.win && G.passes(T);
      G.settleFight(T, rep);
      const took = by ? E.timing.pass / Math.min(2, fast) : G.lasts(rep, n, T.stage > n, fast);
      s += took;
      if (T.hour.at) T.hour.at -= took * 1000; // the Wolf's Hour runs out meanwhile
      if (!past && T.stage > S.wall) past = s;
      if (T.stage > n) shape = ''; // new ground can bring gear, a piece with a name, somebody new
      while (G.feed(T)) shape = '';
      if (G.raiseAll(T)) shape = '';
      if (!T.wall) continue;
      if (n < T.wall) T.stage = n;
      shape ||= G.shape(T);
      const now = shape + T.wall;
      if (now === asked) continue;
      asked = now;
      if (G.wouldWin(T)) G.challenge(T);
      yield;
    }
    return { at: T.wall || T.stage, past, end: G.unanswered(T) ? s : 0 };
  };
  /* how many seconds go by from one fight to the next. on: they won, and sail to the next stop */
  G.lasts = (rep, n, on, fast) => {
    const { march, pause, trip, bossTrip } = E.timing;
    return on
      ? (rep.seconds + 0.6 * march) / fast + (LF.cairn(n).boss ? bossTrip : trip) / Math.min(2, fast)
      : (rep.seconds + march + pause) / fast;
  };
  /* ground they know from before the fire burned down */
  G.knows = S => S.runs > 0 && S.stage <= S.best - E.rekindle.last;
  /* there the ship passes one fire after another, as long as they'd win. Only the bosses are fought again */
  G.passes = S => G.knows(S) && !S.wall && !LF.cairn(S.stage).boss;
  /* the stop where they get out, if they set out for n now */
  G.landing = (S, n = S.stage) => {
    while (G.passes({ ...S, stage: n })) n++;
    return n;
  };
  /* how fast everything goes: the player's own setting, and twice that on ground they know */
  G.speed = S => Math.min(3, (S.settings.speed || 1) * (G.knows(S) ? 2 : 1));
  /* beaten, and something in the ashes: then it's worth counting what starting over would bring */
  G.mayBurn = S => !!S.wall && S.tries > 0 && (G.ashes(S)?.up || 0) >= E.rekindle.least;
  /* both ways, one fight at a time: after how many seconds they are back, and how many stops further that gets them after a while (E.rekindle.ahead) than going on as they are.
     like: how long it takes to get past whoever beat them if they go on as they are, or 0 if it takes longer than that.
     worth: it gets them further, or to the end of the hall sooner, and whoever beat them doesn't fall in a minute anyway. A player who starts over whenever this says so gets on faster than with any other rule we tried (tools/pace.mjs) */
  G.ahead = function* (S) {
    const { ahead, worth, wait, sure } = E.rekindle,
      fire = yield* G.reach(S, ahead, true),
      like = yield* G.reach(S, ahead),
      further = fire.at - like.at,
      sooner = fire.end > 0 && (!like.end || like.end - fire.end > wait);
    return {
      wall: S.wall,
      back: fire.past,
      like: like.past,
      further,
      worth: (sure || (fire.past > 0 && (further >= worth || sooner))) && (!like.past || like.past > wait),
    };
  };
  G.rekindle = S => {
    const got = G.rekindleGain(S);
    if (!got) return 0;
    const to = G.rekindleTo(S);
    S.embers += got;
    S.runs++;
    S.stage = to;
    S.runBest = Math.max(0, to - 1);
    S.wall = 0;
    S.tries = 0;
    S.sinceTry = 0;
    S.sameBoard = 0;
    for (const id in S.heroes) S.heroes[id].lv = 1;
    S.silver = G.payOf(S, E.rekindle.hours).silver * (LF.build.pace === 'fast' ? 3 : 1);
    S.ashes = S.fire;
    G.autoBoard(S);
    return got;
  };
  /* they leave the hall. The silver goes into them first, so nobody walks out of the door as a beginner. Unless the player has placed them, those go who'd get furthest where the road ended, with as many levels as the silver buys. Returns the level they leave with */
  G.setOut = S => {
    S.ashes = 0;
    if (S.auto) {
      const own = G.owned(S),
        n = Math.min(own.length, G.places(S));
      let lv = 1;
      for (let c = 0; lv < G.cap(S) && (c += Math.min(n, E.payers) * G.levelCost(lv)) <= S.silver; lv++);
      S.board = G.arrange({
        ...S,
        stage: S.best,
        heroes: Object.fromEntries(own.map(id => [id, { ...S.heroes[id], lv }])),
      });
      G.seat(S);
    }
    G.raiseAll(S);
    return Math.min(...Object.keys(S.board).map(id => S.heroes[id].lv));
  };
  /* the hall that has been won and still waits for its answer, Raid or Settle. Nobody walks on without one */
  G.unanswered = S => LF.halls.find((h, i) => S.bosses[i * 50 + 50] && !S.choices[h.id])?.id;
  G.choose = (S, hall, what) => {
    const c = E.choice[what],
      hours = c.hours || 0,
      pay = hours
        ? G.payOf(S, hours)
        : {
            silver:
              ((LF.stageRow(Math.max(1, S.runBest - 1)).silver * c.minutes * 60) / E.timing.clear) * G.silverBonus(S),
            iron: c.iron || 0,
            marks: c.marks || 0,
          },
      out = { ...pay, embers: c.embers || 0, people: c.people || 0, verses: E.stars.gift };
    S.choices[hall] = what;
    S.silver += out.silver;
    S.iron += out.iron;
    S.marks += out.marks;
    S.embers += out.embers;
    S.people += out.people;
    if (out.people) for (const j of E.people.jobs) S.jobs[j] += out.people / E.people.jobs.length;
    for (const id of LF.storyHeroes) if (S.heroes[id]) G.verse(S, id, E.stars.gift);
    G.autoBoard(S);
    if (!S.auto && Object.keys(S.board).length < Math.min(G.places(S), G.ashore(S).length)) {
      const id = G.ashore(S)
          .filter(x => !S.board[x])
          .sort((a, b) => G.might(S, b) - G.might(S, a))[0],
        used = new Set(Object.values(S.board).map(String));
      S.board[id] = [...PREFER[id], ...[1, 2, 0].flatMap(q => [2, 1, 3, 0, 4].map(r => [q, r]))].find(
        at => !used.has(at + ''),
      );
      G.seat(S);
      out.sixth = id;
    }
    return out;
  };
  /* move one person from the job with the most hands to this one, or send one away to the emptiest */
  G.job = (S, job, d) => {
    const J = S.jobs,
      others = E.people.jobs.filter(j => j !== job);
    if (d > 0) {
      const from = others.reduce((a, b) => (J[b] > J[a] ? b : a));
      if (!J[from]) return false;
      J[from]--;
      J[job]++;
    } else {
      if (!J[job]) return false;
      const to = others.reduce((a, b) => (J[b] < J[a] ? b : a));
      J[job]--;
      J[to]++;
    }
    return true;
  };

  /* ---------- a new day ---------- */
  /* the first return of a day. Days played are counted, not days in a row, so a missed day costs nothing */
  G.newDay = (S, now = Date.now()) => {
    const date = dayOf(now);
    if (S.day.date === date || now < S.born) return null;
    S.day.date = date;
    S.day.n++;
    const D = E.daily,
      up = 1 + S.best / 100,
      big = S.day.n % D.every === 0,
      gift = {
        day: S.day.n,
        big,
        feathers: D.feathers + (big ? D.more.feathers : 0),
        iron: S.best >= E.gear.from ? Math.round((D.iron + (big ? D.more.iron : 0)) * up) : 0,
        marks: big ? D.more.marks : 0,
        ring: G.ringed(S, now) ? E.shop.ring.marks : 0,
      };
    S.feathers += gift.feathers;
    S.iron += gift.iron;
    S.marks += gift.marks + gift.ring;
    return gift;
  };

  /* ---------- while the player is away ----------
   The band really plays on with the board it was left, until something stops it. Then the hours are paid by the furthest cairn. */
  G.away = (S, ms, now = Date.now()) => {
    if (!(ms >= 60e3)) return null;
    if (S.ashes) {
      // the fire had burned down when the phone went dark: they've fed it and left without waiting for the player
      while (G.feed(S));
      G.setOut(S);
    }
    const real = ms / HOUR,
      hours = Math.min(real, G.hoursOut(S));
    const from = S.stage,
      was = S.best,
      story = {
        ms,
        hours: real,
        paid: hours,
        from,
        cleared: 0,
        beaten: [],
        joined: [],
        slain: {},
        kills: {},
        fell: {},
        front: {},
        first: {},
        turned: null,
        alone: null,
        clean: 0,
        fights: 0,
        lost: 0,
        boss: null,
        stopped: null,
        left: 1,
        choice: null,
        embers: 0,
        feathers: 0,
        iron: 0,
        kit: [],
        named: [],
        silver: 0,
        marks: 0,
      };
    const fights = Math.min(400, Math.floor((hours * 3600) / 11));
    let ran = 0,
      repeat = 0;
    const base = {};
    while (ran < fights && ran < 70 && !G.unanswered(S)) {
      const n = S.stage,
        rep = G.battle(S).finish(),
        out = G.settleFight(S, rep, true);
      ran++;
      const front = Object.entries(rep.front).sort((a, b) => b[1] - a[1])[0]?.[0];
      for (const f in rep.slain) base[f] = (base[f] || 0) + rep.slain[f];
      for (const h in rep.kills) story.kills[h] = (story.kills[h] || 0) + rep.kills[h];
      for (const f of rep.fell) story.fell[f.id] = (story.fell[f.id] || 0) + 1;
      if (front) story.front[front] = (story.front[front] || 0) + 1;
      if (rep.fell[0]) story.first[rep.fell[0].id] = (story.first[rep.fell[0].id] || 0) + 1;
      else if (rep.win) story.clean++;
      if (rep.turned && out.first) story.turned = rep.turned;
      if (rep.alone) story.alone = rep.alone;
      if (rep.win) {
        if (n > was && n >= from) story.cleared++;
        if (out.boss && out.first) story.beaten.push(out.boss);
        story.joined.push(...out.joined);
        story.embers += out.embers;
        story.feathers += out.feathers;
        story.iron += out.iron;
        if (out.kit) story.kit.push(out.kit);
        if (out.named) story.named.push(out.named);
        if (S.wall) repeat++;
      } else {
        story.lost++;
        story.stopped = n;
        story.left = rep.left;
        story.boss = LF.cairn(n).boss ? LF.cairn(n).place.boss : null;
        if (repeat >= 2) break;
      }
      if (S.wall && repeat >= 3) break;
    }
    story.fights = ran;
    story.choice = G.unanswered(S) || null;
    // the rest of the night is more of the same: scale the last honest count up to the hours that were paid. Whoever waits for an answer fights no more, and a boss falls only as often as he really fell
    const k = ran && !story.choice ? Math.max(1, fights / ran) : 1;
    for (const f in base) {
      story.slain[f] = Math.round(base[f] * (LF.foes[f].boss ? 1 : k));
      S.tally.foes[f] = (S.tally.foes[f] || 0) + story.slain[f] - base[f];
    }
    for (const h in story.kills) {
      const more = Math.round(story.kills[h] * k);
      S.tally.kills[h] = (S.tally.kills[h] || 0) + more - story.kills[h];
      story.kills[h] = more;
    }
    if (S.wall && fights > ran) {
      const again = Math.max(0, Math.floor((fights - ran) / (E.retryAfter * 6)));
      story.lost += Math.min(again, 9);
      S.tries += Math.min(again, 9);
    }
    const open = S.best >= E.orders.from,
      o = open ? E.orders[S.order] : E.orders.guard,
      pay = G.payOf(S, hours),
      left = now - ms,
      lit = S.hour.at ? Math.max(0, Math.min(now, S.hour.at + E.wolfsHour.ms) - Math.max(left, S.hour.at)) / HOUR : 0;
    story.order = open ? S.order : null;
    story.lit = lit;
    story.pay = {
      silver: (pay.silver * o.silver * (hours + Math.min(lit, hours) * (E.wolfsHour.times - 1))) / hours,
      iron: pay.iron * o.iron,
      marks: pay.marks * o.marks,
    };
    story.stage = S.stage;
    story.reached = Math.max(from, S.wall || S.stage);
    story.best = S.best;
    return story;
  };
  /* what was earned away stays owed until the player has taken it. So a night's pay outlives a phone that goes dark in the middle of the telling */
  G.owe = (S, pay) => {
    const had = S.owed || {};
    S.owed = Object.fromEntries(['silver', 'iron', 'marks'].map(k => [k, (had[k] || 0) + pay[k]]));
    return S.owed;
  };
  G.takeSpoils = (S, story) => {
    const p = S.owed || story?.pay;
    if (!p) return null;
    S.owed = null;
    S.silver += p.silver;
    S.tally.silver += p.silver;
    S.iron += p.iron;
    S.marks += p.marks;
    return p;
  };

  /* ---------- saves ---------- */
  /* each entry lifts a save one version. Never change an old entry: somebody still has that save */
  const LIFT = {
    1: s => {
      for (const id in s.heroes) s.heroes[id].n = 1;
      s.seats = {};
      s.kit = {};
      s.gear = [];
      s.named = {};
      const had = Object.keys(s.bosses || {})
          .map(Number)
          .sort((a, b) => a - b),
        choices = s.choices || {};
      s.bosses = {};
      s.choices = {};
      const keep = { embers: s.embers || 0 };
      s.iron = s.iron || 0;
      s.feathers = s.feathers || 0;
      for (const n of had) G.bossFirst(s, n);
      s.embers = keep.embers;
      s.choices = choices;
      s.people = 0;
      s.jobs = { nets: 0, smithy: 0, birds: 0 };
      for (const h in choices) {
        if (choices[h] === 'settle') {
          s.people += 12;
          for (const j in s.jobs) s.jobs[j] += 4;
        }
        for (const id of LF.storyHeroes) if (s.heroes[id]) G.verse(s, id, E.stars.gift);
      }
      return s;
    },
  };
  G.upgrade = old => {
    const f = fresh();
    if (!old || typeof old !== 'object' || !old.heroes || !Object.keys(old.heroes).length) return f;
    let s = { ...f, ...old, v: old.v || 1 };
    for (const k of ['settings', 'tally', 'jobs', 'hour', 'day', 'doors', 'boats', 'cub', 'giant', 'found', 'retold'])
      s[k] = { ...f[k], ...old[k] };
    if (!old.day) s.day = { date: dayOf(old.seen || Date.now()), n: 1 };
    if (old.seed === undefined) s.seed = f.seed;
    while (s.v < VERSION) {
      s = LIFT[s.v]?.(s) || s;
      s.v++;
    }
    for (const id in s.heroes) if (!H[id]) delete s.heroes[id];
    for (const id in s.heroes) s.heroes[id].lv = G.level(s, id);
    for (const id in s.board) if (!s.heroes[id]) delete s.board[id];
    for (const id of Object.keys(s.board).slice(G.places(s))) delete s.board[id]; // there used to be nine places
    if (!Object.keys(s.board).length) s.board = G.arrange(s);
    G.seat(s);
    return s;
  };
  LF.game = G;
})();
