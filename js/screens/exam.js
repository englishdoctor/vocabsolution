// Exam Ready: 10 MCQ sets in three levels, timed exam and practice modes. Mirrors ui/exam/ExamScreens.kt.
import { registerRoutes, on, ls, render, openModal, closeModal, go, back, resetLocal, parseRoute } from '../app.js';
import { mcqSet } from '../content.js';
import { P, ExamRules, recordExam, learn } from '../store.js';
import { isUnlocked } from '../access.js';
import { bn, esc, groupBy, partColor, OPTION_KEYS, OPTION_LABELS, MCQ_TYPE_BN, CORRECT, WRONG } from '../util.js';
import { screen, card, section, muted, ring, btn, icon, progressBar, optionCard } from '../ui.js';
import { purchaseHtml } from '../lock.js';

const color = partColor(4);

function hub() {
  if (!isUnlocked()) {
    return screen({ title: 'Exam Ready', subtitle: 'চাকরির পরীক্ষার ১০টি MCQ সেট', backTo: false, accent: color,
      body: `${card(`<p class="title">১০টি সেট · ২৫০টি MCQ · ৩টি স্তর</p><p class="muted">প্রাথমিক শিক্ষক, এনটিআরসিএ, ব্যাংক ও বিসিএস ধাঁচের প্রশ্ন; ২০ মিনিটের টাইমার, ধরনভিত্তিক ফলাফল আর ভুলগুলো স্বয়ংক্রিয়ভাবে রিভিশনে।</p>`, { accent: color })}
        ${purchaseHtml('পরীক্ষার সেটগুলো কেনার পর খুলবে')}` });
  }
  let body = muted('প্রতিটি সেট ২০ মিনিটে শেষ করুন। ২৫-এর মধ্যে ২০টির বেশি সঠিক হলে পরের স্তর খুলে যাবে। ভুল উত্তরগুলো স্বয়ংক্রিয়ভাবে রিভিশনে যোগ হবে।');
  Object.entries(ExamRules.LEVEL_SETS).forEach(([level, sets]) => {
    const unlocked = ExamRules.isLevelUnlocked(level, P.examBest, P.placementLevel);
    body += section(`${ExamRules.LEVEL_BN[level]} · সেট ${bn(sets[0])}–${bn(sets[sets.length - 1])}`, color) + muted(ExamRules.LEVEL_HINT[level]);
    body += sets.map((set) => {
      const best = P.examBest[set];
      const inner = `<div class="row">${ring((best || 0) / 25, (best || 0) > ExamRules.PASS_ABOVE ? CORRECT : color, 44, 5,
        unlocked ? `<b style="color:${color}">${bn(set)}</b>` : icon('lock'))}
        <div class="grow"><b>MCQ সেট ${bn(set)}</b><p class="muted small">${!unlocked ? 'আগের স্তরে ২০-এর বেশি পেলে খুলবে'
          : best == null ? '২৫টি প্রশ্ন · ২০ মিনিট' : `সেরা স্কোর: ${bn(best)}/২৫`}</p></div></div>`;
      return unlocked ? card(inner, { act: 'exam-choose', arg: set, accent: color }) : card(inner, { cls: 'dim' });
    }).join('');
  });
  if (P.examHistory.length) {
    body += section('সাম্প্রতিক ফলাফল') + `<div class="card">${P.examHistory.slice(-5).reverse().map((a) => `<p>সেট ${bn(a.set)} · ${bn(a.score)}/২৫</p>`).join('')}</div>`;
  }
  return screen({ title: 'Exam Ready', subtitle: 'চাকরির পরীক্ষার ১০টি MCQ সেট', backTo: false, accent: color, body: `<div class="stack">${body}</div>` });
}

on('exam-choose', (set) => openModal(`<h2>MCQ সেট ${bn(set)}</h2>
  <p>পরীক্ষা মোড: ২০ মিনিটের টাইমার, শেষে ফলাফল।<br>অনুশীলন মোড: প্রতিটি উত্তরের পরই সঠিক উত্তর দেখুন।</p>
  <div class="dialog-actions">${btn('অনুশীলন', 'exam-start', { arg: `${set}|practice`, cls: 'text' })}${btn('পরীক্ষা ⏱️', 'exam-start', { arg: `${set}|exam` })}</div>`));
on('exam-start', (arg) => {
  const [set, mode] = arg.split('|');
  resetLocal(`exam:${set}:${mode}`);
  closeModal();
  go(`#/exam-session/${set}/${mode}`);
});

const fmt = (s) => `${bn(String(Math.floor(s / 60)).padStart(2, '0'))}:${bn(String(s % 60).padStart(2, '0'))}`;
let ticker = null;

function sessionState(set, mode) {
  return ls(`exam:${set}:${mode}`, () => ({ answers: {}, flagged: {}, current: 0, deadline: Date.now() + ExamRules.MINUTES * 60e3, submitted: false }));
}
const secondsLeft = (s) => Math.max(0, Math.round((s.deadline - Date.now()) / 1000));

function submit(set, mode) {
  const s = sessionState(set, mode);
  if (s.submitted) return;
  s.submitted = true;
  const qs = mcqSet(Number(set));
  const score = qs.filter((q) => s.answers[q.number] === q.answer).length;
  const byType = {};
  qs.forEach((q) => { byType[q.type] = (byType[q.type] || 0) + (s.answers[q.number] === q.answer ? 1 : 0); });
  const wrong = qs.filter((q) => s.answers[q.number] !== q.answer).map((q) => `mcq:${q.id}`);
  // Practice runs do not count towards unlocking levels; their mistakes still go to review.
  if (mode === 'practice') wrong.forEach((k) => learn(k, { render: false }));
  else recordExam(Number(set), score, byType, wrong);
}

function examSession(set, mode) {
  if (!isUnlocked()) return hub();
  const qs = mcqSet(Number(set));
  const s = sessionState(set, mode);
  const practice = mode === 'practice';
  if (!practice && !s.submitted && secondsLeft(s) <= 0) submit(set, mode);
  clearInterval(ticker);
  if (!practice && !s.submitted) {
    ticker = setInterval(() => {
      const r = parseRoute();
      if (r.name !== 'exam-session') { clearInterval(ticker); return; }
      const left = secondsLeft(s);
      const el = document.getElementById('timer');
      if (el) el.textContent = `⏱️ ${fmt(left)} বাকি`;
      if (left <= 0) { clearInterval(ticker); submit(set, mode); render(); }
    }, 1000);
  }
  const title = `MCQ সেট ${bn(set)}`;
  if (s.submitted && !practice) return screen({ title, subtitle: 'ফলাফল', accent: color, body: result(qs, s) });
  const q = qs[s.current];
  const chosen = s.answers[q.number];
  const reveal = practice && chosen != null;
  const navBtns = qs.map((qq, i) => {
    const answered = qq.number in s.answers;
    const label = bn(i + 1) + (s.flagged[qq.number] ? '⚑' : '');
    return `<button class="qn ${i === s.current ? 'cur' : answered ? 'done' : ''}" data-act="exam-go" data-arg="${set}|${mode}|${i}">${label}</button>`;
  }).join('');
  const opts = OPTION_KEYS.filter((k) => q.options[k] != null).map((k) => {
    const state = !reveal ? null : k === q.answer ? true : k === chosen ? false : null;
    return optionCard(`${OPTION_LABELS[k]}) ${q.options[k]}`, state, { act: 'exam-answer', arg: `${set}|${mode}|${k}`, selected: !practice && chosen === k });
  }).join('');
  const last = s.current === qs.length - 1;
  const body = `<div class="stack">${progressBar(Object.keys(s.answers).length / qs.length)}<div class="qnav">${navBtns}</div>
    <div class="row"><p class="hint grow">${bn(q.number)}. ${esc(MCQ_TYPE_BN[q.type] || '')}</p>
      ${practice ? '' : `<button class="icon-btn" data-act="exam-flag" data-arg="${set}|${mode}" aria-label="পরে দেখব">${icon(s.flagged[q.number] ? 'flag' : 'flagOff')}</button>`}</div>
    <h2 class="q">${esc(q.question)}</h2>${opts}
    ${reveal ? `<p class="verdict ${chosen === q.answer ? 'ok' : 'bad'}">${chosen === q.answer ? '✓ সঠিক!' : `✗ সঠিক উত্তর: ${OPTION_LABELS[q.answer]}) ${esc(q.options[q.answer])}`}</p>` : ''}
    <div class="grid2">${btn('← আগের', 'exam-go', { arg: `${set}|${mode}|${s.current - 1}`, cls: 'outline', disabled: s.current === 0 })}
      ${last ? btn(practice ? 'শেষ করুন' : 'জমা দিন', 'exam-submit', { arg: `${set}|${mode}` }) : btn('পরের →', 'exam-go', { arg: `${set}|${mode}|${s.current + 1}` })}</div>
    ${!practice && !last ? btn('এখনই জমা দিন', 'exam-submit', { arg: `${set}|${mode}`, cls: 'text wide' }) : ''}</div>`;
  return screen({ title, subtitle: practice ? 'অনুশীলন মোড' : '', accent: color,
    actions: practice ? '' : `<span class="timer" id="timer">⏱️ ${fmt(secondsLeft(s))} বাকি</span>`, body });
}

function result(qs, s) {
  const score = qs.filter((q) => s.answers[q.number] === q.answer).length;
  const passed = score > ExamRules.PASS_ABOVE;
  const c = passed ? CORRECT : color;
  return `<div class="stack">${card(`<div class="row">${ring(score / 25, c, 80, 8, `<b>${bn(score)}/২৫</b>`)}<div class="grow">
      <h2 class="h-sm">${passed ? 'অভিনন্দন! 🎉' : 'আরেকটু চেষ্টা 💪'}</h2><p>${passed ? 'পরের স্তর খুলে গেছে।' : 'পরের স্তর খুলতে ২০-এর বেশি লাগবে।'}</p></div></div>`, { accent: c })}
    ${section('ধরনভিত্তিক বিশ্লেষণ')}<div class="card">${[...groupBy(qs, (q) => q.type)].map(([type, list]) => {
      const ok = list.filter((q) => s.answers[q.number] === q.answer).length;
      return `<div class="row"><span class="grow">${esc(MCQ_TYPE_BN[type] || type)}</span><b style="color:${ok === list.length ? CORRECT : ok * 2 < list.length ? WRONG : 'inherit'}">${bn(ok)}/${bn(list.length)}</b></div>`;
    }).join('')}</div>
    ${section('উত্তরপত্র')}${qs.map((q) => {
      const ch = s.answers[q.number];
      return card(`<p><b>${bn(q.number)}. ${esc(q.question)}</b></p><p style="color:${CORRECT}">সঠিক: ${OPTION_LABELS[q.answer]}) ${esc(q.options[q.answer])}</p>
        ${ch === q.answer ? '' : `<p style="color:${WRONG}">${ch == null ? 'উত্তর দেওয়া হয়নি' : `আপনার উত্তর: ${OPTION_LABELS[ch]}) ${esc(q.options[ch])}`}</p>`}`);
    }).join('')}${btn('ঠিক আছে', 'back', { cls: 'wide' })}</div>`;
}

on('exam-go', (arg) => {
  const [set, mode, i] = arg.split('|');
  const s = sessionState(set, mode);
  const n = Number(i);
  if (n < 0 || n >= mcqSet(Number(set)).length) return;
  s.current = n;
  render();
});
on('exam-answer', (arg) => {
  const [set, mode, k] = arg.split('|');
  const s = sessionState(set, mode);
  const q = mcqSet(Number(set))[s.current];
  if (mode === 'practice' && s.answers[q.number] != null) return;
  s.answers[q.number] = k;
  render();
});
on('exam-flag', (arg) => {
  const [set, mode] = arg.split('|');
  const s = sessionState(set, mode);
  const q = mcqSet(Number(set))[s.current];
  s.flagged[q.number] = !s.flagged[q.number];
  render();
});
on('exam-submit', (arg) => {
  const [set, mode] = arg.split('|');
  if (mode === 'practice') { submit(set, mode); back('#/exam'); return; }
  const s = sessionState(set, mode);
  const left = mcqSet(Number(set)).length - Object.keys(s.answers).length;
  openModal(`<h2>জমা দেবেন?</h2><p>${left > 0 ? `${bn(left)}টি প্রশ্নের উত্তর দেওয়া হয়নি।` : 'সব প্রশ্নের উত্তর দেওয়া হয়েছে।'}</p>
    <div class="dialog-actions">${btn('ফিরে যান', 'close-modal', { cls: 'text' })}${btn('জমা দিন', 'exam-confirm', { arg })}</div>`);
});
on('exam-confirm', (arg) => {
  const [set, mode] = arg.split('|');
  submit(set, mode);
  closeModal();
  window.scrollTo(0, 0);
});

registerRoutes({ exam: hub, 'exam-session': examSession });
