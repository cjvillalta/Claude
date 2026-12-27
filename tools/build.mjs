/* puts the game that goes into the phones in www/: full pace, no test shortcuts, no code from elsewhere loaded while it runs.
   node tools/build.mjs [--store]   --store stops when anything from phone/maker.json is still missing. The first builds for testers may go out without. */
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { spawnSync } from 'child_process';
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'),
  at = (...p) => path.join(root, ...p),
  out = at('www'),
  store = process.argv.includes('--store'),
  M = JSON.parse(fs.readFileSync(at('phone/maker.json'), 'utf8'));
const stop = m => {
  console.error(m);
  process.exit(1);
};

const checked = spawnSync(process.execPath, [at('tools/check.mjs')], { stdio: 'inherit' });
if (checked.status) stop('The checker found something missing, so nothing was built.');
const gaps = ['appId', 'company', 'email', 'keepers', 'updated'].filter(k => !M[k]);
if (gaps.length) {
  const m = `phone/maker.json has no ${gaps.join(', ')}`;
  if (store) stop(m);
  console.log('Note:', m);
}

fs.rmSync(out, { recursive: true, force: true });
fs.mkdirSync(out);
let html = fs.readFileSync(at('index.html'), 'utf8');
/* the tester's shortcuts stay out, the phone's doors come in */
html = html
  .replace(/<script src="src\/dev\/[^"]+"><\/script>\n?/g, '')
  .replace(/<meta name="claude:[^>]+>\n?/g, '')
  .replace('<script src="src/build.js">', '<script src="capacitor.js"></script>\n<script src="src/build.js">')
  .replace(
    '<script src="src/platform/services.js"></script>',
    '<script src="src/platform/services.js"></script><script src="src/platform/phone.js"></script>',
  );
if (/https?:\/\//.test(html)) stop('index.html loads something from the internet.');
const used = new Set(['index.html', 'style.css', 'capacitor.js']);
for (const m of html.matchAll(/(?:src|href)="([^"#]+)"/g)) used.add(m[1]);

const copy = rel => {
    fs.mkdirSync(path.dirname(path.join(out, rel)), { recursive: true });
    fs.copyFileSync(at(rel), path.join(out, rel));
  },
  walk = d => {
    for (const e of fs.readdirSync(at(d), { withFileTypes: true })) {
      const r = `${d}/${e.name}`;
      e.isDirectory() ? walk(r) : copy(r);
    }
  };
walk('assets');
copy('style.css');
for (const f of used) if (f.startsWith('src/') && f !== 'src/build.js' && f !== 'src/data/papers.js') copy(f);
const core = at('node_modules/@capacitor/core/dist/capacitor.js');
if (fs.existsSync(core))
  fs.writeFileSync(
    path.join(out, 'capacitor.js'),
    fs.readFileSync(core, 'utf8').replace(/\n\/\/# sourceMappingURL.*/, ''),
  );
else stop('Run npm ci first: the phone layer comes from @capacitor/core.');
fs.writeFileSync(
  path.join(out, 'src/build.js'),
  `/* written by tools/build.mjs */\nglobalThis.LF = globalThis.LF || {};\nLF.build = ${JSON.stringify({ version: M.version, kind: 'phone', pace: 'full', sales: !!M.sales })};\n`,
);
const { company, email, keepers, updated } = M;
fs.writeFileSync(
  path.join(out, 'src/data/papers.js'),
  fs
    .readFileSync(at('src/data/papers.js'), 'utf8')
    .replace(/LF\.maker = \{.*\};/, `LF.maker = ${JSON.stringify({ company, email, keepers, updated })};`),
);
fs.writeFileSync(path.join(out, 'index.html'), html);

/* what may never be in a store build */
let size = 0;
const files = fs
  .readdirSync(out, { recursive: true, withFileTypes: true })
  .filter(e => e.isFile())
  .map(e => path.join(e.parentPath ?? e.path, e.name));
for (const f of files) {
  size += fs.statSync(f).size;
  if (/\.js$/.test(f)) {
    const s = fs.readFileSync(f, 'utf8');
    if (/LF\.tester = |pretendAway/.test(s)) stop(`A test shortcut is in ${path.relative(out, f)}.`);
  }
}
const mb = size / 1048576;
if (mb > 60) stop(`The game is ${mb.toFixed(1)} MB. The limit is 60.`);
console.log(
  `www is ready: ${files.length} files, ${mb.toFixed(1)} MB, version ${M.version}, hero sales ${M.sales ? 'on' : 'off'}`,
);
