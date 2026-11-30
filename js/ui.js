// Reusable pieces of UI as HTML strings, plus the shared actions they use.
// Mirrors ui/components/Components.kt and ui/learn/QuickQuiz.kt.
import { on, onInput, ls, render, back } from './app.js';
import { icon } from './icons.js';
import { speak } from './speech.js';
import { isLearned, isBookmarked, learn, toggleBookmark } from './store.js';
import { bn, esc, escBr, pos, shuffle, OPTION_KEYS, OPTION_LABELS, STAGE_COLORS } from './util.js';

export { icon };

// ---- structure ----------------------------------------------------------------------------------

/** A screen: top app bar + content. `back` shows the back arrow; `search` adds the search action. */
export function screen({ title, subtitle = '', backTo = true, accent = '', actions = '', search = false, body, flush = false }) {
  return `<header class="bar" ${accent ? `style="--accent:${accent}"` : ''}>
    ${backTo ? `<button class="icon-btn" data-act="back" aria-label="ফিরে যান">${icon('back')}</button>` : ''}
    <div class="bar-t"><h1>${esc(title)}</h1>${subtitle ? `<p>${esc(subtitle)}</p>` : ''}</div>
    ${actions}
    ${search ? `<a class="icon-btn" href="#/search" aria-label="খুঁজুন">${icon('search')}</a>` : ''}
  </header>
  <main class="content ${flush ? 'flush' : ''}">${body}</main>`;
}

export const card = (inner, { accent = '', href = '', act = '', arg = '', cls = '' } = {}) => {
  const style = accent ? `style="--accent:${accent}"` : '';
  const c = `card ${accent ? 'accent' : ''} ${cls}`;
  if (href) return `<a class="${c} click" href="${href}" ${style}>${inner}</a>`;
  if (act) return `<button class="${c} click" data-act="${act}" data-arg="${esc(arg)}" ${style}>${inner}</button>`;
  return `<div class="${c}" ${style}>${inner}</div>`;
};

export const section = (text, color = '') => `<h2 class="section" ${color ? `style="color:${color}"` : ''}>${esc(text)}</h2>`;
export const muted = (text) => `<p class="muted">${esc(text)}</p>`;
export const row = (...parts) => `<div class="row">${parts.join('')}</div>`;
export const grow = (inner) => `<div class="grow">${inner}</div>`;

export function btn(text, act, { arg = '', cls = '', disabled = false, href = '' } = {}) {
  if (href) return `<a class="btn ${cls}" href="${href}">${text}</a>`;
  return `<button class="btn ${cls}" data-act="${act}" data-arg="${esc(arg)}" ${disabled ? 'disabled' : ''}>${text}</button>`;
}

export const emptyState = (emoji, title, body) =>
  `<div class="empty"><div class="emoji">${emoji}</div><h3>${esc(title)}</h3><p>${esc(body)}</p></div>`;

export const progressBar = (f) => `<div class="pbar"><i style="width:${Math.round(Math.min(1, Math.max(0, f)) * 100)}%"></i></div>`;

/** Circular progress ring with a label in the middle. */
export function ring(f, color, size = 48, stroke = 5, inner = '') {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const p = Math.min(1, Math.max(0, f || 0));
  return `<span class="ring" style="width:${size}px;height:${size}px">
    <svg viewBox="0 0 ${size} ${size}"><circle cx="${size / 2}" cy="${size / 2}" r="${r}" stroke-width="${stroke}" class="track"/>
    <circle cx="${size / 2}" cy="${size / 2}" r="${r}" stroke-width="${stroke}" stroke="${color}" stroke-linecap="round"
      stroke-dasharray="${c * p} ${c}" transform="rotate(-90 ${size / 2} ${size / 2})" fill="none"/></svg>
    <span class="ring-in">${inner}</span></span>`;
}

// ---- words --------------------------------------------------------------------------------------

/** Coloured part-of-speech chip. Always shows the symbol too, so colour is never the only cue. */
export function posChip(name, showBn = true) {
  const p = pos(name);
  const label = `${p.symbol}${p.abbr ? ` ${p.abbr}` : ''}${showBn ? ` · ${p.bn}` : ''}`;
  return `<span class="pos" style="--c:${p.css}" title="${p.bn}">${label}</span>`;
}
export const posMark = (name) => `<span class="posmark" style="color:${pos(name).css}" title="${pos(name).bn}">${pos(name).symbol}</span>`;
export const posLegend = () => `<div class="wrap">${['noun', 'verb', 'adjective', 'adverb'].map((p) => posChip(p)).join('')}</div>`;
export const ipa = (s) => (s ? `<span class="ipa">${esc(s)}</span>` : '');
export const tag = (text, color) => `<span class="tag" style="--c:${color}">${esc(text)}</span>`;
export const stageTag = (stage, names) => tag(names[stage], STAGE_COLORS[stage]);

export const speakBtn = (text, slow = false) =>
  `<button class="icon-btn speak" data-act="${slow ? 'speak-slow' : 'speak'}" data-arg="${esc(text)}" aria-label="উচ্চারণ শুনুন">${icon('speaker')}</button>`;

export function bookmarkBtn(key) {
  const on_ = isBookmarked(key);
  return `<button class="icon-btn ${on_ ? 'gold' : ''}" data-act="bookmark" data-arg="${esc(key)}" aria-pressed="${on_}"
    aria-label="${on_ ? 'বুকমার্ক সরান' : 'বুকমার্ক করুন'}">${icon(on_ ? 'bookmark' : 'bookmarkOff')}</button>`;
}

/** "শিখেছি" — adds the card to the 1-3-7-30 review cycle. */
export function learnChip(key) {
  const done = isLearned(key);
  return `<button class="chip learn ${done ? 'done' : ''}" data-act="learn" data-arg="${esc(key)}" ${done ? 'aria-disabled="true"' : ''}>
    ${icon(done ? 'check' : 'add')}<span>${done ? 'রিভিউতে আছে' : 'শিখেছি · রিভিউতে যোগ'}</span></button>`;
}
/** Compact add-to-review button for dense lists. */
export function learnIcon(key) {
  const done = isLearned(key);
  return `<button class="icon-btn learn-i ${done ? 'done' : ''}" data-act="learn" data-arg="${esc(key)}"
    aria-label="${done ? 'রিভিউতে আছে' : 'রিভিউতে যোগ করুন'}">${icon(done ? 'check' : 'add')}</button>`;
}

export function exampleWords(words) {
  return `<div class="wrap">${words.map((w) => `<button class="link" data-act="speak" data-arg="${esc(w.replace('(s)', ''))}">🔊 ${esc(w)}</button>`).join('')}</div>`;
}

// ---- tabs and filters ---------------------------------------------------------------------------

export function tabs(id, labels) {
  const st = ls(`tab:${id}`, () => ({ i: 0 }));
  return `<div class="tabs" role="tablist">${labels.map((l, i) =>
    `<button role="tab" class="${st.i === i ? 'on' : ''}" aria-selected="${st.i === i}" data-act="tab" data-arg="${esc(id)}|${i}">${esc(l)}</button>`).join('')}</div>`;
}
export const tabIndex = (id, initial = 0) => ls(`tab:${id}`, () => ({ i: initial })).i;

/** Horizontal filter chips; value null = all. */
export function chipFilter(id, options, label, allLabel = 'সব') {
  const st = ls(`filter:${id}`, () => ({ v: null }));
  const chip = (v, text) => `<button class="chip ${st.v === v ? 'on' : ''}" data-act="filter" data-arg="${esc(id)}|${esc(v ?? '')}">${esc(text)}</button>`;
  return `<div class="chips">${chip(null, allLabel)}${options.map((o) => chip(String(o), label(o))).join('')}</div>`;
}
export const filterValue = (id) => ls(`filter:${id}`, () => ({ v: null })).v;

export function searchField(id, placeholder, { autofocus = false } = {}) {
  const st = ls(`q:${id}`, () => ({ q: '' }));
  return `<label class="field"><span>${esc(placeholder)}</span>
    <input type="search" data-input="q" data-id="${esc(id)}" value="${esc(st.q)}" autocomplete="off" ${autofocus ? 'data-autofocus' : ''}></label>`;
}
export const query = (id) => ls(`q:${id}`, () => ({ q: '' })).q.trim();

// ---- flip card ----------------------------------------------------------------------------------

export function flipCard(id, front, backSide) {
  const st = ls(`flip:${id}`, () => ({ on: false }));
  return `<div class="flip ${st.on ? 'on' : ''}" data-act="flip" data-arg="${esc(id)}" role="button" tabindex="0"
    aria-label="কার্ড উল্টান"><div class="face front">${front}</div><div class="face backface">${backSide}</div></div>`;
}
export const isFlipped = (id) => ls(`flip:${id}`, () => ({ on: false })).on;
export const setFlipped = (id, v) => { ls(`flip:${id}`, () => ({ on: false })).on = v; };

// ---- quick quiz ---------------------------------------------------------------------------------

/** Builds a 4-option question from a correct answer and a pool of distractors. */
export function makeQuestion(prompt, answer, pool, label, explanation = '', hint = '') {
  const lower = String(answer).toLowerCase();
  const distractors = shuffle([...new Set(pool.map(label).filter((x) => x && String(x).toLowerCase() !== lower))]).slice(0, 3);
  const options = shuffle([...distractors, answer]);
  return { prompt, options, correct: options.indexOf(answer), explanation, hint };
}

export function optionCard(text, state, { act, arg, selected = false } = {}) {
  const cls = state === true ? 'ok' : state === false ? 'bad' : selected ? 'sel' : '';
  return `<button class="option ${cls}" data-act="${act}" data-arg="${esc(arg)}">
    <span>${esc(text)}</span>${state === true ? '<b>✓</b>' : state === false ? '<b>✗</b>' : ''}</button>`;
}

const quizzes = {};
/** Practice quiz with instant feedback and a score at the end. `gen` makes a fresh round. */
export function quiz(id, gen) {
  quizzes[id] = gen;
  const st = ls(`quiz:${id}`, () => ({ qs: gen(), i: 0, chosen: null, score: 0 }));
  const { qs } = st;
  if (!qs.length) return muted('প্রশ্ন তৈরি করা যায়নি।');
  if (st.i >= qs.length) {
    const pct = (st.score * 100) / qs.length;
    return `<div class="quiz stack">
      <h2 class="big">${pct >= 80 ? 'দারুণ! 🎉' : pct >= 50 ? 'ভালো হয়েছে 👍' : 'চিন্তা নেই, ভুল থেকেই শেখা হয় 💪'}</h2>
      <p class="title">স্কোর: ${bn(st.score)} / ${bn(qs.length)}</p>
      ${btn('আবার খেলুন', 'quiz-restart', { arg: id, cls: 'wide' })}</div>`;
  }
  const q = qs[st.i];
  const opts = q.options.map((o, i) => {
    const state = st.chosen == null ? null : i === q.correct ? true : i === st.chosen ? false : null;
    return optionCard(`${OPTION_LABELS[OPTION_KEYS[i]]}) ${o}`, state, { act: 'quiz-pick', arg: `${id}|${i}` });
  }).join('');
  let after = '';
  if (st.chosen != null) {
    const ok = st.chosen === q.correct;
    after = `<p class="verdict ${ok ? 'ok' : 'bad'}">${ok ? '✓ সঠিক!' : `✗ সঠিক উত্তর: ${esc(q.options[q.correct])}`}</p>
      ${q.explanation ? `<p class="muted">${escBr(q.explanation)}</p>` : ''}
      ${btn(st.i + 1 < qs.length ? 'পরের প্রশ্ন' : 'ফলাফল দেখুন', 'quiz-next', { arg: id, cls: 'wide' })}`;
  }
  return `<div class="quiz stack">${progressBar(st.i / qs.length)}
    <p class="muted">প্রশ্ন ${bn(st.i + 1)} / ${bn(qs.length)}</p>
    ${q.hint ? `<p class="hint">${esc(q.hint)}</p>` : ''}
    <h2 class="q">${escBr(q.prompt)}</h2>${opts}${after}</div>`;
}
export const quizState = (id) => ls(`quiz:${id}`, () => ({ qs: [], i: 0 }));

// ---- shared actions -----------------------------------------------------------------------------

on('back', () => back());
on('speak', (t) => speak(t));
on('speak-slow', (t) => speak(t, true));
on('learn', (key, el) => {
  if (isLearned(key)) return;
  learn(key, { render: false });
  // Patch in place so long lists keep their scroll position and nothing re-flows.
  if (el.classList.contains('chip')) el.outerHTML = learnChip(key);
  else el.outerHTML = learnIcon(key);
});
on('bookmark', (key) => toggleBookmark(key));
on('tab', (arg) => {
  const [id, i] = arg.split('|');
  ls(`tab:${id}`, () => ({ i: 0 })).i = Number(i);
  render();
});
on('filter', (arg) => {
  const [id, v] = arg.split('|');
  const st = ls(`filter:${id}`, () => ({ v: null }));
  st.v = v === '' || st.v === v ? null : v;
  render();
});
onInput('q', (value, el) => {
  ls(`q:${el.dataset.id}`, () => ({ q: '' })).q = value;
  render();
});
on('flip', (id) => {
  const st = ls(`flip:${id}`, () => ({ on: false }));
  st.on = !st.on;
  render();
});
on('quiz-pick', (arg) => {
  const [id, i] = arg.split('|');
  const st = ls(`quiz:${id}`, () => null);
  if (!st || st.chosen != null) return;
  st.chosen = Number(i);
  if (st.chosen === st.qs[st.i].correct) st.score++;
  render();
});
on('quiz-next', (id) => {
  const st = ls(`quiz:${id}`, () => null);
  st.i++;
  st.chosen = null;
  render();
  document.querySelector('.quiz')?.scrollIntoView({ block: 'start' });
});
on('quiz-restart', (id) => {
  const st = ls(`quiz:${id}`, () => null);
  Object.assign(st, { qs: quizzes[id](), i: 0, chosen: null, score: 0 });
  render();
});
