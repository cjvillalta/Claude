/* Named gear. From cairn 40 on, each boss leaves one piece for one place on the board, and that piece counts 10% more for good.
   place counts from 0. The pieces themselves are in data/story.js. */
LF.gearKinds = {
  weapon: { name: 'Weapon', many: 'weapons', does: 'attack' },
  armour: { name: 'Armour', many: 'armour', does: 'health' },
  keepsake: { name: 'Keepsake', many: 'keepsakes', does: 'Oath' },
};
/* which piece a boss leaves: { place, kind, key, name, line }. Past the written ones, they go round the board in turn */
LF.pieceFor = (n, places) => {
  const kinds = Object.keys(LF.gearKinds),
    i = Math.floor(n / 10) - 4,
    p = LF.pieces[n] || { place: i % places, kind: kinds[(i + Math.floor(i / places)) % 3] };
  return { ...p, key: p.place + '.' + p.kind, n };
};
