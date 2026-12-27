/* The faces of the twenty bosses in one small picture, for the page with Kraka's tellings (src/ui/retold.js). In the order of their stages, five to a row.
   node tools/pack-mugs.mjs   writes assets/faces/bosses.webp. To be run again when a boss has been drawn anew. It needs Chrome, like the tools in tools/dev.
   Every face is cut out of the boss's figure in the same way as on the plate at the top of the screen (faceOn in src/ui/goal.js). */
import fs from 'fs';
import path from 'path';
import { ROOT, open } from './dev/browser.mjs';

const SIDE = 128,
  ROW = 5,
  g = await open({ size: [390, 844], dots: 1, wait: 400 }),
  url = await g.page.evaluate(
    async ([side, row]) => {
      const ids = Object.keys(LF.tellings).map(n => LF.cairn(+n).place.boss),
        all = Object.assign(document.createElement('canvas'), {
          width: side * row,
          height: side * Math.ceil(ids.length / row),
        }),
        c = all.getContext('2d');
      for (const [i, id] of ids.entries()) {
        await LF.scene.sheet(id);
        const one = Object.assign(document.createElement('canvas'), { width: side, height: side }),
          x = (i % row) * side,
          y = Math.floor(i / row) * side,
          sky = c.createRadialGradient(x + side / 2, y + side * 0.42, 8, x + side / 2, y + side / 2, side * 0.75);
        if (!LF.ui.faceOn(one, id)) throw new Error('no figure for ' + id);
        sky.addColorStop(0, '#8a6a92');
        sky.addColorStop(1, '#2e1b3a');
        c.fillStyle = sky;
        c.fillRect(x, y, side, side);
        c.drawImage(one, x, y);
      }
      return all.toDataURL('image/webp', 0.86);
    },
    [SIDE, ROW],
  );
await g.close();
const file = path.join(ROOT, 'assets/faces/bosses.webp');
fs.writeFileSync(file, Buffer.from(url.split(',')[1], 'base64'));
console.log(`${path.relative(ROOT, file)}: ${(fs.statSync(file).size / 1024).toFixed(0)} KB`);
