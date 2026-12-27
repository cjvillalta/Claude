/* film.mjs <film> [NAME=value ...]: plays a short script from films/ and puts its pictures on one sheet, so a change can be looked at.
   node tools/dev/film.mjs boss STAGE=60 AT="4.6 5.6 7"      node tools/dev/film.mjs places LIST=52,108      W=360 H=640 for a small phone, LARGE=1 for larger text, COLUMNS=8 for a wide sheet */
import fs from 'fs';
import path from 'path';
import { ROOT, open, sheet } from './browser.mjs';

const [name, ...rest] = process.argv.slice(2),
  films = fs.readdirSync(path.join(ROOT, 'tools/dev/films')).map(f => f.replace('.mjs', ''));
if (!films.includes(name)) {
  console.log('Which film?', films.join(', '));
  process.exit(1);
}
const say = Object.fromEntries(rest.map(s => [s.slice(0, s.indexOf('=')), s.slice(s.indexOf('=') + 1)])),
  g = await open({ size: [+(say.W || 390), +(say.H || 844)] }),
  shots = [];
if (say.LARGE)
  await g.page.evaluate(() => {
    LF.app.S.settings.large = true;
    LF.app.applySettings();
  });
await (
  await import(`./films/${name}.mjs`)
).default({
  page: g.page,
  say,
  wait: ms => g.page.waitForTimeout(ms),
  shot: async () => shots.push(await g.page.screenshot()),
});
if (shots.length) console.log(await sheet(g, name, shots, +(say.COLUMNS || 4)));
process.exit((await g.close()) ? 1 : 0);
