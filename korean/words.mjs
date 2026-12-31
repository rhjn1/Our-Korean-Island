// Makes words.json from the app's own files, for when it has new words.
//   node korean/words.mjs              which of its files are needed
//   node korean/words.mjs <folder>     make it, from a folder that holds them
import fs from 'fs';
import path from 'path';
import { pathToFileURL } from 'url';

const NEEDED = ['words.js', 'first-words.js', 'more-words.js', 'patterns.js', 'roots-data.js', 'sentences.js',
  'builder/shared/verb-engine.js', 'builder/shared/noun-engine.js', 'builder/shared/hangul-utils.js'];
const folder = process.argv[2];
if (!folder) { console.log(NEEDED.join('\n')); process.exit(); }
const app = (name) => import(pathToFileURL(path.resolve(folder, name)));
// The app's files are modules
if (!fs.existsSync(path.join(folder, 'package.json'))) fs.writeFileSync(path.join(folder, 'package.json'), '{"type":"module"}');
const { ITEMS, face } = await app('words.js');
const { WITH } = await app('sentences.js');

const short = (s) => s.split(',')[0];
const sentence = (s) => [s.ko.replace(/\.$/, ''), s.en, s.words];
const words = {};
const others = [];
for (const x of Object.values(ITEMS)) {
  if (!['n', 'v', 'a'].includes(x.kind)) { others.push(x.id); continue; }
  const some = x.plain ? [x.plain] : (WITH.get(x.id) || []).filter((s) => s.ko.length <= 20).sort((a, b) => a.ko.length - b.ko.length).slice(0, 8);
  words[x.id] = [face(x), x.en, x.roots?.length ? x.roots.map(([sound, hanja, sense]) => [sound, hanja, short(sense)]) : null, some.map(sentence)];
}
const text = `{\n  "others": ${JSON.stringify(others)},\n  "words": {\n${Object.keys(words).map((id) => `    ${JSON.stringify(id)}: ${JSON.stringify(words[id])}`).join(',\n')}\n  }\n}\n`;
if (Object.keys(JSON.parse(text).words).length < 900) { console.log('STOP: there are fewer words than there should be. Nothing was written.'); process.exit(1); }
fs.writeFileSync(new URL('words.json', import.meta.url), text);
console.log('WORDS', Object.keys(words).length, 'without a sentence', Object.values(words).filter((w) => !w[3].length).length);
