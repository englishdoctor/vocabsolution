// Part 1: Word Building (ch. 1), Root Power (ch. 2), Memory Hooks (ch. 3).
import { registerRoutes, on, openModal, ls, render, replace } from '../app.js';
import { C, rootFor, familyCount } from '../content.js';
import { P, setNote, isLearned, learnMany } from '../store.js';
import { canOpen, isUnlocked, FREE } from '../access.js';
import { bn, esc, escBr, pos, partColor, shuffle, MOD, CORRECT } from '../util.js';
import {
  screen, card, tabs, tabIndex, posChip, posMark, posLegend, ipa, speakBtn, learnChip, learnIcon, bookmarkBtn, tag,
  exampleWords, muted, section, searchField, query, ring, chipFilter, filterValue, flipCard, quiz, btn, icon,
} from '../ui.js';
import { lockedModule, moreLocked, lockedRow, unlockBlock, unlockButton } from '../lock.js';
import { shareButton } from '../share.js';

const head = (id, extra = {}) => {
  const m = MOD[id];
  return { title: m.titleEn, subtitle: `অধ্যায় ${bn(m.number)} · ${m.titleBn}`, accent: partColor(m.part), search: true, ...extra };
};

// ---- chapter 1 ----------------------------------------------------------------------------------

function wordBuilding() {
  if (!isUnlocked()) return lockedModule('WORD_BUILDING');
  const t = tabIndex('wb');
  let body;
  if (t === 0) {
    body = muted('শব্দের শেষাংশ দেখেই পদ চেনা যায়। তবে ব্যতিক্রম আছে: friendly, lovely বিশেষণ; building বিশেষ্য।') +
      C.suffixes.map((s) => card(`<div class="row"><h3 class="h-sm grow">${esc(s.affix)}</h3>${posChip(s.posFormed)}</div>
        <p>অর্থ: ${esc(s.meaningBn)}</p>${exampleWords(s.examples)}${learnChip(`suffix:${s.id}`)}`, { accent: pos(s.posFormed).css })).join('');
  } else if (t === 1) {
    body = C.prefixes.map((s) => card(`<div class="row"><h3 class="h-sm grow">${esc(s.affix)}</h3>${s.typeBn ? tag(s.typeBn, partColor(1)) : ''}</div>
      <p>অর্থ: ${esc(s.meaningBn)}</p>${exampleWords(s.examples)}${learnChip(`prefix:${s.id}`)}`)).join('');
  } else if (t === 2) {
    const open = ls('wb:revealed', () => new Set());
    body = muted('প্রথমে নিজে শব্দটি ভাঙার চেষ্টা করুন, তারপর "ভেঙে দেখাও" চাপুন।') + C.analyses.map((a) => card(`
      <div class="row"><h3 class="h-sm grow">${esc(a.word)}</h3>${speakBtn(a.word)}</div>${posChip(a.pos)}
      ${open.has(a.id) ? `<div class="wrap parts">${a.parts.map((p, i) => `${i ? '<b>+</b>' : ''}${tag(p, partColor(i === 0 ? 2 : i === a.parts.length - 1 ? 3 : 1))}`).join('')}</div>
        <p class="title">অর্থ: ${esc(a.meaningBn)}</p>${learnChip(`analysis:${a.id}`)}`
        : btn('ভেঙে দেখাও ✂️', 'wb-reveal', { arg: a.id, cls: 'text' })}`, { accent: pos(a.pos).css })).join('');
  } else if (t === 3) {
    body = muted('প্রতিটি শব্দ একটি মূল শব্দ থেকে গঠিত। ভেঙে মূল, উপসর্গ ও প্রত্যয় খুঁজুন; তারপর শব্দ-পরিবার মিলিয়ে নিন।') +
      `<div class="grid-auto">${C.multiplying.map((w) => card(`<p class="muted small">${bn(w.order)}</p><b>${esc(w.word)}</b>`,
        { act: 'wb-word', arg: w.word })).join('')}</div>`;
  } else {
    body = quiz('pos', () => {
      const names = ['noun', 'verb', 'adjective', 'adverb'];
      const label = (n) => `${pos(n).symbol} ${pos(n).bn}`;
      const opts = names.map(label);
      return shuffle(C.suffixes.filter((s) => names.includes(s.posFormed))).slice(0, 10).map((s) => ({
        prompt: `${s.affix} দিয়ে শেষ হলে শব্দটি সাধারণত কোন পদ?`, options: opts, correct: opts.indexOf(label(s.posFormed)),
        explanation: `উদাহরণ: ${s.examples.join(', ')} · অর্থ: ${s.meaningBn}`, hint: 'POS Detective 🕵️',
      }));
    });
  }
  return screen({ ...head('WORD_BUILDING'), body: tabs('wb', ['প্রত্যয়', 'উপসর্গ', 'শব্দ ভাঙো', 'শব্দ গুণন', 'POS কুইজ']) + `<div class="stack">${body}</div>` });
}
on('wb-reveal', (id) => { ls('wb:revealed', () => new Set()).add(id); render(); });
on('wb-word', (word) => {
  const f = rootFor(word);
  const e = f && [...f.rootPlusSuffix, ...f.prefixPlusRoot].find((x) => x.word.toLowerCase() === word.toLowerCase());
  openModal(`<h2>${esc(word)}</h2>${e ? `${posChip(e.pos)}<p>অর্থ: ${esc(e.meaningBn)}</p><p><b>মূল শব্দ: ${esc(f.root)}</b></p>`
    : '<p>এই শব্দটি নিজে ভেঙে দেখুন, তারপর সার্চ করে মূল শব্দ মিলিয়ে নিন।</p>'}
    <div class="dialog-actions">${btn('🔊 শুনুন', 'speak', { arg: word, cls: 'text' })}
    ${f ? `<a class="btn text" href="#/root/${f.id}">পরিবার দেখুন →</a>` : ''}${btn('বন্ধ করুন', 'close-modal', { cls: 'text' })}</div>`);
});

// ---- chapter 2 ----------------------------------------------------------------------------------

const familyWords = (f) => [...f.rootPlusSuffix, ...f.prefixPlusRoot];

function rootList() {
  const q = query('roots').toLowerCase();
  const color = partColor(1);
  const fams = C.roots.filter((f) => !q || f.root.toLowerCase().includes(q));
  const body = `${muted('একটি মূল শব্দ জানলেই তার পুরো পরিবার চেনা যায়: আগে মূল + প্রত্যয়, তারপর উপসর্গ + মূল।')}${posLegend()}
    ${searchField('roots', 'মূল শব্দ খুঁজুন (যেমন ACT)')}
    ${fams.map((f, idx) => {
      const words = familyWords(f);
      const open = isUnlocked() || FREE.roots[f.id];
      if (!open) {
        const first = !fams.slice(0, idx).some((x) => !(isUnlocked() || FREE.roots[x.id]));
        return (first ? unlockBlock(`আরও ${bn(C.roots.length - Object.keys(FREE.roots).length)}টি শব্দ-পরিবার, মোট ২,৬৯৪টি শব্দ`) : '') + lockedRow(f.root, `${bn(familyCount(f))}টি শব্দ`);
      }
      const learned = words.filter((w) => isLearned(`root:${f.id}:${w.word}`)).length;
      const sub = isUnlocked() ? `${bn(words.length)}টি শব্দ · শেখা ${bn(learned)}টি` : `ফ্রি: ${bn(FREE.roots[f.id].length)}টি শব্দ · মোট ${bn(familyCount(f))}টি`;
      return card(`<div class="row"><div class="grow"><h3 class="h-sm" style="color:${color}">${esc(f.root)}</h3>
        <p class="muted small">${sub}</p></div>${ring(learned / familyCount(f), color, 40, 4)}</div>`, { href: `#/root/${f.id}` });
    }).join('')}`;
  return screen({ ...head('ROOT_POWER'), body: `<div class="stack">${body}</div>` });
}

function rootDetail(id) {
  const f = C.roots.find((x) => x.id === id);
  if (!f) return rootList();
  const color = partColor(1);
  const filter = filterValue(`root:${id}`);
  const keep = (w) => !filter || w.pos === filter;
  const free = isUnlocked() ? null : new Set(FREE.roots[id] || []);
  const allowed = (w) => !free || free.has(w.word);
  const newKeys = familyWords(f).filter(allowed).map((w) => `root:${f.id}:${w.word}`).filter((k) => !isLearned(k));
  const sections = [['মূল + প্রত্যয়', f.rootPlusSuffix], ['উপসর্গ + মূল', f.prefixPlusRoot]].map(([title, words]) => {
    const shown = words.filter(keep).filter(allowed);
    if (!shown.length) return '';
    return section(`${title} · ${bn(shown.length)}টি`, color) + `<div class="card list">${shown.map((w) => {
      const key = `root:${f.id}:${w.word}`;
      return `<div class="row li">${posMark(w.pos)}<button class="grow plain" data-act="speak" data-arg="${esc(w.word)}">
        <b style="color:${pos(w.pos).css}">${esc(w.word)}</b><span>${esc(w.meaningBn)}</span></button>${learnIcon(key)}</div>`;
    }).join('')}</div>`;
  }).join('');
  const lockedCount = free ? familyCount(f) - free.size : 0;
  const body = `${chipFilter(`root:${id}`, ['noun', 'verb', 'adjective', 'adverb'], (p) => `${pos(p).symbol} ${pos(p).bn}`)}
    ${newKeys.length ? btn(`পরের ${bn(Math.min(10, newKeys.length))}টি শব্দ রিভিউতে যোগ করুন`, 'root-add', { arg: id, cls: 'wide' }) : ''}
    ${sections}${lockedCount > 0 ? moreLocked(`এই পরিবারের আরও ${bn(lockedCount)}টি শব্দ`) : ''}`;
  return screen({ title: f.root, subtitle: `শব্দ-পরিবার · ${bn(familyCount(f))}টি শব্দ`, accent: color, body: `<div class="stack">${body}</div>` });
}
on('root-add', (id) => {
  const f = C.roots.find((x) => x.id === id);
  learnMany(familyWords(f).map((w) => `root:${f.id}:${w.word}`).filter((k) => canOpen(k) && !isLearned(k)).slice(0, 10));
});

// ---- chapter 3 ----------------------------------------------------------------------------------

function hookList() {
  const body = muted('শব্দের উচ্চারণের সাথে মেলে এমন বাংলা ধ্বনি দিয়ে ছোট গল্প। গল্পটি একবার পড়ে মূল সূত্রটি মনে রাখুন, শব্দটি আপনা থেকেই মনে পড়বে।') +
    C.hooks.map((h, i) => {
      const key = `hook:${h.id}`;
      if (!canOpen(key)) {
        const first = i > 0 && canOpen(`hook:${C.hooks[i - 1].id}`);
        return (first ? unlockBlock(`আরও ${bn(C.hooks.length - i)}টি গল্প`) : '') + lockedRow(`${bn(h.order)}. ${h.word}`);
      }
      return card(`<div class="row"><span class="muted">${bn(h.order)}.</span>${posMark(h.pos)}
        <div class="grow"><b>${esc(h.word)}</b><p class="muted small">${esc(h.meaningBn)}</p></div>
        ${isLearned(key) ? `<b style="color:${CORRECT}">✓</b>` : ''}</div>`, { href: `#/hook/${i}` });
    }).join('');
  return screen({ ...head('MEMORY_HOOKS'), body: `<div class="stack">${body}</div>` });
}

const openHooks = () => C.hooks.map((h, i) => i).filter((i) => canOpen(`hook:${C.hooks[i].id}`));

function hookPager(index) {
  const open = openHooks();
  let i = Number(index) || 0;
  if (!open.includes(i)) i = open[0];
  const h = C.hooks[i];
  const key = `hook:${h.id}`;
  const pos_ = open.indexOf(i);
  const prev = open[pos_ - 1];
  const next = open[pos_ + 1];
  const front = `<div class="row"><h2 class="h-lg grow">${esc(h.word)}</h2>${speakBtn(h.word)}</div>
    <div class="row wrap">${posChip(h.pos)}${ipa(h.ipa)}</div><p class="title muted">${esc(h.bnPronunciation)}</p>
    <p class="tap-hint">অর্থ মনে আছে? কার্ডে ট্যাপ করে গল্পটি দেখুন 👆</p>`;
  const back_ = `<h2 class="h-sm" style="color:${partColor(1)}">${esc(h.word)}</h2><p class="h-sm">${esc(h.meaningBn)}</p>
    <p class="muted"><i>${esc(h.meaningEn)}</i></p>
    <p class="label">ধ্বনি-সূত্র</p><p style="color:${partColor(1)}">${esc(h.soundSplit)} → ${esc(h.soundHookBn)}</p>
    <p class="label">গল্প</p><p>${escBr(h.storyBn)}</p>
    <p class="label">মূল সূত্র 🔑</p><p class="gold-l"><b>${esc(h.keyCueBn)}</b></p>
    <p class="muted small">আবার ট্যাপ করলে শব্দে ফিরবেন</p>`;
  const note = P.notes[key] || '';
  const body = `<div class="stack">${flipCard(`hook:${h.id}`, front, back_)}
    ${card(`<div class="row"><p class="label grow">উদাহরণ</p>${speakBtn(h.exampleEn)}</div><p><b>${esc(h.exampleEn)}</b></p>
      <p>${esc(h.exampleBn)}</p>${h.synonyms.length ? `<p style="color:var(--tertiary)">Synonyms: ${esc(h.synonyms.join(', '))}</p>` : ''}`)}
    <div class="row">${learnChip(key)}<span class="grow"></span>${shareButton('hook', h.id)}${bookmarkBtn(key)}</div>
    <label class="field"><span>নিজের Memory Hook লিখুন (ঐচ্ছিক)</span><textarea rows="2" data-input="note" data-key="${esc(key)}">${esc(note)}</textarea></label>
    <div class="pager">${prev != null ? `<a class="btn outline" href="#/hook/${prev}" data-replace>${icon('prev')} আগের</a>` : '<span></span>'}
      ${next != null ? `<a class="btn" href="#/hook/${next}" data-replace>পরের ${icon('next')}</a>` : ''}</div>
    ${next == null && !isUnlocked() ? unlockBlock(`ফ্রি গল্প শেষ। আরও ${bn(C.hooks.length - open.length)}টি গল্প পুরো অ্যাপে।`) : ''}</div>`;
  return screen({ title: 'Memory Hooks', subtitle: `${bn(i + 1)} / ${bn(C.hooks.length)} · বাম-ডানে সোয়াইপ করুন`, accent: partColor(1), body });
}
import { onInput } from '../app.js';
onInput('note', (value, el) => setNote(el.dataset.key, value));

/** Swipe left/right and arrow keys move between stories. */
export function hookKeys(e, route) {
  if (route.name !== 'hook') return;
  const open = openHooks();
  const k = open.indexOf(Number(route.args[0]) || 0);
  const to = e.key === 'ArrowRight' ? open[k + 1] : e.key === 'ArrowLeft' ? open[k - 1] : undefined;
  if (to != null) replace(`#/hook/${to}`);
}

registerRoutes({
  wordBuilding, rootList, root: rootDetail, hookList, hook: hookPager,
});
