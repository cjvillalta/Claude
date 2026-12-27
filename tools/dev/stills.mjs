/* stills.mjs: is the painted land still the same, dot for dot, after a change to how it is drawn?
   stills.mjs take before 10 60 60:march 110:shake 200:won     the land with nobody on it at one fixed moment, one picture a stage, into a folder called before
   stills.mjs compare before after                             how far the pictures are apart */
import fs from 'fs';
import path from 'path';
import { OUT, open, quiet, stand } from './browser.mjs';

const [what, ...rest] = process.argv.slice(2),
  g = await open({ dots: 3 }),
  { page } = g,
  folder = name => path.join(OUT, 'stills', name);

if (what === 'take') {
  const [name, ...stages] = rest,
    here = folder(name);
  fs.mkdirSync(here, { recursive: true });
  await quiet(page);
  await page.evaluate(() => {
    LF.scene.weather = () => {};
    LF.app.go = LF.app.loop;
  });
  for (const q of stages) {
    const [n, how] = q.split(':');
    await stand(page, +n);
    const url = await page.evaluate(
      ([n, how]) => {
        const Sc = LF.scene;
        LF.app.loop = () => {};
        Object.assign(Sc, { fx: [], shots: [], shakeT: how === 'shake' ? 0.6 : 0, now: 12.34, day: 0, warn: null });
        Sc.dock = Sc.dockTo;
        Sc.look();
        Sc.figs.clear();
        Sc.along = (LF.cairn(n).step + 1) / 10;
        Sc.mode = how === 'won' || how === 'march' ? how : 'fight';
        Sc.part = how === 'march' ? 0.5 : 1;
        Sc.world = Sc.mile - (how === 'march' ? 4.37 : 0);
        Sc.before = Sc.mile - Sc.AHEAD;
        for (const u of Sc.battle.units) u.dead = true;
        for (let i = 0; i < 3; i++) Sc.draw();
        const picture = Sc.canvas.toDataURL('image/png');
        LF.app.loop = LF.app.go;
        requestAnimationFrame(t => LF.app.loop(t));
        return picture;
      },
      [+n, how],
    );
    fs.writeFileSync(path.join(here, `${n}${how ? '-' + how : ''}.png`), Buffer.from(url.split(',')[1], 'base64'));
  }
  console.log(`${stages.length} pictures in ${here}`);
} else {
  const [a, b] = rest.map(folder);
  for (const f of fs.readdirSync(a).sort((x, y) => parseInt(x) - parseInt(y))) {
    if (!fs.existsSync(path.join(b, f))) {
      console.log(`${f}: missing in the second folder`);
      continue;
    }
    const told = await page.evaluate(
      async pair => {
        const [p, q] = await Promise.all(
          pair.map(async s => {
            const i = await createImageBitmap(await (await fetch('data:image/png;base64,' + s)).blob()),
              c = new OffscreenCanvas(i.width, i.height).getContext('2d');
            c.drawImage(i, 0, 0);
            return c.getImageData(0, 0, i.width, i.height);
          }),
        );
        if (p.width !== q.width || p.height !== q.height) return 'another size';
        let most = 0,
          sum = 0,
          far = 0,
          box = [p.width, p.height, 0, 0];
        for (let i = 0; i < p.data.length; i += 4) {
          const d = Math.max(...[0, 1, 2].map(k => Math.abs(p.data[i + k] - q.data[i + k])));
          sum += d;
          most = Math.max(most, d);
          if (d <= 24) continue;
          far++;
          const x = (i / 4) % p.width,
            y = Math.floor(i / 4 / p.width);
          box = [Math.min(box[0], x), Math.min(box[1], y), Math.max(box[2], x), Math.max(box[3], y)];
        }
        if (!most) return 'the same';
        return `${(sum / (p.width * p.height)).toFixed(2)} apart on average, ${most} at most, ${far} dots more than 24${far ? ` between ${box[0]},${box[1]} and ${box[2]},${box[3]}` : ''}`;
      },
      [a, b].map(d => fs.readFileSync(path.join(d, f)).toString('base64')),
    );
    console.log(`${f}: ${told}`);
  }
}
process.exit((await g.close()) ? 1 : 0);
