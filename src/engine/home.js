/* home.js: what the band has at Vaka besides the fire. Boats in the harbour, the wolf cub, the forge, the weekly giant, and what money can bring.
   Each opens after its hall is lit, one at a time, and the shelf with the first thing that is put on it. Rules only, nothing is drawn here. The words are in data/home.js and the numbers in data/economy.js. */
(() => {
  const LF = globalThis.LF,
    E = LF.economy,
    G = LF.game,
    H = LF.heroes,
    { HOUR, dayOf } = G;

  /* ---------- what opens when ---------- */
  /* after which hall, and how many stages later for somebody who never leaves. Whoever does leave finds the next one open when they come back. One at a time either way */
  const DOORS = {
    harbour: ['keelroof', 3],
    book: ['brightholt', 1],
    cub: ['brightholt', 4],
    forge: ['silverdeep', 3],
    giant: ['silverdeep', 1],
  };
  const lastOf = hall => LF.halls.findIndex(h => h.id === hall) * 50 + 50;
  G.openDoor = (S, back) => {
    const k = Object.keys(DOORS).find(
      k =>
        !S.doors[k] &&
        S.choices[DOORS[k][0]] &&
        (S.best >= lastOf(DOORS[k][0]) + DOORS[k][1] || (back && k !== 'giant')),
    );
    if (k) S.doors[k] = 1;
    return k || null;
  };

  /* ---------- the harbour ----------
   A boat takes one to three heroes from the bench and is gone for one tide. It brings iron or marks, never silver, and waits at the jetty until the player comes. */
  const B = E.harbour,
    TIDE = B.tide * HOUR,
    boat = (S, i) => (S.boats[i] ??= { who: [], at: 0 });
  G.fleet = S => (S.doors.harbour ? B.boats[S.choices.keelroof] || [] : []);
  /* empty, ready (somebody sits in it), out, or in. A clock that was turned back never makes a tide longer than a tide */
  G.boat = (S, i, now = Date.now()) => {
    const b = boat(S, i);
    if (b.at > now) b.at = now;
    return {
      who: b.who,
      state: !b.at ? (b.who.length ? 'ready' : 'empty') : now >= b.at + TIDE ? 'in' : 'out',
      left: b.at ? Math.max(0, b.at + TIDE - now) : 0,
    };
  };
  G.atSea = (S, id, now) =>
    G.fleet(S).some(i => {
      const b = G.boat(S, i, now);
      return b.state === 'out' && b.who.includes(id);
    });
  G.ashore = (S, now) => G.owned(S).filter(id => !G.atSea(S, id, now));
  G.boatsIn = (S, now) => G.fleet(S).filter(i => G.boat(S, i, now).state === 'in');
  /* what one hero brings back: iron, marks, or some of both */
  G.brings = (S, id) => {
    const w = B.brings[H[id].calling],
      one = G.payOf(S, 1);
    return { iron: (w.iron || 0) * one.iron, marks: (w.marks || 0) * one.marks };
  };
  /* step aboard, or off again. Nobody who stands on the board, and nobody who is at sea */
  const leave = (S, id, not) => {
    for (const j of G.fleet(S)) {
      const o = boat(S, j);
      if (!o.at && o !== not) o.who = o.who.filter(x => x !== id);
    }
  };
  G.aboard = (S, i, id) => {
    const b = boat(S, i);
    if (b.at) return null;
    if (b.who.includes(id)) {
      b.who = b.who.filter(x => x !== id);
      return 'off';
    }
    if (b.who.length >= B.seats || S.board[id] || !S.heroes[id] || G.atSea(S, id)) return null;
    leave(S, id, b);
    b.who.push(id);
    return 'on';
  };
  G.ashoreAgain = leave;
  G.sail = (S, i, now = Date.now()) => {
    const b = boat(S, i);
    b.who = b.who.filter(id => S.heroes[id] && !S.board[id] && !G.atSea(S, id, now));
    if (b.at || !b.who.length) return false;
    b.at = now;
    return true;
  };
  G.callBack = (S, i, now) => {
    const b = boat(S, i);
    if (G.boat(S, i, now).state !== 'out') return false;
    b.at = 0;
    b.who = [];
    return true;
  };
  /* the first boat home each day has a feather in it, whoever is aboard, so that heroes who were bought never bring feathers */
  G.unload = (S, i, now = Date.now()) => {
    const b = boat(S, i);
    if (G.boat(S, i, now).state !== 'in') return null;
    const got = { boat: i, who: b.who.slice(), iron: 0, marks: 0, feathers: 0 },
      day = dayOf(now);
    for (const id of b.who) {
      const q = G.brings(S, id);
      got.iron += q.iron;
      got.marks += q.marks;
    }
    if (S.boatDay !== day) {
      S.boatDay = day;
      got.feathers = B.feathers;
    }
    S.iron += got.iron;
    S.marks += got.marks;
    S.feathers += got.feathers;
    b.at = 0;
    const others = G.fleet(S)
      .filter(j => j !== i)
      .flatMap(j => boat(S, j).who);
    b.who = b.who.filter(id => S.heroes[id] && !S.board[id] && !others.includes(id));
    return got;
  };

  /* ---------- the shelf ----------
   Six small things lie in every river. Each is there from the moment its stop is won until the player fishes it out, also on a later trip, and then it stands on the shelf at Vaka for good.
   It pays as much as a few fights, and the sixth from one river has a feather in it. */
  const L = LF.home.shelf.halls;
  G.finds = hall => L[hall]?.things || [];
  G.inWater = (S, hall, won) => G.finds(hall).filter(t => t.stop <= won && !S.found[t.id]);
  G.foundIn = (S, hall) => G.finds(hall).filter(t => S.found[t.id]).length;
  /* what Kraka writes about it: some of it changes once that hall's question has been answered */
  G.aboutFind = (S, hall, t) => t[S.choices[hall]] || t.line;
  /* what an ordinary fight pays as far as they have come. A boss pays thirteen times that, and that is for him alone */
  G.plainFight = S => G.silverFor(S, Math.max(1, S.runBest - (S.runBest && LF.cairn(S.runBest).boss ? 1 : 0)));
  G.fish = (S, hall, id) => {
    const t = G.finds(hall).find(t => t.id === id);
    if (!t || S.found[id]) return null;
    S.found[id] = 1;
    S.doors.shelf ||= 1;
    const n = G.foundIn(S, hall),
      got = {
        t,
        hall,
        n,
        silver: Math.ceil(E.found.fights * G.plainFight(S)),
        feathers: n === G.finds(hall).length ? E.found.feathers : 0,
        all: Object.keys(L).every(h => G.foundIn(S, h) === G.finds(h).length),
      };
    S.silver += got.silver;
    S.tally.silver += got.silver;
    S.feathers += got.feathers;
    return got;
  };
  /* the purse a magpie drops: a few fights' worth of the stop they are at */
  G.purse = S => {
    const silver = Math.ceil(E.magpie.fights * G.silverFor(S, S.stage));
    S.silver += silver;
    S.tally.silver += silver;
    S.tally.purses++;
    return silver;
  };

  /* ---------- the wolf cub ----------
   One meal a day, an hour's worth of silver. The bigger he is, the longer the band can stay out. He never starves, shrinks or leaves. */
  const C = E.cub,
    GROWN = (G.cubGrown = C.sizes.at(-1).meals);
  G.cubSize = S => C.sizes.filter(s => S.cub.meals >= s.meals).length; // 0 before his first meal, then 1 to 4
  G.cubHours = S => (S.doors.cub ? C.sizes[G.cubSize(S) - 1]?.hours || 0 : 0);
  G.cubNext = S => C.sizes[G.cubSize(S)] || null;
  G.cubMeal = S => Math.ceil(G.payOf(S, 1).silver);
  G.cubHungry = (S, now = Date.now()) => !!S.doors.cub && S.cub.meals < GROWN && S.cub.day !== dayOf(now);
  G.feedCub = (S, now = Date.now()) => {
    const c = G.cubMeal(S),
      was = G.cubSize(S);
    if (!G.cubHungry(S, now) || S.silver < c) return null;
    S.silver -= c;
    S.cub.meals++;
    S.cub.day = dayOf(now);
    const size = G.cubSize(S);
    return { grew: size > was ? size : 0, full: S.cub.meals >= GROWN };
  };
  /* on the first return of a day: marks, iron or a left boot, by turns. The thirtieth is a right boot with a feather in it */
  G.cubGift = S => {
    if (!S.doors.cub) return null;
    const n = ++S.cub.gifts,
      kind = n === C.rightBoot ? 'rightBoot' : ['mark', 'iron', 'boot'][(n - 1) % 3],
      got = { kind, iron: 0, marks: 0, feathers: 0 };
    if (kind === 'mark') got.marks = C.marks;
    else if (kind === 'iron') got.iron = Math.round(G.payOf(S, C.iron).iron);
    else if (kind === 'boot') got.n = ++S.cub.boots;
    else got.feathers = 1;
    S.iron += got.iron;
    S.marks += got.marks;
    S.feathers += got.feathers;
    return got;
  };

  /* ---------- the forge ----------
   Any piece can go back in the fire and be cooled in the sea, in snow or in soup. No chance in it, and it can be done again. */
  const F = E.forge;
  G.baths = (S, seat) => {
    const n = { sea: 0, snow: 0, soup: 0 };
    for (const k of G.KINDS) {
      const b = S.bath[seat + '.' + k];
      if (b) n[b]++;
    }
    return n;
  };
  G.bathCost = (S, key) => {
    const [seat, kind] = key.split('.');
    return G.gearCost(kind, S.gear[seat]?.[kind] || 0) * (S.bath[key] ? F.again : F.first);
  };
  G.quench = (S, key, what) => {
    const c = G.bathCost(S, key),
      [, kind] = key.split('.');
    if (!S.doors.forge || !S.kit[kind] || S.bath[key] === what || S.iron < c) return false;
    S.iron -= c;
    S.bath[key] = what;
    return true;
  };
  /* what a piece is called: the player's name for it, the one it came with, or none */
  G.calledOf = (S, key) => S.called[key] || (S.named[key] ? LF.pieceFor(S.named[key], G.places(S)).name : '') || '';

  /* ---------- the weekly giant ----------
   It can't be beaten. Ninety seconds on the board, it hits harder and harder, and what counts is the damage done. As many tries as anyone likes. */
  const W = E.giant,
    monday = now => {
      const d = new Date(now);
      d.setHours(0, 0, 0, 0);
      d.setDate(d.getDate() - ((d.getDay() + 6) % 7));
      return d;
    };
  G.monday = monday;
  G.week = (now = Date.now()) => dayOf(+monday(now));
  G.giantNow = (S, now = Date.now()) => LF.giants[(Math.round(+monday(now) / (168 * HOUR)) + 3) % LF.giants.length]; // + 3: the week of launch starts with Skrymir, and so does the week this was built
  G.giantFight = (S, now) => {
    const n = Math.max(1, S.best),
      row = LF.stageRow(LF.cairn(n).boss ? n - 1 : n), // a boss's own numbers say nothing about how strong the band is
      g = G.giantNow(S, now),
      f = LF.foes[g.id];
    return new LF.Battle({
      ours: G.muster(S),
      wave: [{ id: g.id, c: 5, r: 1, hp: row.hp * 1e6, attack: row.dps * W.starts * f.every * (f.might || 1) }],
      limit: W.seconds,
      swells: W.swells,
    });
  };
  G.giantDone = (S, rep, now = Date.now()) => {
    const q = S.giant,
      week = G.week(now),
      score = Math.round(Object.values(rep.dealt).reduce((a, b) => a + b, 0)),
      out = {
        score,
        was: q.best,
        best: score > q.best,
        feathers: 0,
        marks: 0,
        first: q.week !== week,
        seconds: rep.seconds,
      };
    if (out.first) {
      q.week = week;
      q.now = 0;
      out.feathers = W.week.feathers;
      out.marks = W.week.marks;
    }
    q.now = Math.max(q.now, score);
    q.tries++;
    if (out.best) {
      out.marks += W.marks * (q.best ? Math.min(W.most, Math.floor((score / q.best - 1) / W.step)) : W.most);
      q.best = score;
    }
    S.feathers += out.feathers;
    S.marks += out.marks;
    return out;
  };

  /* ---------- what money can bring ----------
   Heroes, the four Sworn together, and the Ring. Never a feather, and nothing by chance. The save lists what was handed over, so a restore only hands over what is missing. */
  const P = E.shop,
    ofHero = id => 'hero_' + id;
  G.ringed = (S, now = Date.now()) => (S.ring || 0) > now;
  G.bought = (S, id) => S.paid.includes(ofHero(id)) || (S.paid.includes(P.bundle.id) && P.bundle.heroes.includes(id));
  G.goods = S => {
    const open = S.best >= P.from,
      sells = open && LF.services?.sells(),
      heroes = sells ? LF.heroOrder.filter(id => !H[id].soon && !G.bought(S, id)) : [];
    return {
      heroes: heroes.map(id => ({ id: ofHero(id), hero: id, usd: P.price[H[id].rank] })),
      bundle: sells && !P.bundle.heroes.some(id => H[id].soon || G.bought(S, id)) ? P.bundle : null,
      ring: Object.keys(S.choices).length ? P.ring : null,
    };
  };
  G.deliver = (S, id, till) => {
    if (id === P.ring.id) {
      S.ring = till || 0;
      return [];
    }
    if (S.paid.includes(id)) return null;
    const who = id === P.bundle.id ? P.bundle.heroes : LF.heroOrder.filter(h => ofHero(h) === id);
    if (!who.length) return null;
    S.paid.push(id);
    return who.map(h => G.verse(S, h, P.verses));
  };
  /* what the store says this player owns: [{ id, till }]. Only what is missing is handed over. known: how much was here already */
  G.restore = (S, owned) => {
    const out = { got: [], ring: false, known: 0 };
    for (const q of owned) {
      if (q.id === P.ring.id) {
        if ((q.till || 0) > (S.ring || 0)) {
          S.ring = q.till;
          out.ring = true;
        } else out.known++;
        continue;
      }
      const r = G.deliver(S, q.id);
      if (r) out.got.push(...r);
      else out.known++;
    }
    return out;
  };
})();
