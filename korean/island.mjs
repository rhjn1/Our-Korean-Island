// Turns the words practiced in Our Korean Island into the Korean app's words.
//   node korean/island.mjs <player> <out>
// <player> is what reading one player's saved document gave: { id, data } on a
// line. <out> gets { words: { id: [stage, when] } } and nothing else from it.
import fs from 'fs';

// The Island's name for each word, and the app's
const SAME = `water:water potato:감자 onion:파 sun:햇빛 radish:무 soil:흙 seed:씨앗 berry:딸기
sang:상 ibul:이불 sigye:시계 bangseok:방석 deung:등 kkotbyeong:꽃병 geurim:그림 seorap:서랍장
wi:위 arae:아래 an:s:안 ap:앞 dwi:뒤 yeop:옆 oen:왼쪽 oreun:오른쪽
bap:rice guk:국 kimchi:kimchi cha:tea gyeran:계란 mandu:만두 gogi:meat gim:김
meok:eat masi:drink ja:sleep ssi:씻다 bo:see sim:심다 mandeul:make jeon:call
masit:tasty maewo:spicy baego:배고프다 joa:good jja:짜다 dala:달다 pigon:피곤하다 yeppeo:pretty
bi:rain gureum:구름 chuwo:cold deowo:hot achim:morning jeonyeok:evening oneul:today naeil:tomorrow
chum:춤 yori:요리 sanchaek:산책 gita:기타 ilk:book naksi:낚시 tteu:뜨개질 swi:쉬다
gal:go hanguk:korea gachi:같이 manna:meet jumal:주말 ol:come bogo:보고싶다 salgeo:live
c_red:빨갛다 c_yellow:노랗다 c_blue:파랗다 c_white:하얗다 tteugeo:뜨겁다`.split(/\s+/).map((x) => [x.slice(0, x.indexOf(':')), x.slice(x.indexOf(':') + 1)]);

const stop = (why) => { console.log(`STOP: ${why} Nothing was written.`); process.exit(1); };
const [player, out] = process.argv.slice(2);
if (!player || !out) stop('it needs the player’s file, and where to write.');
let data = null;
for (const line of fs.readFileSync(player, 'utf8').split('\n')) {
  if (!line.trim().startsWith('{')) continue;
  try { const row = JSON.parse(line); if (row.data?.words) data = row.data; } catch { /* not the document */ }
}
if (!data) stop('there are no words in that file.');

const list = JSON.parse(fs.readFileSync(new URL('words.json', import.meta.url), 'utf8'));
const known = new Set([...Object.keys(list.words), ...list.others]);
const missing = SAME.filter(([, id]) => !known.has(id)).map(([, id]) => id);
const words = {};
for (const [name, id] of SAME) {
  const { s, t } = data.words[name] || {};
  if (known.has(id) && Number.isInteger(s) && s >= 1 && s <= 4 && Number.isFinite(t) && t > 0) words[id] = [s, t];
}
fs.writeFileSync(out, JSON.stringify({ words }));
console.log(`ISLAND WORDS ${Object.keys(words).length} of ${Object.keys(data.words).length}${missing.length ? ` | NOT IN words.json: ${missing.join(', ')}` : ''}`);
