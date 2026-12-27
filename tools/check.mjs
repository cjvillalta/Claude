/* checks that every hall, enemy, boss, hero and scene has everything the game needs, before a build goes out.
   node tools/check.mjs [--store]   --store also wants the papers filled in. Ends with 1 when something is missing. */
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import load, { FILES } from './load.mjs';
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'),
  LF = load([
    ...FILES,
    'data/film',
    'data/looks',
    'data/places',
    'data/route',
    'data/stops',
    'data/people',
    'data/papers',
    'data/tunes',
    'data/noises',
  ]),
  wrong = [],
  later = [];
const bad = (...w) => wrong.push(w.join(' ')),
  todo = (...w) => later.push(w.join(' ')),
  file = (p, who) => fs.existsSync(path.join(root, p)) || (bad('missing file', p, 'for', who), false);
const T = LF.text,
  slots = (t, ok, who) => {
    for (const m of String(t).matchAll(/\{(\w+)\}/g)) if (!ok.includes(m[1])) bad('unknown word', m[0], 'in', who);
  };

/* who has a picture: their own frames, or somebody else's until theirs are painted */
const drawn = id => (LF.film?.[id] ? 'film' : LF.looks.foes?.[id] ? 'borrowed' : null),
  seen = new Set();
const person = (id, what) => {
  if (seen.has(id)) return;
  seen.add(id);
  const d = drawn(id);
  if (!d) bad('no picture for', what, id);
  else if (d !== 'film') todo(what, id, 'has a', d, 'picture');
  else file(`assets/figures/${id}.webp`, id);
};

for (let n = 1; n <= LF.halls.length * 50; n++) {
  const C = LF.cairn(n),
    wave = LF.waveFor(n),
    R = LF.stageRow(n);
  if (!wave.length) bad('nobody at stage', n);
  for (const k of ['hp', 'dps', 'silver', 'hour']) if (!(R[k] > 0)) bad('no', k, 'at stage', n);
  for (const f of wave) {
    const F = LF.foes[f.id];
    if (!F) {
      bad('unknown foe', f.id, 'at stage', n);
      continue;
    }
    if (!(f.hp > 0)) bad('no health for', f.id, 'at stage', n);
    if (f.id !== 'changeling') person(f.id, F.boss ? 'boss' : 'foe');
    if (!F.name || (!F.boss && !F.counted?.includes('{n}'))) bad('no name to count for', f.id);
    if (!F.boss && !T.foeHint[f.id]) bad('no hint for', f.id);
  }
  for (const [c, r] of [...(C.holes || []), ...(C.gold || [])])
    if (!(c >= 0 && c < 3 && r >= 0 && r < 5)) bad('a square off our side at stage', n);
}
for (const h of LF.halls) {
  if (h.places.length !== 5) bad(h.id, 'has', h.places.length, 'places');
  if (!T.choice[h.id]) bad('no raid or settle words for', h.id);
  if (!LF.scenes[h.id]?.length) bad('no scenes for', h.id);
  const stops = LF.stops[h.id];
  for (let i = 1; i <= 50; i++) if (!stops?.[i]?.name || !stops[i].note) bad('no stop', i, 'on the river of', h.id);
  const H = LF.river.hidden[h.id];
  if (!H || H.spots.length !== 51) bad('no hidden picture for', h.id);
  else file(`assets/map/whole-${h.id}.webp`, h.id);
  for (const p of h.places) {
    if (!T.places[p.name]) bad('no words for the place', p.name);
    if (!LF.river.arrive[p.name]) bad('no arrival line for', p.name);
    if (!LF.places[p.realm]) {
      if (LF.looks.places?.[p.realm]) todo('place', p.realm, 'borrows another');
      else bad('no picture for the place', p.realm);
    }
    for (const k of ['bossBefore', 'bossHint']) if (!T[k]?.[p.boss]) bad('no', k, 'for', p.boss);
    const l = LF.lines.boss_beaten[p.boss === 'barrowking' ? 'audun' : p.boss];
    if (!l && !LF.lines.boss_beaten[T.choice[h.id]?.settle[2]]) bad('no line for beating', p.boss);
    if (!T.bossAfter[p.boss] && p !== h.places[4]) bad('no bossAfter for', p.boss);
  }
}
for (const id of LF.heroOrder) {
  const h = LF.heroes[id];
  for (const k of ['name', 'short', 'she', 'her', 'obj', 'line']) if (!h[k]) bad('no', k, 'for', id);
  if (!LF.ranks[h.rank] || !LF.bonds[h.kin] || !LF.bonds[h.calling]) bad('odd rank or bond for', id);
  if (h.soon) {
    todo('hero', id, 'isn’t in the game yet');
    continue;
  }
  for (const k of ['cards', 'faces', 'eyes']) file(`assets/${k}/${id}.webp`, id);
  person(id, 'hero');
  if (!h.join) {
    if (!LF.told.arrivals[id]) bad('nobody opens the door for', id);
    file(`assets/scenes/walk-${id}.webp`, id);
  }
}
const speak = new Set([...Object.keys(LF.heroes), 'fenrir_free']); // he looks different once: CHANGED in ui/tale.js
for (const hall in LF.scenes)
  for (const s of LF.scenes[hall]) {
    if (!s.lines?.length) bad('empty scene', s.id);
    for (const [who] of s.lines) {
      const id = LF.faces[who.toLowerCase()] || who.toLowerCase();
      speak.add(id);
      if (who !== '*' && who !== '{teller}' && !LF.people.includes(id)) todo('scene', s.id, 'has no portrait of', who);
    }
  }
for (const id of LF.people) {
  file(`assets/people/${id}.webp`, id);
  if (!speak.has(id)) bad('nobody in the story has this portrait', id);
}
/* what Kraka tells after some hours away, from every stage, whoever fell there and however it went. Nothing in it may stop the game or leave a word open */
{
  const G = LF.game,
    order = LF.heroOrder;
  for (let n = 1; n <= LF.halls.length * 100; n++) {
    const wave = LF.waveFor(n).map(f => f.id);
    for (let k = 0; k < 24; k++) {
      const S = G.fresh(0),
        some = (l, most) =>
          Object.fromEntries(l.filter((_, i) => (n + k + i) % 3).map((id, i) => [id, 1 + ((k * (i + 3)) % most)])),
        won = k % 4 > 0;
      S.best = S.runBest = n;
      S.returns = n + k;
      G.join(S);
      if (n > 50) S.choices.fellsend = k % 2 ? 'raid' : 'settle';
      const st = {
        ms: 6e4 * (1 + ((n * 7 + k * 131) % 4000)),
        cleared: won ? k % 5 : 0,
        beaten: won && LF.cairn(n).boss ? [LF.cairn(n).place.boss] : [],
        slain: k === 1 ? { [LF.cairn(n).place.boss]: 3 } : some(wave, 40),
        kills: some(order, 30),
        fell: k % 3 ? some(order, 6) : {},
        first: k % 3 ? some(order, 2) : {},
        front: some(order, 20),
        fights: 1 + k * 3,
        lost: k % 7,
        turned: k % 5 ? null : order[k % order.length],
        alone: k % 6 ? null : order[(k + n) % order.length],
        stopped: won ? null : n,
        boss: !won && LF.cairn(n).boss ? LF.cairn(n).place.boss : null,
        pay: { silver: k * 1000 },
        reached: n,
        best: n,
        feathers: k % 2,
      };
      st.hours = st.ms / 36e5;
      st.paid = Math.min(st.hours, 12);
      try {
        const lines = LF.saga.ofReturn(S, st);
        if (!lines.length) bad('nothing to tell at stage', n);
        for (const l of lines) if (/undefined|null|NaN|\{\w+\}/.test(l)) bad('an open word in', l);
      } catch (e) {
        bad('the telling stops at stage', n + ':', e.message);
      }
    }
  }
}
/* what opens at home: words, pictures and figures for the harbour, the cub, the forge, the book, the gate and the stall */
const W = LF.home,
  E = LF.economy,
  need = (o, keys, who) => {
    for (const k of keys.split(' ')) if (!o?.[k] || (Array.isArray(o[k]) && !o[k].length)) bad('no', k, 'for', who);
  };
need(W, 'harbour cub forge giant book shop shelf', 'home');
need(W.harbour, 'name boats opensLine out back feather early', 'the harbour');
need(W.cub, 'name sizes naming fed full home gifts afterSettle', 'the cub');
need(W.forge, 'name smith opensLine quench asks suggestions named lines', 'the forge');
need(W.giant, 'name rule opens giants results', 'the gate');
need(W.book, 'name opens starred unstarred empty share foot', 'the book');
need(W.shelf, 'name opens hint full empty missed halls', 'the shelf');
need(
  W.shop,
  'name top ring ringPlain ringSmall ringManage four heroes feathers thanks plainCancelled restored restoredAlready restoredNone plainNoHeroes',
  'the stall',
);
for (const f of ['harbour', 'boats', 'den', 'vaka', 'lamps', 'hill', 'smithy', 'farlight', 'feather', 'shelf'])
  file(`assets/scenes/${f}.webp`, 'home');
file('assets/gear.webp', 'the smithy');
for (const list of Object.values(E.harbour.boats))
  for (const i of list) if (!W.harbour.boats[i]?.name) bad('no name for boat', i);
E.cub.sizes.forEach((z, i) => {
  const q = W.cub.sizes[i];
  if (!q || q.atMeal !== z.meals || q.moreHoursAway !== z.hours)
    bad('the words about the cub’s size', i + 1, 'don’t match the numbers');
  person('cub' + (i + 1), 'cub');
});
for (const g of LF.giants) {
  need(g, 'name look before best', 'giant ' + g.id);
  if (!LF.film[g.look]) bad('no picture to lend to giant', g.id);
  if (!LF.foes[g.id]) bad('no fight for giant', g.id);
}
for (const l of [...W.harbour.out, ...W.harbour.back, ...W.harbour.feather, W.harbour.early])
  slots(l, ['boat', 'hero', 'She', 'her', 'found'], 'the harbour');
for (const l of [...W.cub.fed, ...W.cub.home, ...Object.values(W.cub.gifts), W.cub.naming.done])
  slots(l, ['cub', 'hero', 'her', 'n'], 'the cub');
for (const l of [...W.forge.lines, ...W.forge.named]) slots(l, ['thing', 'hero', 'She', 'n'], 'the forge');
for (const l of Object.values(W.giant.results).flat()) slots(l, ['seconds'], 'the gate');
const guesses = l =>
  /!|\b(think|guess|suppose|maybe|perhaps|probably|might|wonder|believe|hope|seem|expect)/i.test(l || '');
/* the small things in the rivers: six in each, never by a boss, every one in the water with a line of Kraka's, who never guesses */
file('assets/map/found.webp', 'the shelf');
file('assets/map/floes.webp', 'the shelf');
slots(W.shelf.missed, ['stop'], 'the shelf');
const met = new Set();
for (const h of LF.halls) {
  const q = W.shelf.halls[h.id];
  need(q, 'six things', 'the shelf of ' + h.id);
  if (q.things.length !== 6) bad(q.things.length, 'things in the river of', h.id, 'and the sheet has room for six');
  for (const t of q.things) {
    need(t, 'id stop name line', 'the shelf');
    if (met.has(t.id)) bad('two things called', t.id);
    met.add(t.id);
    if (!(t.stop > 0 && t.stop < 50) || t.stop % 10 === 0) bad(t.id, 'lies by stop', t.stop, 'where there is a boss');
    const [x, y] = LF.finds[h.id][t.id] || [];
    const Q = LF.routes[h.id].water,
      i = Math.max(
        1,
        Q.findIndex(q => q[0] < y),
      ),
      [p, q2] = [Q[i - 1], Q[i]],
      k = (p[0] - y) / (p[0] - q2[0]),
      bank = s => p[s] + (q2[s] - p[s]) * k;
    if (!(x > bank(1) + 45 && x < bank(2) - 45)) bad(t.id, 'lies on land, at', x, y);
    for (const l of [t.line, t.settle, t.raid]) if (guesses(l)) bad('Kraka guesses about', t.id);
  }
}
/* what the map says a boss is guarding: every word and icon is there, and beating him really brings it */
{
  const G = LF.game,
    S = G.fresh(0),
    page = fs.readFileSync(path.join(root, 'index.html'), 'utf8'),
    icons = eval(
      '(' + fs.readFileSync(path.join(root, 'src/view/sail.js'), 'utf8').match(/GUARDED = (\{[^}]*\})/)[1] + ')',
    );
  for (let n = 10; n <= 200; n += 10) {
    const said = new Map(G.guarded(S, n)),
      hall = LF.cairn(n).hallBoss && LF.cairn(n).hall.id,
      places = G.places(S);
    for (const [k, v] of said) {
      if (!(k === 'named' ? LF.pieces[v]?.name : v ? T.guards[k]?.[v] : T.guards[k]))
        bad('no word for what the boss of stage', n, 'is guarding:', k, v ?? '');
      const icon = k === 'named' ? LF.pieces[v]?.kind : icons[k] || k;
      if (!page.includes(`id="i-${icon}"`)) bad('no icon called', icon, 'for the boss of stage', n);
    }
    S.stage = S.best = S.runBest = n;
    const got = G.bossFirst(S, n);
    if (got.kit ? !said.has(got.kit) : ['weapon', 'armour', 'keepsake'].some(k => said.has(k)))
      bad('the boss of stage', n, 'brings', got.kit || 'no new gear', 'and the map says something else');
    if (!!got.named !== said.has('named')) bad('the map and the boss of stage', n, 'differ about a piece with a name');
    if (got.feathers !== said.get('feathers')) bad('the map and the boss of stage', n, 'differ about feathers');
    if (hall) G.choose(S, hall, 'settle');
    if (G.places(S) !== (said.get('place') || places)) bad('the map and the boss of stage', n, 'differ about a place');
    if (!!G.join(S).length !== said.has('somebody')) bad('the map and the boss of stage', n, 'differ about who joins');
    if (G.guarded(S, n).length) bad('the boss of stage', n, 'still guards something after he fell');
  }
}
/* the plate that shows who beat them, and the magpie: Kraka's words, and a face for every boss */
need(T.goal, 'count levels level pay raise move falls fall strong cap far leave', 'the plate');
need(T.magpie, 'first caught', 'the magpie');
for (const l of [...Object.values(T.goal), T.magpie.first, ...T.magpie.caught]) {
  slots(l, ['n', 'cap', 'silver'], 'the plate or the magpie');
  if (guesses(l)) bad('Kraka guesses:', l);
}
for (let n = 10; n <= 200; n += 10) {
  const boss = LF.cairn(n).place.boss;
  if (!LF.film[boss]?.down?.idle1) bad('no face for', boss, 'on the plate');
}
/* a boss told again: everybody in the tale can join by then or is a guest, the usual line-up wins the first telling and Kraka's own all nine. When a boss or a hero has changed, tools/tell.mjs works it out anew */
{
  const G = LF.game,
    W = LF.lines.retold;
  need(W, 'opens rule each lost won nine beyond stood bosses', 'a boss told again');
  need(
    T.retold,
    'name nth telling short go again skip enough bigger more ask right lost fell told asFar written',
    'a tale',
  );
  if (W.each.length !== 10) bad('Kraka needs a line for each of nine tellings and one for whatever comes after');
  file('assets/faces/bosses.webp', 'the bosses’ faces (tools/pack-mugs.mjs)');
  const lines = [W.opens, W.rule, W.stood, ...W.each, ...W.lost, ...W.won, ...W.nine, ...W.beyond];
  for (let n = 10; n <= 200; n += 10) {
    const q = LF.tellings[n],
      boss = LF.cairn(n).place.boss,
      wins = (P, k) => G.tellFight(P, k).finish().win;
    if (!q || !W.bosses[n]) {
      bad('Kraka can’t tell of', boss, 'again');
      continue;
    }
    lines.push(W.bosses[n].guests, W.bosses[n].left);
    if (q.cast.length < q.places || new Set(q.cast).size < q.cast.length) bad('too few people in the tale of', boss);
    for (const id of q.cast) if (!LF.heroes[id]) bad('nobody called', id, 'in the tale of', boss);
    if (Object.keys(q.line).length !== q.places || Object.keys(q.line).some(id => !q.cast.includes(id)))
      bad('Kraka’s line-up for', boss, 'isn’t made of the people in the tale');
    if (!wins(G.sit({ ...q, n }), 1)) bad('the usual line-up loses the first telling of', boss);
    const P = G.sit({ ...q, n }, q.line);
    for (let k = 1; k <= LF.economy.retold.nine; k++)
      if (!wins(P, k)) bad('Kraka’s own line-up loses telling', k, 'of', boss);
  }
  for (const l of lines) {
    slots(l, ['who', 'left', 'hero'], 'a boss told again');
    if (!l || guesses(l) || /!/.test(l)) bad('Kraka wouldn’t say', l);
  }
}
for (const id of E.shop.bundle.heroes) if (!LF.heroes[id]) bad('nobody called', id, 'in the bundle');
/* every sound the code asks for is in the file, and every hall has its tune */
const code = d =>
    fs
      .readdirSync(path.join(root, d), { withFileTypes: true })
      .flatMap(e =>
        e.isDirectory()
          ? code(`${d}/${e.name}`)
          : e.name.endsWith('.js')
            ? [fs.readFileSync(path.join(root, d, e.name), 'utf8')]
            : [],
      )
      .join('\n'),
  src = ['src/ui', 'src/view', 'src/platform', 'src/main.js']
    .map(d => (d.endsWith('.js') ? fs.readFileSync(path.join(root, d), 'utf8') : code(d)))
    .join('\n');
for (const m of src.matchAll(/(?:audio\.play|\bsnd)\(([^;]*?)\)/g))
  for (const q of m[1]
    .split(',')[0]
    .replace(/^.*\?(?=[^?]*:)/, '')
    .matchAll(/'([a-z]+)'/g))
    if (!LF.noises[q[1]]) bad('no sound called', q[1]);
for (const id of LF.heroOrder) if (!LF.noises[id]) bad('no sound for the Oath of', id);
file('assets/sound/noises.mp3', 'the sounds');
for (const n of new Set(
  src
    .match(/ROAD = \{[^}]*\}/)[0]
    .match(/'\w+'/g)
    .map(x => x.slice(1, -1))
    .concat('vaka', 'boss'),
)) {
  file(`assets/sound/${n}.mp3`, 'the music');
  if (!(LF.tunes[n] > 20)) bad('no length for the tune', n);
}
for (const h of LF.halls) if (!new RegExp(`ROAD = \\{[^}]*${h.id}:`).test(src)) bad('no tune for', h.id);
/* the draws add up, and nothing sold leads to a feather */
const odds = Object.values(LF.economy.draws.odds).reduce((a, b) => a + b);
if (Math.abs(odds - 1) > 1e-9) bad('the odds add up to', odds);
/* words that would change the age rating */
const words = [T, LF.lines, LF.told, LF.scenes, LF.hallLines, LF.stops, LF.home].map(x => JSON.stringify(x)).join(' ');
for (const w of [/\bblood(?!ughadda|y hair)\b/i, /\bfuck|\bshit\b|\bbastard\b/i]) {
  const m = words.match(w);
  if (m) todo('a word to look at:', words.slice(Math.max(0, m.index - 40), m.index + 40));
}
for (const k in LF.maker)
  if (!LF.maker[k]) (process.argv.includes('--store') ? bad : todo)('the papers still say', `[${LF.blanks[k]}]`);

const same = [...new Set(later)];
console.log(`${wrong.length} wrong, ${same.length} still to come`);
for (const w of new Set(wrong)) console.log('  WRONG', w);
if (process.argv.includes('-v')) for (const w of same) console.log('  later', w);
process.exitCode = wrong.length ? 1 : 0;
