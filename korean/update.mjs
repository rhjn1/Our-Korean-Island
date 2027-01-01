// Makes progress.json and cards.json from the app's saved ratings.
//   node korean/update.mjs <ratings> [<songs>]
// Each is what reading the collection `memory` or `songs` gave: one document
// on each line, { id, data }. Only the numbers named here are ever written.
import fs from 'fs';

const at = (name) => new URL(name, import.meta.url);
const read = (name) => JSON.parse(fs.readFileSync(at(name), 'utf8'));
const stop = (why) => { console.log(`STOP: ${why} Nothing was written.`); process.exit(1); };
const documents = (file) => {
  const found = {};
  for (const line of fs.readFileSync(file, 'utf8').split('\n')) {
    if (!line.trim().startsWith('{')) continue;
    let row;
    try { row = JSON.parse(line); } catch { stop(`a line of ${file} isn't JSON.`); }
    if (typeof row.id === 'string' && row.data) found[row.id] = row.data;
  }
  return found;
};
const [ratings, songs] = process.argv.slice(2);
if (!ratings) stop('which file has the ratings?');

// ---- The ratings, as the app packs them ----
const FIELDS = ['l', 't', 'n', 'a', 'r', 'm', 's', 'see', 'recall', 'hear', 'use', 'f'];
const ID = /^[a-z0-9:가-힣㐀-鿿豈-﫿_-]{1,40}$/i;
const memory = documents(ratings);
const erased = Number(memory.main?.reset) || 0;
const items = {};
const strange = [];
for (const [name, { items: some }] of Object.entries(memory)) {
  if (!/^a\d$/.test(name)) continue;
  for (const [id, record] of Object.entries(some || {})) {
    if (!Array.isArray(record) || record.length !== FIELDS.length || !record.every(Number.isFinite) || !ID.test(id)) { strange.push(id.slice(0, 40)); continue; }
    if (record[1] <= erased) continue;
    // Only the day it last came up, not the time
    items[id] = record.map((x, i) => (FIELDS[i] === 't' ? new Date(x).toISOString().slice(0, 10) : x));
  }
}
const old = fs.existsSync(at('progress.json')) ? read('progress.json') : { items: {}, songs: {} };
const count = Object.keys(items).length;
const before = Object.keys(old.items).length;
if (!count) stop('no ratings were found.');
if (count < before * 0.7) stop(`there are only ${count} ratings, and there were ${before} last time. The last good copy is still here.`);

// ---- Songs: how far along, and the timings, never the words ----
const places = memory.main?.prefs?.songs || {};
const timings = songs ? documents(songs) : null;
const kept = {};
for (const id of new Set([...Object.keys(timings || old.songs), ...Object.keys(places)])) {
  if (!ID.test(id)) continue;
  const d = timings ? timings[id] : old.songs[id];
  kept[id] = {
    learned: Number(places[id]) || 0,
    start: Number.isFinite(d?.start) ? d.start : null,
    times: (Array.isArray(d?.times) ? d.times : []).map((x) => (Number.isFinite(x) ? x : null)),
  };
}

// ---- The widget's cards ----
const { words } = read('words.json');
const letters = read('letters.json');
const known = new Set([...Object.keys(words), ...read('words.json').others]);
// s:… is a word that only a song has. It's rated, but has no card on the widget.
const fresh = Object.keys(items).filter((id) => !known.has(id) && !id.startsWith('s:'));
const cards = Object.keys(items).filter((id) => words[id] && (items[id][0] > 0 || items[id][2] > 0)).sort().map((id) => {
  const [ko, en, roots, sentences] = words[id];
  // One of the sentences with the most words already met. Which one goes by the
  // word, so that they don't all say the same thing.
  const score = ([, , uses]) => uses.filter((w) => items[w]).length / (uses.length || 1);
  const best = Math.max(...sentences.map(score));
  const good = sentences.filter((s) => score(s) === best);
  const [line, lineEn] = good[[...id].reduce((sum, c) => (sum * 31 + c.codePointAt(0)) % 1009, 7) % good.length] || ['', ''];
  return [ko, en, line, lineEn, Math.max(1, Math.floor(items[id][0] + 1e-6)), roots];
});
const used = [...new Set(cards.flatMap(([ko]) => [...ko]))].filter((c) => letters[c]).sort();

// ---- Saving, one item to a line ----
const rows = (o) => Object.keys(o).sort().map((k) => `    ${JSON.stringify(k)}: ${JSON.stringify(o[k])}`).join(',\n');
const out = {
  'progress.json': `{\n  "fields": ${JSON.stringify(FIELDS)},\n  "items": {\n${rows(items)}\n  },\n  "songs": {\n${rows(kept)}\n  }\n}\n`,
  'cards.json': `{\n  "words": [\n${cards.map((c) => `    ${JSON.stringify(c)}`).join(',\n')}\n  ],\n  "letters": {\n${rows(Object.fromEntries(used.map((c) => [c, letters[c]])))}\n  }\n}\n`,
};
const changed = Object.keys(out).filter((name) => !fs.existsSync(at(name)) || fs.readFileSync(at(name), 'utf8') !== out[name]);
for (const text of Object.values(out)) JSON.parse(text);
for (const name of changed) fs.writeFileSync(at(name), out[name]);
console.log(`RATINGS ${count} (${before} before) | CARDS ${cards.length} | SONGS ${Object.keys(kept).length} | FILES TO SAVE: ${changed.map((n) => `korean/${n}`).join(', ') || 'none'}`);
if (fresh.length) console.log(`NEW WORDS: ${fresh.join(', ')}`);
if (strange.length) console.log(`NOTE: ${strange.length} records were left out because they don't look right.`);
