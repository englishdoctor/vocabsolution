// Home, Learn hub and Search. Mirrors ui/home, ui/learn/LearnHubScreen.kt and ui/search.
import { registerRoutes, on, canInstall, install, isStandalone, isIos, openModal, resetLocal } from '../app.js';
import { isUnlocked, FREE, PARTLY_FREE } from '../access.js';
import { C, search, getItem, wordOfTheDay } from '../content.js';
import { P, today, todayDone, dueKeys, currentStreak } from '../store.js';
import { bn, esc, MODULES, MOD, MODULE_BLURB, PART_TITLES, partColor, groupBy } from '../util.js';
import { screen, card, ring, posChip, ipa, speakBtn, section, btn, emptyState, searchField, query, muted, icon } from '../ui.js';
import { newItemsFor, itemRow } from './review.js';
import { shareButton } from '../share.js';

export const moduleHref = (id) => (id === 'EXAM' ? '#/exam' : `#/module/${id}`);

function greeting() {
  const h = new Date().getHours();
  return h >= 5 && h <= 11 ? 'শুভ সকাল' : h >= 12 && h <= 16 ? 'শুভ দুপুর' : h >= 17 && h <= 19 ? 'শুভ সন্ধ্যা' : 'শুভ রাত্রি';
}

export function installCard() {
  if (isStandalone()) return '';
  if (canInstall()) {
    return card(`<div class="row"><span class="emoji-l">📲</span><div class="grow"><b>অ্যাপ হিসেবে ইনস্টল করুন</b>
      <p class="muted small">হোম স্ক্রিন থেকে এক ট্যাপে খুলুন, ইন্টারনেট ছাড়াই চলবে।</p></div>${btn('ইনস্টল', 'install')}</div>`, { accent: 'var(--gold)' });
  }
  if (isIos()) {
    return card(`<div class="row"><span class="emoji-l">📲</span><div class="grow"><b>iPhone-এ ইনস্টল করুন</b>
      <p class="muted small">Safari-তে শেয়ার বোতাম <b>⎋</b> চাপুন, তারপর “Add to Home Screen” বেছে নিন।</p></div></div>`, { accent: 'var(--gold)' });
  }
  return '';
}
on('install', () => install());

function home() {
  const t = today();
  const due = dueKeys().length;
  const done = todayDone();
  const streak = currentStreak();
  // The free version picks the word of the day from its open stories.
  const wod = isUnlocked() ? wordOfTheDay(t) : C.hooks.find((h) => h.id === FREE.hooks[t % FREE.hooks.length]);
  const newAvailable = newItemsFor(P.goal, P.cards, 1).length > 0;
  // The free version starts people on the chapters that have open parts.
  const quick = !isUnlocked() ? ['MEMORY_HOOKS', 'ROOT_POWER', 'PARAPHRASE', 'WRITE'] : {
    job: ['EXAM', 'EQUIVALENTS', 'CONFUSED', 'WORD_BUILDING'],
    ielts: ['READ', 'PARAPHRASE', 'LISTEN', 'WRITE'],
    foundation: ['WORD_BUILDING', 'ROOT_POWER', 'MEMORY_HOOKS', 'EQUIVALENTS'],
  }[P.goal] || ['MEMORY_HOOKS', 'COLLOCATIONS', 'CONFUSED', 'EQUIVALENTS'];

  const body = `
    <div class="row hello">
      <div class="grow"><h1 class="h-lg">${greeting()}${P.name ? `, ${esc(P.name)}` : ''}!</h1>
      <p class="muted">আজও একটু একটু করে এগিয়ে যাই।</p></div>
      <a class="icon-btn" href="#/search" aria-label="খুঁজুন">${icon('search')}</a>
    </div>
    <div class="hero">
      ${ring(done / P.dailyGoal, 'var(--gold)', 84, 8, `<b class="on-dark">${bn(Math.min(done, P.dailyGoal))}/${bn(P.dailyGoal)}</b>`)}
      <div class="grow">
        <p class="on-dark-muted">আজকের লক্ষ্য</p>
        <p class="hero-t">${done >= P.dailyGoal ? 'লক্ষ্য পূরণ! চমৎকার 🎉' : `আরও ${bn(P.dailyGoal - done)}টি বাকি`}</p>
        <p class="gold-t">🔥 ${bn(streak)} দিনের Streak · ⭐ ${bn(P.xp)} XP</p>
      </div>
    </div>
    <div class="grid2">
      ${card(`<b>🔁 রিভিউ</b><p class="muted small">${due > 0 ? `${bn(due)}টি শব্দ অপেক্ষায়` : 'আজ কোনো রিভিউ নেই'}</p>`, { href: '#/session/due', accent: 'var(--tertiary)' })}
      ${card(`<b>✨ নতুন পাঠ</b><p class="muted small">${newAvailable ? `${bn(P.dailyGoal)}টি নতুন শব্দ` : 'সব শব্দ শেখা হয়েছে!'}</p>`, { href: newAvailable ? '#/session/new' : '', accent: 'var(--secondary)' })}
    </div>
    ${card(`
      <p class="label gold-l">আজকের শব্দ · Word of the Day</p>
      <div class="row"><h2 class="h-md grow">${esc(wod.word)}</h2>${shareButton('hook', wod.id)}${speakBtn(wod.word)}</div>
      <div class="row wrap">${posChip(wod.pos)}${ipa(wod.ipa)}</div>
      <p class="title">${esc(wod.meaningBn)}</p>
      <p class="muted">ধ্বনি-সূত্র: ${esc(wod.soundHookBn)}</p>
      <a class="more" href="#/hook/${wod.order - 1}">গল্পটি পড়ুন ${icon('arrow')}</a>`)}
    ${installCard()}
    ${section('দ্রুত শুরু করুন', 'var(--on)')}
    <div class="grid2">${quick.map((id) => {
      const m = MOD[id];
      return card(`<p class="label" style="color:${partColor(m.part)}">অধ্যায় ${bn(m.number)}</p>
        <b class="clamp2">${esc(m.titleEn)}</b><p class="muted small clamp1">${esc(m.titleBn)}</p>`, { href: moduleHref(id), accent: partColor(m.part) });
    }).join('')}</div>
    ${btn('সব অধ্যায় দেখুন', '', { href: '#/learn', cls: 'wide' })}`;
  return `<main class="content home">${body}</main>`;
}

function learnHub() {
  const totals = {};
  C.items.forEach((i) => { totals[i.module] = (totals[i.module] || 0) + 1; });
  const learned = {};
  Object.keys(P.cards).forEach((k) => { const it = getItem(k); if (it) learned[it.module] = (learned[it.module] || 0) + 1; });
  const parts = groupBy(MODULES, (m) => m.part);
  const body = [...parts].map(([part, mods]) => section(PART_TITLES[part], partColor(part)) + mods.map((m) => {
    const color = partColor(m.part);
    const f = m.id === 'EXAM' ? Object.keys(P.examBest).length / 10 : (learned[m.id] || 0) / (totals[m.id] || 1);
    return card(`<div class="row">${ring(f, color, 48, 5, `<b style="color:${color}">${bn(m.number)}</b>`)}
      <div class="grow"><b style="color:${color}">${esc(m.titleEn)}</b><p>${esc(m.titleBn)}</p>
      <p class="muted small">${esc(MODULE_BLURB[m.id])}</p></div>${isUnlocked() ? '' : PARTLY_FREE.has(m.id) ? '<span class="tag" style="--c:var(--correct)">ফ্রি অংশ</span>' : `<span class="lock-i">${icon('lock')}</span>`}</div>`, { href: moduleHref(m.id), accent: color });
  }).join('')).join('');
  return screen({ title: 'শিখুন', subtitle: '৪টি পর্ব · ১১টি অধ্যায়', backTo: false, search: true, body });
}

/** Jump from a search hit to where it lives in the book. */
export function itemHref(item) {
  const p = item.key.split(':');
  switch (p[0]) {
    case 'hook': return `#/hook/${C.hooks.findIndex((h) => h.id === p[1])}`;
    case 'pair': return `#/pair/${p[1]}`;
    case 'root': return `#/root/${p[1]}`;
    case 'mcq': return '#/exam';
    case 'readv': return `#/passage/${p[1]}`;
    case 'para': return `#/para/${Number(p[1].split('_')[1])}`;
    default: return `#/module/${item.module}`;
  }
}

function searchScreen() {
  const q = query('search');
  const results = search(q);
  const body = `${searchField('search', 'যেমন: mitigate বা প্রশমিত', { autofocus: true })}
    ${q.length >= 2 && !results.length ? emptyState('🔍', 'কিছু পাওয়া যায়নি', 'অন্য বানানে বা বাংলা অর্থ দিয়ে খুঁজে দেখুন।') : ''}
    ${results.length ? muted(`${bn(results.length)}টি ফলাফল`) : ''}
    <div class="stack">${results.map((i) => itemRow(i, itemHref(i))).join('')}</div>`;
  return screen({ title: 'খুঁজুন', subtitle: 'ইংরেজি বা বাংলায় লিখুন', body });
}

registerRoutes({ home: () => { resetLocal('session:'); return home(); }, learn: learnHub, search: searchScreen });
export { openModal };
