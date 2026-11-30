// Review hub and flashcard sessions (1-3-7-30). Mirrors ui/review/ReviewScreens.kt.
import { registerRoutes, on, ls, render, back, resetLocal } from '../app.js';
import { C, getItem } from '../content.js';
import { P, Srs, dueKeys, stageCounts, learn, review, today } from '../store.js';
import { canOpen } from '../access.js';
import { bn, esc, escBr, MOD, shuffle, STAGE_COLORS, WRONG, AMBER } from '../util.js';
import { screen, card, btn, section, emptyState, progressBar, posChip, speakBtn, tag, flipCard, isFlipped, setFlipped } from '../ui.js';
import { shareButton } from '../share.js';
import { moreLocked } from '../lock.js';

/** Which modules feed "নতুন পাঠ" first, per learner goal. Root words come last (there are 2,694). */
function moduleOrder(goal) {
  return {
    job: ['EQUIVALENTS', 'CONFUSED', 'COLLOCATIONS', 'MEMORY_HOOKS', 'WORD_BUILDING', 'ROOT_POWER'],
    ielts: ['READ', 'PARAPHRASE', 'LISTEN', 'WRITE', 'COLLOCATIONS', 'MEMORY_HOOKS'],
    foundation: ['WORD_BUILDING', 'MEMORY_HOOKS', 'COLLOCATIONS', 'ROOT_POWER', 'CONFUSED', 'EQUIVALENTS'],
  }[goal] || ['MEMORY_HOOKS', 'COLLOCATIONS', 'CONFUSED', 'EQUIVALENTS', 'WORD_BUILDING', 'READ'];
}

/** New cards for today's lesson, interleaving modules so a lesson mixes chapters. Locked cards are skipped. */
export function newItemsFor(goal, cards, count) {
  let order = moduleOrder(goal);
  const open = C.items.filter((i) => !(i.key in cards) && canOpen(i.key));
  // In the free version only a few modules have open cards; use those in book order.
  const present = new Set(open.map((i) => i.module));
  if (order.filter((m) => present.has(m)).length < 2) order = [...order, ...['MEMORY_HOOKS', 'ROOT_POWER', 'PARAPHRASE', 'WRITE']];
  const by = new Map();
  open.forEach((i) => { if (!by.has(i.module)) by.set(i.module, []); by.get(i.module).push(i); });
  const queues = [...new Set(order)].map((m) => by.get(m)).filter((q) => q && q.length).map((q) => q.slice());
  const out = [];
  let i = 0;
  while (out.length < count && queues.some((q) => q.length)) {
    // Pattern: two cards from the goal's main module, then one from the others in turn.
    const preferred = queues.length === 1 || i % 3 !== 2 ? 0 : 1 + (Math.floor(i / 3) % (queues.length - 1));
    const src = queues[preferred].length ? queues[preferred] : queues.find((q) => q.length);
    out.push(src.shift());
    i++;
  }
  return out;
}

export function itemRow(item, href = '') {
  if (!canOpen(item.key)) {
    return `<button class="card click locked" data-act="buy"><div class="row"><div class="grow"><b>${esc(item.title)}</b>
      <p class="muted small">${bn(MOD[item.module].number)}. ${esc(MOD[item.module].titleEn)}</p></div><span class="lock-i">🔒</span></div></button>`;
  }
  const inner = `<div class="row"><div class="grow"><b>${esc(item.title)}</b><p>${escBr(item.answer)}</p>
    <p class="muted small">${bn(MOD[item.module].number)}. ${esc(MOD[item.module].titleEn)}</p></div>
    ${item.pos ? posChip(item.pos, false) : ''}${speakBtn(item.speak)}</div>`;
  return href ? `<a class="card click" href="${href}">${inner}</a>` : card(inner);
}

function reviewHub() {
  const due = dueKeys().length;
  const counts = stageCounts();
  const struggling = Object.entries(P.cards).filter(([, s]) => s.wrong > 0 && s.stage < Srs.MASTERED).map(([k]) => getItem(k)).filter(Boolean);
  const body = `
    ${card(`<h2 class="title">${due > 0 ? `আজ ${bn(due)}টি শব্দ রিভিউ করুন` : 'আজকের রিভিউ শেষ ✓'}</h2>
      <p class="muted">ঠিক সময়ে রিভিউ করলে শব্দ স্থায়ী স্মৃতিতে চলে যায়।</p>
      <div class="stack tight">${btn('রিভিউ শুরু করুন', '', { href: due > 0 ? '#/session/due' : '', cls: `wide ${due > 0 ? '' : 'disabled'}` })}
      ${btn(`নতুন ${bn(P.dailyGoal)}টি শব্দ শিখুন`, '', { href: '#/session/new', cls: 'wide outline' })}</div>`, { accent: 'var(--tertiary)' })}
    ${section('আপনার শব্দভান্ডার')}
    <div class="card">${[1, 2, 3, 4, 5].map((s) => `<div class="row stage"><i class="dot" style="background:${STAGE_COLORS[s]}"></i>
      <span class="grow">${Srs.STAGE_NAMES[s]}</span><b style="color:${STAGE_COLORS[s]}">${bn(counts[s])}টি</b></div>`).join('')}</div>
    ${btn(`🔖 বুকমার্ক করা শব্দ (${bn(P.bookmarks.length)})`, '', { href: '#/bookmarks', cls: 'wide outline' })}
    ${struggling.length ? section('যেগুলো বারবার ভুল হচ্ছে', WRONG) + `<div class="stack">${struggling.slice(0, 30).map((i) => itemRow(i)).join('')}</div>` : ''}`;
  return screen({ title: 'রিভিশন', subtitle: '১-৩-৭-৩০ দিনের পুনরাবৃত্তি', backTo: false, search: true, body });
}

/** mode: "due" (SRS review), "new" (today's lesson) or "bookmarks" (free practice). */
function session(mode) {
  const st = ls(`session:${mode}`, () => {
    const keys = mode === 'new' ? newItemsFor(P.goal, P.cards, P.dailyGoal)
      : mode === 'bookmarks' ? shuffle(P.bookmarks.map(getItem).filter((i) => i && canOpen(i.key)))
        : shuffle(dueKeys().map(getItem).filter(Boolean));
    return { queue: keys, i: 0, remembered: 0 };
  });
  const { queue } = st;
  const title = { new: 'নতুন পাঠ', bookmarks: 'বুকমার্ক অনুশীলন' }[mode] || 'রিভিউ';
  let body;
  if (!queue.length) {
    body = emptyState('🎉', 'এখন কিছু নেই', mode === 'due' ? 'আজকের সব রিভিউ শেষ। নতুন পাঠ শুরু করতে পারেন।'
      : mode === 'new' ? 'ফ্রি সংস্করণের সব শব্দ শেখা হয়ে গেছে।' : 'এখানে এখনো কোনো শব্দ নেই।');
    if (mode === 'new') body += moreLocked('পুরো অ্যাপে আরও কয়েক হাজার শব্দ');
  } else if (st.i >= queue.length) {
    body = emptyState('🏆', 'সেশন শেষ!', `${bn(queue.length)}টি কার্ডের মধ্যে ${bn(st.remembered)}টি মনে ছিল। আগামীকাল আবার দেখা হবে।`) +
      btn('ফিরে যান', 'session-done', { arg: mode, cls: 'wide' });
  } else {
    const item = queue[st.i];
    const state = P.cards[item.key];
    const fid = `s:${mode}:${st.i}`;
    const flipped = isFlipped(fid);
    const front = `<div class="row"><h2 class="h-md grow">${esc(item.title)}</h2>${speakBtn(item.speak)}</div>
      ${item.pos ? posChip(item.pos) : ''}<p class="muted">${esc(item.subtitle)}</p>
      <p class="tap-hint">অর্থ মনে করার চেষ্টা করুন, তারপর ট্যাপ করুন 👆</p>`;
    const backSide = `<div class="row"><b class="grow primary-t">${esc(item.title)}</b>${shareButton('item', item.key)}</div>
      <p class="h-sm">${escBr(item.answer)}</p>${item.detail ? `<p>${escBr(item.detail)}</p>` : ''}`;
    let actions;
    if (!flipped) actions = btn('উত্তর দেখুন', 'flip', { arg: fid, cls: 'wide' });
    else if (mode === 'new' || !state) {
      actions = btn('শিখেছি ✓ রিভিউতে যোগ করুন', 'session-learn', { arg: mode, cls: 'wide' }) + btn('এড়িয়ে যান', 'session-skip', { arg: mode, cls: 'wide outline' });
    } else {
      actions = `<div class="grid3">${btn('ভুলে গেছি', 'session-grade', { arg: `${mode}|forgot`, cls: 'red' })}
        ${btn('একটু কষ্ট', 'session-grade', { arg: `${mode}|hard`, cls: 'amber' })}
        ${btn('মনে ছিল', 'session-grade', { arg: `${mode}|remembered`, cls: 'green' })}</div>`;
    }
    body = `${progressBar(st.i / queue.length)}
      ${state ? tag(Srs.STAGE_NAMES[state.stage], STAGE_COLORS[state.stage]) : tag('নতুন শব্দ', AMBER)}
      ${flipCard(fid, front, backSide)}
      ${flipped && state?.stage === 3 ? `<label class="field"><span>৭ম দিন: শব্দটি দিয়ে নিজের একটি বাক্য লিখুন</span><textarea rows="2"></textarea></label>` : ''}
      <div class="stack tight">${actions}</div>`;
  }
  return screen({ title, subtitle: queue.length ? `${bn(Math.min(st.i + 1, queue.length))} / ${bn(queue.length)}` : '', body: `<div class="stack">${body}</div>` });
}

function next(mode) {
  const st = ls(`session:${mode}`, () => null);
  setFlipped(`s:${mode}:${st.i}`, false);
  st.i++;
  render();
}
on('session-learn', (mode) => {
  const st = ls(`session:${mode}`, () => null);
  learn(st.queue[st.i].key, { render: false });
  st.remembered++;
  next(mode);
});
on('session-skip', (mode) => next(mode));
on('session-grade', (arg) => {
  const [mode, grade] = arg.split('|');
  const st = ls(`session:${mode}`, () => null);
  review(st.queue[st.i].key, grade);
  if (grade !== 'forgot') st.remembered++;
  next(mode);
});
on('session-done', (mode) => { resetLocal(`session:${mode}`); back('#/review'); });

registerRoutes({
  review: () => { resetLocal('session:'); return reviewHub(); },
  session: (mode) => session(mode || 'due'),
});
export { today };
