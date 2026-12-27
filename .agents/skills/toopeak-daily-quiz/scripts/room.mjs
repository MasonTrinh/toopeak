import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { createRequire } from 'node:module';
import { randomUUID, createHash } from 'node:crypto';
import assert from 'node:assert/strict';
const req = createRequire(path.resolve('package.json'));
const { buildDayFiles, buildBundle, readLibrary, readManifest, writeJson } = await import(
  pathToFileURL(path.resolve('scripts/lib/content.mjs'))
);
const root = path.resolve(process.argv[2]);
const file = (name) => path.join(root, name);
const read = (p) => JSON.parse(fs.readFileSync(p, 'utf8').replace(/^\uFEFF/, ''));
const { date, title, text, options, answer, explain } = read(file('quiz.json'));
assert(/^20\d\d-\d\d-\d\d$/.test(date) && new Date(date).toISOString().startsWith(date));
assert.deepEqual(Object.keys(options), ['A', 'B', 'C', 'D']);
assert(/^[ABCD]$/.test(answer) && answer.length === 1 && new Set(Object.values(options)).size === 4);
for (const x of [title, text, explain, ...Object.values(options)])
  assert(typeof x === 'string' && x.trim() && !/[<>]/.test(x));
const slug = 'daily-' + date.replaceAll('-', ''),
  id = slug + '-quiz';
const q = { id: slug + '-q1', no: 1, text, options, answer, explain };
const item = { id, code: id, kind: 'choice', part: 5, title, questions: [q] };
const sections = { exercises: { title, items: [id] } };
const stage = file('source');
writeJson(path.join(stage, 'content/library/exercises/' + slug + '.json'), { items: [item] });
writeJson(path.join(stage, 'content/days/' + slug + '.json'), { slug, title, schemaVersion: 1, sections });
const files = buildDayFiles(readLibrary(stage), readManifest(stage, slug));
const bundle = buildBundle(files);
bundle.sourceHash = createHash('sha1').update(JSON.stringify(files)).digest('hex').slice(0, 12);
assert.deepEqual(bundle.exercises.items[0], item);
const api = 'https://api.toopeak.meanhoang.io.vn/app/v1/';
async function request(p, opts) {
  const r = await fetch(api + p, { ...opts, headers: { ...opts?.headers, Origin: 'https://toopeak.meanhoang.io.vn' } });
  if (!r.ok) throw Error(p + ' HTTP ' + r.status);
  return r.json();
}
const receipt = file('room.json');
const content = { kind: 'question', place: slug + '/exercises/' + id, questionId: q.id, part: 5 };
const live = process.argv[3] === '--create';
if (!live && !fs.existsSync(receipt)) {
  console.log('Dry run OK', slug);
  process.exit(0);
}
if (!fs.existsSync(receipt)) {
  assert.equal(process.argv[4], answer, 'Supply your solved choice after --create');
  const key = read(process.env.GOOGLE_APPLICATION_CREDENTIALS);
  assert.equal(key.project_id, 'road-to-toiec-900');
  const { initializeApp, cert } = req('firebase-admin/app');
  const { getFirestore } = req('firebase-admin/firestore');
  const db = getFirestore(initializeApp({ credential: cert(key) }));
  const batch = db.batch();
  for (const [p, v] of [
    ['exercises/' + id, item],
    ['manifests/' + slug, { slug, sections }],
    ['bundles/' + slug, bundle],
  ])
    batch.create(db.doc(p), v);
  try {
    await batch.commit();
  } finally {
    await db.terminate();
  }
}
const check = async () => {
  const data = await request('days/' + slug + '/bundle');
  assert.deepEqual(data.exercises.items, [item]);
  assert(!(await request('days')).days.some((day) => day.slug === slug));
};
await check();
if (!fs.existsSync(receipt)) {
  const { room } = await request('rooms', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ content, result: { picked: null }, guestKey: randomUUID() }),
  });
  assert(/^[a-zA-Z0-9]{1,40}$/.test(room.id) && room.id);
  fs.writeFileSync(receipt, JSON.stringify({ id: room.id, url: 'https://toopeak.meanhoang.io.vn/shared/' + room.id }), {
    flag: 'wx',
  });
}
const saved = read(receipt);
const { room } = await request('rooms/' + saved.id);
assert.equal(room.content.place, content.place);
assert.equal(room.content.questionId, q.id);
console.log('Verified', saved.url);
