// Me, Bookmarks, Settings and About. Mirrors ui/profile/ProfileScreens.kt.
// The web version has no reminder notifications; instead it offers a backup file of the progress.
import { registerRoutes, on, openModal, closeModal, toast, canInstall, isStandalone } from '../app.js';
import { getItem } from '../content.js';
import { P, Srs, stageCounts, currentStreak, updateSettings, updateProfile, resetAll, exportJson, importJson } from '../store.js';
import { isUnlocked, SALES } from '../access.js';
import { speak, canSpeak } from '../speech.js';
import { bn, esc, GOALS, STAGE_COLORS } from '../util.js';
import { screen, card, section, btn, tag, emptyState, icon, muted } from '../ui.js';
import { itemRow } from './review.js';
import { itemHref, installCard } from './home.js';
import { purchaseHtml, unlockButton, buySteps, googleBtn } from '../lock.js';
import { CLOUD } from '../cloud.js';

const VERSION = '1.0.0';

function me() {
  const counts = stageCounts();
  const learned = Object.keys(P.cards).length;
  const hooks = Object.keys(P.cards).filter((k) => k.startsWith('hook:')).length;
  const pairs = Object.keys(P.cards).filter((k) => k.startsWith('pair:')).length;
  const badges = [
    ['🌱', 'প্রথম শব্দ', learned >= 1], ['📚', '১০০ শব্দ', learned >= 100], ['🧠', 'Memory Master', hooks >= 100],
    ['⚖️', 'Confusion Killer', pairs >= 100], ['🔥', '৭ দিনের Streak', P.bestStreak >= 7], ['🏅', '৩০ দিনের Streak', P.bestStreak >= 30],
    ['🏛️', 'BCS Ready', [8, 9, 10].some((s) => (P.examBest[s] || 0) > 20)], ['💎', '১০টি স্থায়ী শব্দ', counts[Srs.MASTERED] >= 10],
  ];
  const goal = GOALS.find((g) => g[0] === P.goal)?.[1] || '';
  const menu = (ic, text, href) => `<a class="menu-row" href="${href}">${icon(ic)}<span class="grow">${esc(text)}</span>${icon('arrow')}</a>`;
  const body = `
    <div class="hero col"><h2 class="h-sm on-dark">${esc(P.name || 'শিক্ষার্থী')}</h2>
      <p class="gold-t">⭐ ${bn(P.xp)} XP · লেভেল ${bn(1 + Math.floor(P.xp / 500))}</p>
      <p class="on-dark">🔥 বর্তমান Streak ${bn(currentStreak())} দিন · সর্বোচ্চ ${bn(P.bestStreak)} দিন</p>
      <p class="on-dark-muted">${isUnlocked() ? '✅ পূর্ণ সংস্করণ' : '🔓 ফ্রি সংস্করণ'}</p></div>
    ${accountCard()}
    <div class="grid3">${[['শেখা শব্দ', learned], ['স্থায়ী', counts[Srs.MASTERED]], ['পরীক্ষা', P.examHistory.length]]
      .map(([l, v]) => card(`<p class="h-sm primary-t">${bn(v)}</p><p class="small">${l}</p>`)).join('')}</div>
    ${section('১-৩-৭-৩০ অগ্রগতি')}<div class="wrap">${[1, 2, 3, 4, 5].map((s) => tag(`${Srs.STAGE_NAMES[s]}: ${bn(counts[s])}`, STAGE_COLORS[s])).join('')}</div>
    ${section('ব্যাজ')}<div class="grid3">${badges.map(([e, t, ok]) => card(`<p class="emoji-l">${ok ? e : '🔒'}</p><p class="small ${ok ? '' : 'muted'}">${t}</p>`,
      { accent: ok ? 'var(--gold)' : '' })).join('')}</div>
    ${installCard()}
    <div class="card menu">${menu('bookmark', 'বুকমার্ক', '#/bookmarks')}
      ${CLOUD.admin ? menu('settings', 'অ্যাডমিন প্যানেল', '#/admin') : ''}
      ${menu('settings', 'সেটিংস', '#/settings')}${menu('info', 'অ্যাপ ও লেখক পরিচিতি', '#/about')}</div>`;
  return screen({ title: 'আমি', subtitle: goal, backTo: false, body: `<div class="stack">${body}</div>` });
}

/** Login state and the full version: how to buy, or who it is unlocked for. */
function accountCard() {
  const u = CLOUD.user;
  const e = CLOUD.enrolled;
  const head = u ? `<p class="small">লগইন: <b class="en">${esc(u.email)}</b></p>` : '';
  if (isUnlocked()) {
    const exp = e && e.expMs ? ` · মেয়াদ ${bn(new Date(e.expMs).toLocaleDateString('en-GB'))} পর্যন্ত` : '';
    return card(`<div class="row"><span class="emoji-l">✅</span><div class="grow"><b>পুরো অ্যাপ খোলা আছে</b>
      <p class="muted small">${CLOUD.admin && !e ? 'অ্যাডমিন' : `পূর্ণ সংস্করণ${exp}`}</p></div></div>${head}
      ${u ? `<div class="row">${btn('🔄 আবার যাচাই করুন', 'recheck', { cls: 'outline' })}${btn('লগআউট', 'signout', { cls: 'text' })}</div>` : ''}`,
    { accent: 'var(--correct)', cls: 'account' });
  }
  if (['loading', 'checking'].includes(CLOUD.status)) return card(muted('অ্যাকাউন্ট যাচাই করা হচ্ছে…'), { cls: 'account' });
  return card(`<div class="row"><span class="emoji-l">🔓</span><div class="grow"><b>পুরো অ্যাপ খুলুন · ${SALES.price}</b>
      <p class="muted small">সব ১১টি অধ্যায়, যেকোনো ডিভাইসে একই Gmail দিয়ে</p></div></div>
    ${CLOUD.status === 'offline' && !u ? muted('লগইন করতে ইন্টারনেট সংযোগ লাগবে।') : buySteps()}
    ${u ? btn('লগআউট', 'signout', { cls: 'text' }) : ''}`, { accent: 'var(--gold)', cls: 'account' });
}

function bookmarks() {
  const items = P.bookmarks.map(getItem).filter(Boolean);
  const body = items.length
    ? btn('ফ্ল্যাশকার্ডে অনুশীলন করুন', '', { href: '#/session/bookmarks', cls: 'wide' }) + items.map((i) => itemRow(i, itemHref(i))).join('')
    : emptyState('🔖', 'কোনো বুকমার্ক নেই', 'Memory Hook বা Confused Words-এ 🔖 চাপলে এখানে জমা হবে।');
  return screen({ title: 'বুকমার্ক', subtitle: `${bn(items.length)}টি শব্দ`, body: `<div class="stack">${body}</div>` });
}

const chips = (act, options, current) => `<div class="chips wrap">${options.map(([v, l]) =>
  `<button class="chip ${String(current) === String(v) ? 'on' : ''}" data-act="${act}" data-arg="${esc(v)}">${esc(l)}</button>`).join('')}</div>`;

function settings() {
  const st = P.settings;
  const body = `
    ${section('প্রোফাইল')}
    <label class="field"><span>নাম</span><input data-input="name" value="${esc(P.name)}" autocomplete="name"></label>
    <p>লক্ষ্য</p>${chips('set-goal', GOALS.map((g) => [g[0], g[1]]), P.goal)}
    <p>দৈনিক লক্ষ্য</p>${chips('set-daily', [5, 10, 20, 30].map((n) => [n, `${bn(n)}টি`]), P.dailyGoal)}
    ${section('দেখার ধরন')}${chips('set-theme', [['dark', 'ব্র্যান্ড ডার্ক 🌙'], ['light', 'লাইট ☀️'], ['system', 'ফোনের মতো']], st.theme)}
    <label class="field"><span>লেখার আকার: ${bn(Math.round(st.fontScale * 100))}%</span>
      <input type="range" min="0.85" max="1.4" step="0.05" value="${st.fontScale}" data-change="set-font"></label>
    ${section('উচ্চারণ')}
    ${canSpeak() ? `<label class="field"><span>কথার গতি: ${bn(Math.round(st.ttsRate * 100))}%</span>
      <input type="range" min="0.5" max="1.3" step="0.1" value="${st.ttsRate}" data-change="set-rate"></label>
      ${btn('🔊 পরীক্ষা করুন', 'speak', { arg: 'Vocabsolution makes vocabulary simple.', cls: 'outline' })}`
    : '<p class="muted">এই ব্রাউজারে উচ্চারণ শোনার সুবিধা নেই। Chrome, Edge বা Safari ব্যবহার করুন।</p>'}
    ${section('ডেটা ও ব্যাকআপ')}
    <p class="muted small">আপনার অগ্রগতি এই ডিভাইসের ব্রাউজারে সংরক্ষিত থাকে। ফোন বদলালে বা ব্রাউজারের ডেটা মুছলে হারাতে পারে, তাই মাঝে মাঝে ব্যাকআপ রাখুন।</p>
    ${btn(`${icon('download')} ব্যাকআপ ফাইল ডাউনলোড`, 'backup', { cls: 'wide outline' })}
    <label class="btn wide outline file-btn">ব্যাকআপ থেকে ফেরত আনুন<input type="file" accept="application/json,.json" data-change="restore" hidden></label>
    ${btn('সব অগ্রগতি মুছে ফেলুন', 'reset-ask', { cls: 'wide outline danger' })}`;
  return screen({ title: 'সেটিংস', body: `<div class="stack">${body}</div>` });
}

import { onInput } from '../app.js';
onInput('name', (v) => updateProfile({ name: v }, { render: false }));
on('set-goal', (v) => updateProfile({ goal: v }));
on('set-daily', (v) => updateProfile({ dailyGoal: Number(v) }));
on('set-theme', (v) => updateSettings({ theme: v }));
on('set-font', (v) => updateSettings({ fontScale: Number(v) }));
on('set-rate', (v) => updateSettings({ ttsRate: Number(v) }));
on('backup', () => {
  const blob = new Blob([exportJson()], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `vocabsolution-backup-${new Date().toISOString().slice(0, 10)}.json`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  toast('ব্যাকআপ ফাইল ডাউনলোড হয়েছে');
});
on('restore', (_, el) => {
  const file = el.files?.[0];
  if (!file) return;
  file.text().then((t) => { importJson(t); toast('অগ্রগতি ফেরত আনা হয়েছে ✓'); })
    .catch(() => toast('ফাইলটি সঠিক Vocabsolution ব্যাকআপ নয়'));
  el.value = '';
});
on('reset-ask', () => openModal(`<h2>নিশ্চিত?</h2><p>শেখা শব্দ, রিভিউ, বুকমার্ক ও পরীক্ষার ফলাফল মুছে যাবে। এটি ফেরানো যাবে না।</p>
  <div class="dialog-actions">${btn('বাতিল', 'close-modal', { cls: 'text' })}${btn('মুছে ফেলুন', 'reset-do', { cls: 'red' })}</div>`));
on('reset-do', () => { resetAll(); closeModal(); toast('সব অগ্রগতি মুছে ফেলা হয়েছে'); });

function about() {
  const body = `
    <div class="hero col"><h2 class="h-lg on-dark">Vocabsolution</h2><p class="gold-t"><b>by English Doctor</b></p>
      <p class="on-dark">সবার জন্য একটি পূর্ণাঙ্গ শব্দভাণ্ডার সমাধান</p><p class="on-dark-muted small">ওয়েব সংস্করণ ${VERSION}</p></div>
    ${card(`<p class="label gold-l">Developed & Authored by</p><h3 class="title">Shahjalal Sultanate (English Doctor)</h3>
      <p class="title">শাহজালাল সালতানাত (ইংলিশ ডক্টর)</p>
      <p>ঢাকা বিশ্ববিদ্যালয় থেকে ইংরেজিতে স্নাতকোত্তর; English Doctor-এর প্রতিষ্ঠাতা। English Coach, Senior Faculty, Corporate Trainer, Teacher Trainer ও Head of R&D, এবং একজন Gemini Certified Educator। Cambridge ও Myanmar Curriculum-এ শিক্ষকতা এবং BRAC Education Program-এ Teacher Training-এর অভিজ্ঞতা রয়েছে।</p>`)}
    ${card(`<h3 class="title">English Doctor-এর লক্ষ্য</h3><p>• ইংরেজি বলার ভয় দূর করা<br>• মুখস্থ নয়, বাস্তব জীবনে ইংরেজির ব্যবহার শেখানো</p>`)}
    ${card(`<h3 class="title">যোগাযোগ</h3><a class="link" href="tel:01682888114">📞 ০১৬৮২ ৮৮৮ ১১৪</a><br>
      <a class="link" href="mailto:englishdoctorbd@gmail.com">✉️ englishdoctorbd@gmail.com</a>
      <p class="small">Facebook, LinkedIn, TikTok, Instagram ও YouTube-এ শাহজালাল সালতানাত (ইংলিশ ডক্টর)</p>`)}
    <p class="muted small">© English Doctor. সর্বস্বত্ব সংরক্ষিত। লেখকের লিখিত অনুমতি ছাড়া এই অ্যাপ বা বইয়ের কোনো অংশ কপি, পুনর্মুদ্রণ বা বিতরণ করা যাবে না।<br>ফন্ট: Hind Siliguri (SIL Open Font License)।</p>`;
  return screen({ title: 'অ্যাপ পরিচিতি', body: `<div class="stack">${body}</div>` });
}

registerRoutes({ me, bookmarks, settings, about, buyPage: () => screen({ title: 'পুরো অ্যাপ', body: purchaseHtml('Vocabsolution পূর্ণ সংস্করণ') }) });
export { speak, canInstall, isStandalone };
