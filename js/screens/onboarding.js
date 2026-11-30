// First run: four intro pages (no placement test in the web version).
import { registerRoutes, on, ls, render } from '../app.js';
import { completeOnboarding } from '../store.js';
import { bn, esc, GOALS, STAGE_COLORS } from '../util.js';
import { btn, card, posLegend } from '../ui.js';

const st = () => ls('onb', () => ({ page: 0, name: '', goal: 'general', daily: 10 }));

function intro(big, title, text, extra) {
  return `<div class="hero col intro"><p class="intro-big">${big}</p><p class="intro-t">${title}</p></div><p class="lead">${text}</p>${extra}`;
}

function onboarding() {
  const s = st();
  let page;
  if (s.page === 0) {
    page = intro('Vocabsolution', 'সবার জন্য একটি পূর্ণাঙ্গ শব্দভাণ্ডার সমাধান',
      'মুখস্থ নয়, বুঝে শেখা। শব্দকে ভেঙে তার গঠন বুঝুন, এক মূল থেকে পুরো শব্দ-পরিবার চিনুন, আর গল্পে গল্পে কঠিন শব্দ মনে রাখুন।',
      '<p class="gold-l"><b>by English Doctor</b></p>');
  } else if (s.page === 1) {
    page = intro('১-৩-৭-৩০', 'দিনের পুনরাবৃত্তি পদ্ধতি',
      '১ম দিন শিখুন, ৩য় দিন যাচাই করুন, ৭ম দিন বাক্যে ব্যবহার করুন, ৩০তম দিনে ঝালিয়ে নিন। অ্যাপ নিজেই মনে করিয়ে দেবে কোন শব্দ কবে দেখতে হবে।',
      `<div class="row">${['১', '৩', '৭', '৩০'].map((d, i) => `<span class="daydot" style="background:${STAGE_COLORS[i + 1]}">${d}</span>`).join('')}</div>`);
  } else if (s.page === 2) {
    page = intro('রঙ ও সংকেত', 'এক নজরে পদ চিনুন',
      'বইয়ের মতোই প্রতিটি শব্দের রঙ ও চিহ্ন তার পদ নির্দেশ করে। রঙের পাশাপাশি চিহ্নও থাকে, তাই সবাই সহজে চিনতে পারবেন।', posLegend());
  } else {
    page = `<h1 class="h-sm">আপনার লক্ষ্য কী?</h1>
      <label class="field"><span>আপনার নাম (ঐচ্ছিক)</span><input data-input="onb-name" value="${esc(s.name)}" autocomplete="name"></label>
      ${GOALS.map(([id, title, hint]) => card(`<b ${s.goal === id ? 'class="primary-t"' : ''}>${title}</b><p class="muted small">${hint}</p>`,
        { act: 'onb-goal', arg: id, accent: s.goal === id ? 'var(--primary)' : '' })).join('')}
      <p class="title">প্রতিদিন কয়টি শব্দ?</p>
      <div class="chips wrap">${[[5, '৫ মিনিট'], [10, '১০ মিনিট'], [20, '২০ মিনিট'], [30, '৩০ মিনিট']].map(([n, l]) =>
        `<button class="chip tall ${s.daily === n ? 'on' : ''}" data-act="onb-daily" data-arg="${n}">${bn(n)}টি<br><small>${l}</small></button>`).join('')}</div>`;
  }
  return `<main class="content onb"><div class="stack">${page}</div>
    <div class="onb-foot"><div class="dots">${[0, 1, 2, 3].map((i) => `<i class="${s.page === i ? 'on' : ''}"></i>`).join('')}</div><span class="grow"></span>
      ${s.page < 3 ? btn('এড়িয়ে যান', 'onb-page', { arg: 3, cls: 'text' }) + btn('পরবর্তী', 'onb-page', { arg: s.page + 1 }) : btn('পরবর্তী', 'onb-done')}</div></main>`;
}
import { onInput } from '../app.js';
onInput('onb-name', (v) => { st().name = v; });
on('onb-page', (p) => { st().page = Number(p); render(); window.scrollTo(0, 0); });
on('onb-goal', (g) => { st().goal = g; render(); });
on('onb-daily', (n) => { st().daily = Number(n); render(); });
on('onb-done', () => { const s = st(); completeOnboarding(s.name, s.goal, s.daily); });

registerRoutes({ onboarding });
