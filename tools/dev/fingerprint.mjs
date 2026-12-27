/* a fingerprint of many fights, to see that a change to the engine leaves the others alone */
import load from '/home/user/longfire/tools/load.mjs';
import crypto from 'crypto';
import fs from 'fs';
const LF = load(),
  G = LF.game;
const out = {};
let a = 1;
const R = () => (a = (a * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff;
for (let n = 1; n <= 400; n++) {
  a = n * 7919 + 17;
  const rows = [];
  for (let k = 0; k < 6; k++) {
    const size = n < 5 ? 1 + (k % 3) : n <= 50 ? 5 : n <= 100 ? 6 : 7,
      ids = [...LF.heroOrder].sort(() => R() - 0.5).slice(0, size),
      cells = [];
    for (let c = 0; c < 3; c++) for (let r = 0; r < 5; r++) cells.push([c, r]);
    cells.sort(() => R() - 0.5);
    const row = LF.stageRow(n),
      H = LF.heroes,
      d = ids.reduce((s, id) => s + H[id].attack / H[id].every, 0),
      h = ids.reduce((s, id) => s + H[id].hp, 0),
      p = Math.sqrt((row.hp / d / 21) * ((row.dps * 20) / h)) * (0.8 + 0.4 * R());
    const ours = ids.map((id, i) => ({
      id,
      c: cells[i][0],
      r: cells[i][1],
      attack: H[id].attack * p,
      hp: H[id].hp * p,
      star: 1 + (k % 3),
      oath: 1,
      quick: 1,
      lv: 10,
    }));
    const rep = new LF.Battle({ ours, wave: LF.waveFor(n) }).finish();
    rows.push([
      rep.win,
      rep.seconds,
      +rep.left.toPrecision(9),
      +rep.bandLeft.toPrecision(9),
      rep.fell.map(f => f.id + f.t).join(),
    ]);
  }
  out[n] =
    crypto.createHash('md5').update(JSON.stringify(rows)).digest('hex').slice(0, 10) +
    ' ' +
    rows.map(r => (r[0] ? 'W' : 'L') + r[1]).join(' ');
}
fs.writeFileSync(process.argv[2], JSON.stringify(out, null, 1));
console.log(Object.keys(out).length, out[50], '|', out[100]);
