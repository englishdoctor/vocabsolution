// Loads the offline book content (the same JSON files the Android app ships) and builds the
// reviewable cards. Mirrors data/ContentRepository.kt.
import { MCQ_TYPE_BN, OPTION_LABELS } from './util.js';

const FILES = {
  suffixes: 'suffixes', prefixes: 'prefixes', analyses: 'word_analysis', multiplying: 'multiplying_words',
  roots: 'root_families', hooks: 'memory_hooks', pairs: 'confused_pairs', synAnts: 'synonyms_antonyms',
  oneWords: 'one_word', mcqs: 'mcq', collocations: 'collocations', collocationMistakes: 'collocation_mistakes',
  listeningWords: 'listening_words', mapWords: 'map_words', numberTips: 'number_tips', spellingTraps: 'spelling_traps',
  signposts: 'signposts', passages: 'reading_passages', paraphrases: 'paraphrases', writing: 'writing',
};

export const C = {};

export async function loadContent() {
  await Promise.all(Object.entries(FILES).map(async ([k, f]) => {
    const r = await fetch(`content/${f}.json`);
    if (!r.ok) throw new Error(`content/${f}.json: ${r.status}`);
    C[k] = await r.json();
  }));
  buildItems();
}

const item = (key, module, title, posName, subtitle, answer, detail = '', speak = title) => ({
  key, module, title, pos: posName ?? null, subtitle, answer, detail, speak,
  searchText: `${title} ${subtitle} ${answer}`.toLowerCase(),
});

function buildItems() {
  const a = [];
  C.suffixes.forEach((s) => a.push(item(`suffix:${s.id}`, 'WORD_BUILDING', s.affix, s.posFormed,
    `প্রত্যয় · উদাহরণ: ${s.examples.join(', ')}`, s.meaningBn, '', s.examples[0] || s.affix)));
  C.prefixes.forEach((s) => a.push(item(`prefix:${s.id}`, 'WORD_BUILDING', s.affix, null,
    `উপসর্গ · উদাহরণ: ${s.examples.join(', ')}`, s.meaningBn, '', s.examples[0] || s.affix)));
  C.analyses.forEach((s) => a.push(item(`analysis:${s.id}`, 'WORD_BUILDING', s.word, s.pos, 'শব্দটি ভাঙুন', s.meaningBn, s.parts.join(' + '))));
  C.roots.forEach((f) => [...f.rootPlusSuffix, ...f.prefixPlusRoot].forEach((w) =>
    a.push(item(`root:${f.id}:${w.word}`, 'ROOT_POWER', w.word, w.pos, `মূল: ${f.root}`, w.meaningBn))));
  C.hooks.forEach((h) => a.push(item(`hook:${h.id}`, 'MEMORY_HOOKS', h.word, h.pos, `${h.ipa} · ${h.bnPronunciation}`, h.meaningBn,
    `ধ্বনি-সূত্র: ${h.soundHookBn}\nমূল সূত্র: ${h.keyCueBn}`)));
  C.pairs.forEach((p) => a.push(item(`pair:${p.id}`, 'CONFUSED', `${p.a.word} vs ${p.b.word}`, null, 'পার্থক্য কী?',
    `${p.a.word}: ${p.a.meaningBn}\n${p.b.word}: ${p.b.meaningBn}`, p.differenceBn, `${p.a.word}, ${p.b.word}`)));
  C.synAnts.forEach((s) => a.push(item(`synant:${s.id}`, 'EQUIVALENTS', s.word, s.pos, 'সমার্থক ও বিপরীত', s.meaningBn,
    `≈ ${s.synonyms.join(', ')}\n↔ ${s.antonyms.join(', ')}`)));
  C.collocations.forEach((c) => a.push(item(`coll:${c.id}`, 'COLLOCATIONS', c.phrase, null, `শব্দজুটি · ${c.groupEn}`, c.meaningBn,
    `${c.exampleEn}\n${c.exampleBn}`)));
  C.collocationMistakes.forEach((m) => a.push(item(`mistake:${m.id}`, 'COLLOCATIONS', `✗ ${m.wrong}`, null,
    'প্রচলিত ভুল · সঠিক রূপ কী?', `✓ ${m.right}`, m.meaningBn, m.right)));
  C.listeningWords.forEach((w) => a.push(item(`listen:${w.id}`, 'LISTEN', w.word, w.pos, `Listening Section ${w.section} · ${w.ipa}`, w.meaningBn)));
  C.spellingTraps.forEach((t) => a.push(item(`spell:${t.id}`, 'LISTEN', t.word, null, 'বানানের ফাঁদ · কোথায় ভুল হয়?', t.trapBn, t.meaningBn)));
  C.signposts.forEach((s) => a.push(item(`signpost:${s.id}`, 'LISTEN', s.signpost, null, 'লেকচারের সংকেত-শব্দ', s.meaningBn, s.functionBn)));
  C.passages.forEach((p) => p.vocab.forEach((v) => a.push(item(`readv:${p.id}:${v.word}`, 'READ', v.word, v.pos,
    `${p.subject} · ${p.title} · ${v.ipa}`, v.meaningBn))));
  C.paraphrases.forEach((p) => a.push(item(`para:${p.id}`, 'PARAPHRASE', p.collocation, null, `${p.topicEn} · (${p.structure})`, p.meaningBn,
    p.paraphrases.map((x) => `≈ ${x}`).join('\n'))));
  C.writing.sections.filter((s) => s.group === 'academic').forEach((s) => s.rows.forEach((r, i) =>
    a.push(item(`acad:${s.id}:${i}`, 'WRITE', r[0] || '', null, 'সাধারণ → একাডেমিক', r[1] || '', r[2] || '', r[1] || ''))));
  C.writing.topicVocab.forEach((c) => c.items.forEach((t, i) =>
    a.push(item(`topic:${c.categoryEn}:${i}`, 'WRITE', t.en, null, `Task 2 · ${c.categoryEn}`, t.bn))));
  C.oneWords.forEach((o) => a.push(item(`oneword:${o.id}`, 'EQUIVALENTS', o.descriptionEn, null, `এক কথায় প্রকাশ · ${o.categoryBn}`,
    `${o.answer} — ${o.meaningBn}`, '', o.answer)));
  C.items = a;
  C.byKey = new Map(a.map((x) => [x.key, x]));
}

/** A card by key. Wrong MCQ answers become review cards too ("mcq:<id>"). */
export function getItem(key) {
  const hit = C.byKey.get(key);
  if (hit || !key.startsWith('mcq:')) return hit;
  const q = C.mcqs.find((m) => m.id === key.slice(4));
  if (!q) return undefined;
  return item(key, 'EXAM', q.question, null, MCQ_TYPE_BN[q.type] || '', `${OPTION_LABELS[q.answer]}) ${q.options[q.answer]}`, '', q.options[q.answer] || '');
}

export const mcqSet = (set) => C.mcqs.filter((m) => m.set === set).sort((a, b) => a.number - b.number);

/** The root family a word belongs to (used for "পরিবার দেখুন" links). */
export function rootFor(word) {
  const w = word.toLowerCase();
  return C.roots.find((f) => [...f.rootPlusSuffix, ...f.prefixPlusRoot].some((x) => x.word.toLowerCase() === w));
}

export function search(query, limit = 80) {
  const q = query.trim().toLowerCase();
  if (q.length < 2) return [];
  const starts = C.items.filter((i) => i.title.toLowerCase().startsWith(q));
  const keys = new Set(starts.map((i) => i.key));
  const contains = C.items.filter((i) => !keys.has(i.key) && i.searchText.includes(q));
  return [...starts, ...contains].slice(0, limit);
}

export const wordOfTheDay = (day) => C.hooks[day % C.hooks.length];
