/* loads the game's own code without a screen, for tests and tuning */
import fs from 'fs';
import vm from 'vm';
import path from 'path';
import { fileURLToPath } from 'url';
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
export const FILES = [
  'build',
  'data/heroes',
  'data/bonds',
  'data/foes',
  'data/halls',
  'data/keelroof',
  'data/brightholt',
  'data/silverdeep',
  'data/cairns',
  'data/text',
  'data/story',
  'data/pieces',
  'data/economy',
  'data/lines',
  'data/scenes',
  'data/home',
  'data/finds',
  'data/giants',
  'data/tellings',
  'engine/battle',
  'engine/tricks',
  'engine/game',
  'engine/home',
  'engine/saga',
  'engine/telling',
];
export default function load(files = FILES) {
  for (const f of files) {
    const p = path.join(root, 'src', f + '.js');
    if (fs.existsSync(p)) vm.runInThisContext(fs.readFileSync(p, 'utf8'), { filename: p });
    if (f === 'build' && process.argv.includes('-full')) globalThis.LF.build.pace = 'full'; // as slow as in the stores
  }
  return globalThis.LF;
}
