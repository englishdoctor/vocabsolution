// First run: one page — the learner's goal. The app opens straight on it.
import { registerRoutes, on, ls, render, onInput } from '../app.js';
import { completeOnboarding } from '../store.js';
import { bn, esc, GOALS } from '../util.js';
import { btn, card } from '../ui.js';

const st = () => ls('onb', () => ({ name: '', goal: 'general', daily: 10 }));

function onboarding() {
  const s = st();
  return `<main class="content onb"><div class="stack">
    <div class="row onb-brand"><span class="boot-logo small-logo">V</span><div><b class="title">Vocabsolution</b>
      <p class="gold-l small"><b>by English Doctor</b> · মুখস্থ নয়, বুঝে শেখা</p></div></div>
    <h1 class="h-sm">আপনার লক্ষ্য কী?</h1>
    <label class="field"><span>আপনার নাম (ঐচ্ছিক)</span><input data-input="onb-name" value="${esc(s.name)}" autocomplete="name"></label>
    ${GOALS.map(([id, title, hint]) => card(`<b ${s.goal === id ? 'class="primary-t"' : ''}>${title}</b><p class="muted small">${hint}</p>`,
      { act: 'onb-goal', arg: id, accent: s.goal === id ? 'var(--primary)' : '' })).join('')}
    <p class="title">প্রতিদিন কয়টি শব্দ?</p>
    <div class="chips wrap">${[[5, '৫ মিনিট'], [10, '১০ মিনিট'], [20, '২০ মিনিট'], [30, '৩০ মিনিট']].map(([n, l]) =>
      `<button class="chip tall ${s.daily === n ? 'on' : ''}" data-act="onb-daily" data-arg="${n}">${bn(n)}টি<br><small>${l}</small></button>`).join('')}</div>
  </div>
  <div class="onb-foot">${btn('শুরু করুন', 'onb-done', { cls: 'wide' })}</div></main>`;
}

onInput('onb-name', (v) => { st().name = v; });
on('onb-goal', (g) => { st().goal = g; render(); });
on('onb-daily', (n) => { st().daily = Number(n); render(); });
on('onb-done', () => { const s = st(); completeOnboarding(s.name, s.goal, s.daily); });

registerRoutes({ onboarding });
