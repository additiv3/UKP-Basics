import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { setSources, linkSources, chapterSources } from '../src/core/citations.js';
import { rich } from '../src/core/richtext.js';

const read = (path) => JSON.parse(readFileSync(new URL(`../${path}`, import.meta.url), 'utf8'));
const sources = new Map(read('content/quellen.json').quellen.map((q) => [q.id, q]));
const files = readdirSync(new URL('../content/chapters/', import.meta.url));
const chapters = files.map((f) => read(`content/chapters/${f}`));
setSources(sources);

const link = (ids, text) => `<a class="cite" href="#/quellen/${ids}">${text}</a>`;

test('works named in a text link to the bibliography', () => {
  assert.equal(linkSources('wie bei Jee et al. (1988) gezeigt'), `wie bei ${link('jee1988', 'Jee et al. (1988)')} gezeigt`);
  assert.equal(linkSources('Yang et al. 2023 und 2024'), `${link('yang2023', 'Yang et al. 2023')} und ${link('yang2024', '2024')}`);
  assert.equal(linkSources('Ben-Yakar and Byer 2004'), link('benyakar2004', 'Ben-Yakar and Byer 2004'));
  assert.equal(rich('**Burst** (Yang et al. 2023)'), `<p><strong>Burst</strong> (${link('yang2023', 'Yang et al. 2023')})</p>`);
});

test('two works of the same authors and year: both are offered', () => {
  assert.equal(linkSources('Schwarz et al. 2021'), link('schwarz2021ghz+schwarz2021backside', 'Schwarz et al. 2021'));
});

test('no link without an entry or inside a longer name', () => {
  for (const s of ['Franz et al. (2099)', 'McLiu 1982', 'im Jahr 2023', 'Intel stellte 2023 vor']) assert.equal(linkSources(s), s);
});

test('sources of a chapter: recommended, block sources and works named in the text', () => {
  const k10 = chapterSources(chapters.find((c) => c.id === 'k10'), sources);
  for (const id of ['gattass2008', 'lei2022', 'shimotsuma2003', 'marcinkevicius2001']) assert.ok(k10.has(id), id);
  assert.ok(!k10.has('kumagai2007'));
});

test('every work named "et al." in the chapters and topics has an entry, in both languages', () => {
  const missing = [];
  const walk = (o, id) => {
    if (typeof o === 'string') {
      for (const [hit] of o.matchAll(/(?:De )?\p{Lu}[\p{L}-]+ et al\.[\s(]+\d{4}/gu)) if (linkSources(hit) === hit) missing.push(`${id}: ${hit}`);
    } else if (o && typeof o === 'object') Object.values(o).forEach((v) => walk(v, id));
  };
  for (const c of chapters) walk(c.lektionen, c.id);
  for (const f of files) walk(read(`content/en/chapters/${f}`), `en/${f}`);
  for (const f of ['content/themen.json', 'content/en/themen.json', 'content/glossar.json', 'content/en/glossar.json']) walk(read(f), f);
  assert.deepEqual(missing, []);
});

test('every entry of the bibliography is used in a chapter', () => {
  const used = new Set(chapters.flatMap((c) => [...chapterSources(c, sources)]));
  assert.deepEqual([...sources.keys()].filter((id) => !used.has(id)), []);
});
