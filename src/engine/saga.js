/* saga.js: turns what really happened while the player was away into a few lines from Kraka.
   Every number here comes from the fights that were run. She never guesses. */
(() => {
  const LF = globalThis.LF,
    H = LF.heroes,
    G = LF.game;
  const n0 = n => Math.round(n).toLocaleString('en-US');
  const ord = n => {
    const a = n % 100,
      b = n % 10;
    return n + (a > 10 && a < 14 ? 'th' : b === 1 ? 'st' : b === 2 ? 'nd' : b === 3 ? 'rd' : 'th');
  };
  const top = o => Object.entries(o || {}).sort((a, b) => b[1] - a[1]);
  const cairnIn = n => ((n - 1) % 50) + 1;
  function pick(S, key, slots, who) {
    // a line that fits, not one of the last few used
    const have = id => !!S.heroes[id],
      ok = l => {
        if (typeof l === 'string') l = { text: l };
        if (l.needs?.some(x => !have(x.toLowerCase()))) return null;
        if (l.only && l.only !== who) return null;
        if (l.unless && l.unless === who) return null;
        for (const m of l.text.matchAll(/\{(\w+)\}/g))
          if (slots[m[1]] === undefined || slots[m[1]] === null || slots[m[1]] === '0') return null;
        return l.text;
      };
    const used = S.told[key] || [],
      here = (LF.hallLines[slots.hall]?.[key] || []).map(ok).filter(Boolean),
      base = ((key in (LF.lines.return || {}) ? LF.lines.return[key] : LF.lines[key]) || []).map(ok).filter(Boolean),
      all = here.some(t => !used.includes(t)) && Math.random() < 0.6 ? here : [...here, ...base];
    if (!all.length) return null;
    let fresh = all.filter(t => !used.includes(t));
    if (!fresh.length) {
      fresh = all;
      S.told[key] = [];
    }
    const t = fresh[Math.floor(Math.random() * fresh.length)];
    (S.told[key] ??= []).push(t);
    return t.replace(/\{(\w+)\}/g, (_, k) => slots[k]).replace(/^./, c => c.toUpperCase());
  }
  /* what is said about boats, the cub and named gear stands with the other lines, so that it takes turns like them */
  const At = LF.home || {};
  Object.assign(LF.lines, {
    boat_out: At.harbour?.out,
    boat_in: At.harbour?.back,
    boat_feather: At.harbour?.feather,
    cub_home: At.cub?.home,
    cub_fed: At.cub?.fed,
    named_piece: At.forge?.lines,
    piece_named: At.forge?.named,
  });
  const person = id => ({ hero: H[id].short, She: H[id].she, her: H[id].obj }),
    ONE = { olves: 'olf', lice: 'louse', men: 'man', wives: 'wife', s: '' };
  LF.saga = {
    number: n0,
    ordinal: ord,
    /* "9 grey wolves", and "One grey wolf" */
    count: (id, n) =>
      n === 1
        ? LF.foes[id].counted
            .replace('{n}', 'One')
            .replace(/^(One (?!of ).*?)(olves|lice|men|wives|s)(?= of |$)/, (_, a, b) => a + ONE[b])
        : LF.foes[id].counted.replace('{n}', n0(n)),
    say: pick,
    any: a => (typeof a === 'string' ? a : a[Math.floor(Math.random() * a.length)]),
    found: q =>
      [q.iron >= 1 && `${n0(q.iron)} iron`, q.marks >= 1 && `${n0(q.marks)} hero marks`]
        .filter(Boolean)
        .join(' and ') || 'nothing much',
    /* a boat goes out, or comes home with whoever was in it. The first one home each day has a feather in it */
    boatOut: (S, i, who) =>
      pick(S, 'boat_out', { boat: At.harbour.boats[i].name, ...person(who[Math.floor(Math.random() * who.length)]) }),
    boatIn: (S, q) => {
      const boat = At.harbour.boats[q.boat].name;
      return (
        pick(S, 'boat_in', { boat, found: LF.saga.found(q), ...person(q.who[0]) }) +
        (q.feathers ? ' ' + pick(S, 'boat_feather', { boat }) : '')
      );
    },
    cubName: S => S.cub.name || At.cub.naming.default,
    cubGift(S, q) {
      return LF.fill(At.cub.gifts[q.kind], { cub: this.cubName(S), n: n0(q.n || 0) });
    },
    /* a piece the player gave a name turns up in the telling as soon as whoever holds it has done something */
    ofPiece(S, kills) {
      for (const [id, n] of top(kills)) {
        const seat = S.board[id] ? S.seats[id] : -1,
          key = ['weapon', 'keepsake', 'armour'].map(k => seat + '.' + k).find(k => S.called[k]);
        if (key && n > 0) return pick(S, 'named_piece', { thing: S.called[key], n: n0(n), ...person(id) });
      }
      return null;
    },
    /* the return: a short list of lines, strongest first after the greeting */
    ofReturn(S, st, more = []) {
      const min = Math.floor(st.ms / 60e3),
        hours = Math.floor(st.hours),
        days = Math.floor(st.hours / 24),
        C = LF.cairn(st.reached),
        out = [];
      // whoever is spoken of by number. A boss is one of a kind and has a line of its own
      const kills = top(st.kills),
        foes = top(st.slain).filter(([f, n]) => LF.foes[f].counted && n > 1),
        fell = top(st.fell);
      const h1 = kills[0]?.[0],
        h2 = kills[1]?.[0],
        s = {
          minutes: n0(min),
          hours: n0(hours),
          days: n0(days),
          place: C.place.name,
          cairn: ord(cairnIn(st.best || 1)),
          cleared: n0(st.cleared),
          tries: n0(st.lost),
          silver: n0(st.pay.silver),
          hall: C.hall.id,
          marker: C.hall.marker,
          markers: C.hall.markers,
          feathers: n0(st.feathers || 0),
          boss: st.boss && LF.foes[st.boss].name,
        };
      if (foes.length) {
        s.counted = LF.saga.count(...foes[0]);
        s.n = n0(foes[0][1]);
      }
      const hero = id => {
        s.hero = id && H[id].short;
        s.She = id && H[id].she;
        s.her = id && H[id].her;
      };
      out.push(
        pick(
          S,
          days >= 2
            ? 'away_days'
            : st.hours > st.paid + 0.5
              ? 'away_past_the_cap'
              : hours >= 1
                ? 'away_hours'
                : 'away_under_an_hour',
          s,
        ),
      );
      for (const b of st.beaten) out.push(LF.saga.bossDown(b, S));
      if (st.cleared > 0)
        out.push(
          st.cleared === 1
            ? LF.fill(LF.text.oneCairn[(S.returns || 0) % LF.text.oneCairn.length], s)
            : pick(S, 'stages_cleared', s),
        );
      if (foes.length) out.push(pick(S, 'enemies_beaten', s));
      if (h1 && h2 && kills[0][1] > 2) {
        hero(h1);
        s.hero2 = H[h2].short;
        out.push(pick(S, 'best_hero', s));
      }
      // one line about how the fights went: whoever stood in front, whoever went down first, an Oath that turned it, or nobody falling at all
      const say = (key, id, extra) => {
          const h = id && H[id];
          return pick(
            S,
            key,
            { ...s, ...extra, ...(h ? { She: h.she, she: h.she.toLowerCase(), her: h.her, obj: h.obj } : {}) },
            h?.short,
          );
        },
        first = top(st.first),
        front = top(st.front),
        told = [];
      if (st.alone) told.push(say('last_standing', st.alone, { last: H[st.alone].short }));
      if (st.turned)
        told.push(
          say('oath_decided', st.turned, { oath_hero: H[st.turned].short, oath_words: H[st.turned].oath.says }),
        );
      if (st.fights > 2 && !fell.length) told.push(say('nobody_fell'));
      if (first.length) told.push(say('fell_first', first[0][0], { fell: H[first[0][0]].short }));
      else if (fell.length) {
        hero(fell[0][0]);
        told.push(pick(S, 'hero_fell', s, H[fell[0][0]].short));
      }
      if (st.fights >= 10 && front.length)
        told.push(say('held_the_front', front[0][0], { front: H[front[0][0]].short }));
      out.push(...told.filter(Boolean).slice(0, 2));
      const about = (LF.told.kraka_on_heroes || [])
        .map((l, i) => ({ ...l, i }))
        .filter(
          l =>
            l.needs.every(n => S.heroes[n.toLowerCase()]) &&
            !(S.told.about || []).includes(l.i) &&
            !/\{(n|acorns)\}/.test(l.text),
        );
      if (about.length && (S.returns || 0) % 3 === 1) {
        const l = about[(S.returns || 0) % about.length];
        (S.told.about ??= []).push(l.i);
        out.push(l.text);
      }
      if (S.heroes.skeggi && S.best > 200 && !S.told.acorn && Object.values(S.choices).includes('settle')) {
        S.told.acorn = 1;
        out.push(LF.told.the_acorn.text);
        LF.saga.names(S);
      }
      if (st.stopped) out.push(pick(S, 'stuck', s));
      if (!st.cleared && !top(st.slain).length) out.push(pick(S, 'nothing_happened', s));
      if (st.pay.silver >= 1) out.push(pick(S, 'loot', s));
      S.returns = (S.returns || 0) + 1;
      if (S.returns % 10 === 7) {
        hero(h1);
        out.push(pick(S, 'rare_slips', s));
      }
      if (S.doors.forge) more = [this.ofPiece(S, st.kills), ...more];
      if (G.cubHours(S) && !more.some(Boolean) && Math.random() < 0.35)
        more = [pick(S, 'cub_home', { cub: this.cubName(S), ...(h1 ? person(h1) : {}) })];
      const lines = out.filter(Boolean),
        extra = more.filter(Boolean).slice(0, 3);
      return [
        ...(lines.length > 6 - extra.length ? lines.slice(0, 5 - extra.length) : lines.slice(0, -1)),
        ...extra,
        ...lines.slice(-1),
      ];
    },
    /* the book keeps the last thirty returns and the last forty other things. Starred pages are kept apart, for good */
    write(S, text, kind) {
      S.log.unshift({ at: Date.now(), text, kind, n: S.best });
      let home = 0,
        other = 0;
      S.log = S.log.filter(l => (l.kind === 'home' ? ++home <= 30 : ++other <= 40));
    },
    /* some people get a new name on the way */
    names(S) {
      const T = LF.told.the_acorn.renames;
      for (const id in T) {
        this.was[id] ??= H[id].name;
        H[id].name = S.told.acorn ? T[id] : this.was[id];
      }
    },
    was: {},
    /* a hall's last boss has one line for raiding and one for settling, and none before the choice */
    bossDown(b, S) {
      const l = LF.lines.boss_beaten[b === 'barrowking' ? 'audun' : b];
      if (!l || typeof l === 'string') return l || null;
      const hall = LF.halls.find(h => h.places.some(p => p.boss === b));
      return l[S?.choices[hall?.id]] || null;
    },
  };
})();
