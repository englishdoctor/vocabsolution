// Part 3 (IELTS): Listen Smart (ch. 7), Read Smart (ch. 8), Paraphrase Bank (ch. 9), Write Smart (ch. 10).
import { registerRoutes, on, ls, render, openModal } from '../app.js';
import { C } from '../content.js';
import { isLearned, learnMany } from '../store.js';
import { isUnlocked, canOpen, FREE } from '../access.js';
import { speak } from '../speech.js';
import { bn, esc, escBr, pos, partColor, shuffle, pick, uniq, groupBy, MOD, READ_SUBJECT_BN, CORRECT, WRONG, AMBER } from '../util.js';
import {
  screen, card, tabs, tabIndex, posChip, posMark, posLegend, ipa, speakBtn, learnChip, learnIcon, tag, muted, section,
  chipFilter, filterValue, searchField, query, quiz, quizState, makeQuestion, btn, ring, progressBar, emptyState,
} from '../ui.js';
import { lockedModule, moreLocked, lockedRow, lockPanel, unlockBlock } from '../lock.js';

const head = (id) => ({ title: MOD[id].titleEn, subtitle: `অধ্যায় ${bn(MOD[id].number)} · ${MOD[id].titleBn}`, accent: partColor(MOD[id].part), search: true });
const C3 = () => partColor(3);

// ---- chapter 7 ----------------------------------------------------------------------------------

function listen() {
  if (!isUnlocked()) return lockedModule('LISTEN');
  const t = tabIndex('li');
  let body;
  if (t === 0) {
    const s = filterValue('lisec');
    body = chipFilter('lisec', [1, 2, 3, 4], (n) => `Section ${bn(n)}`) + [...groupBy(C.listeningWords.filter((w) => !s || String(w.section) === s), (w) => w.section)]
      .map(([sec, list]) => card(`<b style="color:${C3()}">Section ${bn(sec)} · ${esc(list[0].sectionBn)}</b><p class="small">${esc(list[0].sectionDescBn)}</p>`, { accent: C3() }) +
        list.map((w) => card(`<div class="row">${posMark(w.pos)}<div class="grow"><b style="color:${pos(w.pos).css}">${esc(w.word)}</b> ${ipa(w.ipa)}
          <p>${esc(w.meaningBn)}</p></div>${speakBtn(w.word)}</div>${learnChip(`listen:${w.id}`)}`)).join('')).join('');
  } else if (t === 1) body = listenAndSpell();
  else if (t === 2) {
    body = C.spellingTraps.map((x) => card(`<div class="row"><div class="grow"><h3 class="h-sm">${esc(x.word)}</h3><p>${esc(x.meaningBn)}</p></div>${speakBtn(x.word)}</div>
      ${tag(`⚠️ ${x.trapBn}`, AMBER)}${learnChip(`spell:${x.id}`)}`)).join('');
  } else if (t === 3) {
    body = muted('মানচিত্রের প্রশ্নে দিক ও অবস্থান বোঝার ৩০টি শব্দ। ট্যাপ করলে উচ্চারণ শুনবেন।') +
      `<div class="grid-auto">${C.mapWords.map((m) => card(`<b>🧭 ${esc(m.term)}</b><p class="small">${esc(m.meaningBn)}</p>`, { act: 'speak', arg: m.term })).join('')}</div>`;
  } else if (t === 4) {
    body = C.numberTips.map((x) => card(`<b style="color:${C3()}">${esc(x.titleBn)}</b>${x.bodyBn.split('\n').map((l) =>
      `<p ${l.includes('→') ? 'class="gold-l"' : ''}>${esc(l)}</p>`).join('')}`, { accent: C3() })).join('');
  } else {
    body = muted('লেকচারে এই শব্দগুলো শুনলে বুঝবেন বক্তা কোন দিকে যাচ্ছেন।') + C.signposts.map((s) => card(`<div class="row"><div class="grow">
      <b>${esc(s.signpost)}</b><p>${esc(s.meaningBn)}</p></div>${tag(s.functionBn, C3())}${speakBtn(s.signpost)}</div>`)).join('');
  }
  return screen({ ...head('LISTEN'), body: tabs('li', ['Section শব্দ', 'Listen & Spell 🎧', 'বানানের ফাঁদ', 'মানচিত্র', 'সংখ্যা ও তারিখ', 'সংকেত-শব্দ']) + `<div class="stack">${body}</div>` });
}

const newSpellRound = () => ({
  queue: shuffle([...C.spellingTraps.map((t) => [t.word, t.trapBn]), ...C.listeningWords.filter((w) => !w.word.includes(' ')).map((w) => [w.word, w.meaningBn])]).slice(0, 10),
  i: 0, typed: '', checked: false, score: 0, spoken: -1,
});

/** The browser says a word, the learner types it; wrong letters are marked red. */
function listenAndSpell() {
  const st = ls('spell', newSpellRound);
  if (st.i >= st.queue.length) {
    return emptyState('🎧', `স্কোর: ${bn(st.score)} / ${bn(st.queue.length)}`, 'IELTS-এ বানান ভুল হলে উত্তর সঠিক ধরা হয় না, তাই নিয়মিত অনুশীলন করুন।') +
      btn('আবার খেলুন', 'spell-restart', { cls: 'wide' });
  }
  const [word, hint] = st.queue[st.i];
  if (st.spoken !== st.i) { st.spoken = st.i; setTimeout(() => speak(word), 250); }
  let result = '';
  if (st.checked) {
    const typed = st.typed.trim();
    const ok = typed.toLowerCase() === word.toLowerCase();
    const marked = [...typed].map((c, i) => {
      const good = i < word.length && word[i].toLowerCase() === c.toLowerCase();
      return `<b style="color:${good ? CORRECT : WRONG};${good ? '' : 'text-decoration:underline'}">${esc(c)}</b>`;
    }).join('');
    result = `<p class="verdict ${ok ? 'ok' : 'bad'}">${ok ? '✓ সঠিক বানান!' : `✗ সঠিক বানান: ${esc(word)}`}</p>
      ${ok ? '' : `<p class="title">আপনার লেখা: ${marked}</p>`}<p class="muted">সূত্র: ${esc(hint)}</p>${btn('পরের শব্দ', 'spell-next', { cls: 'wide' })}`;
  }
  return `${progressBar(st.i / st.queue.length)}<h2 class="title">শব্দটি শুনুন এবং সঠিক বানানে লিখুন</h2>
    <div class="row">${btn('🔊 আবার শুনুন', 'speak', { arg: word })}${btn('🐢 ধীরে', 'speak-slow', { arg: word, cls: 'outline' })}</div>
    <form class="stack tight" data-form="spell"><label class="field"><span>বানান লিখুন</span>
      <input id="spell-in" autocomplete="off" autocapitalize="none" autocorrect="off" spellcheck="false" value="${esc(st.typed)}" ${st.checked ? 'readonly' : 'data-autofocus'}></label>
    ${st.checked ? '' : '<button class="btn wide" type="submit">যাচাই করুন</button>'}</form>${result}`;
}
on('spell-next', () => { const st = ls('spell', newSpellRound); Object.assign(st, { i: st.i + 1, typed: '', checked: false }); render(); });
on('spell-restart', () => { Object.assign(ls('spell', newSpellRound), newSpellRound()); render(); });
document.addEventListener('submit', (e) => {
  if (e.target.dataset.form !== 'spell') return;
  e.preventDefault();
  const st = ls('spell', newSpellRound);
  const v = document.getElementById('spell-in').value;
  if (!v.trim()) return;
  st.typed = v;
  st.checked = true;
  if (v.trim().toLowerCase() === st.queue[st.i][0].toLowerCase()) st.score++;
  render();
});

// ---- chapter 8 ----------------------------------------------------------------------------------

const learnedIn = (p) => p.vocab.filter((v) => isLearned(`readv:${p.id}:${v.word}`)).length;

function readSubjects() {
  if (!isUnlocked()) return lockedModule('READ');
  const by = groupBy(C.passages, (p) => p.subjectNo);
  const body = muted('IELTS Reading-এর ১০টি জনপ্রিয় বিষয়ে ১৫০টি ছোট বাংলা প্যাসেজ, প্রতিটিতে ১০টি একাডেমিক শব্দ প্রসঙ্গের ভেতরে। আগে প্রসঙ্গ থেকে অর্থ আন্দাজ করুন, তারপর মিলিয়ে নিন।') +
    [...by.keys()].sort((a, b) => a - b).map((s) => {
      const list = by.get(s);
      const learned = list.reduce((n, p) => n + learnedIn(p), 0);
      const total = list.reduce((n, p) => n + p.vocab.length, 0);
      return card(`<div class="row">${ring(learned / total, C3(), 48, 5, `<b style="color:${C3()}">${bn(s)}</b>`)}<div class="grow">
        <b style="color:${C3()}">${esc(list[0].subject)}</b><p>${esc(READ_SUBJECT_BN[s] || '')}</p>
        <p class="muted small">${bn(list.length)}টি প্যাসেজ · ${bn(total)}টি শব্দ · শেখা ${bn(learned)}টি</p></div></div>`, { href: `#/read/${s}`, accent: C3() });
    }).join('');
  return screen({ ...head('READ'), body: `<div class="stack">${body}</div>` });
}

function readTopics(subject) {
  if (!isUnlocked()) return lockedModule('READ');
  const list = C.passages.filter((p) => p.subjectNo === Number(subject)).sort((a, b) => a.topicNo - b.topicNo);
  const body = list.map((p) => card(`<div class="row"><span class="muted">${bn(p.topicNo)}.</span><div class="grow"><b>${esc(p.title)}</b>
    <p class="muted small">${esc(p.vocab.slice(0, 4).map((v) => v.word).join(' · '))} …</p></div>
    <b style="color:${C3()}">${bn(learnedIn(p))}/১০</b></div>`, { href: `#/passage/${p.id}` })).join('');
  return screen({ title: list[0]?.subject || '', subtitle: READ_SUBJECT_BN[subject], accent: C3(), body: `<div class="stack">${body}</div>` });
}

/** Maps an English token in the passage ("Escalate", "Excavation") to its Vocab Box entry. */
function matchVocab(token, vocab) {
  const t = token.toLowerCase();
  const exact = vocab.find((v) => v.word.toLowerCase() === t);
  if (exact) return exact;
  return vocab.find((v) => {
    const w = v.word.toLowerCase();
    return t.startsWith(w.slice(0, Math.max(4, w.length - 2))) || w.startsWith(t.slice(0, Math.max(4, t.length - 2)));
  });
}

function passage(id) {
  if (!isUnlocked()) return lockedModule('READ');
  const p = C.passages.find((x) => x.id === id);
  if (!p) return readSubjects();
  const st = ls(`passage:${id}`, () => ({ guess: true, quiz: false }));
  if (st.quiz) {
    return screen({ title: p.title, subtitle: `${p.subject} · টপিক ${bn(p.topicNo)}`, accent: C3(),
      body: `${btn('← প্যাসেজে ফিরুন', 'passage-quiz', { arg: `${id}|0`, cls: 'text' })}${quiz(`ctx:${id}`, () => shuffle(p.vocab).map((v) =>
        makeQuestion(`‘${v.word}’ — প্যাসেজের প্রসঙ্গে অর্থ কী?`, v.meaningBn, p.vocab, (x) => x.meaningBn, `${v.word} ${v.ipa} = ${v.meaningBn}`, 'Context Quiz')))}` });
  }
  // English words in the Bengali passage become tappable, coloured by part of speech.
  let html = '';
  let last = 0;
  for (const m of p.bodyBn.matchAll(/[A-Za-z][A-Za-z-]+/g)) {
    html += esc(p.bodyBn.slice(last, m.index));
    const v = matchVocab(m[0], p.vocab);
    html += v ? `<button class="vword" style="color:${pos(v.pos).css}" data-act="vocab" data-arg="${esc(`${id}|${v.word}`)}">${esc(m[0])}</button>` : esc(m[0]);
    last = m.index + m[0].length;
  }
  html += esc(p.bodyBn.slice(last));
  const body = `<div class="chips"><button class="chip ${st.guess ? 'on' : ''}" data-act="passage-mode" data-arg="${id}|1">আন্দাজ মোড 🤔</button>
      <button class="chip ${st.guess ? '' : 'on'}" data-act="passage-mode" data-arg="${id}|0">অর্থসহ</button></div>
    ${muted(st.guess ? 'রঙিন শব্দগুলোর অর্থ প্রসঙ্গ থেকে আন্দাজ করুন; ট্যাপ করলে অর্থ দেখাবে।' : 'প্রতিটি শব্দের অর্থ নিচের Vocab Box-এ।')}
    ${card(`<p class="passage">${html.replace(/\n/g, '<br>')}</p>`)}${posLegend()}
    <h2 class="section" style="color:${C3()}">Vocab Box</h2>
    <div class="card list">${p.vocab.map((v) => {
      const key = `readv:${p.id}:${v.word}`;
      const hide = st.guess && !isLearned(key);
      return `<div class="row li">${posMark(v.pos)}<div class="grow"><b>${esc(v.word)}</b> ${ipa(v.ipa)}<p class="${hide ? 'muted' : ''}">${hide ? '• • •' : esc(v.meaningBn)}</p></div>${speakBtn(v.word)}</div>`;
    }).join('')}</div>
    ${btn('Context Quiz শুরু করুন (১০টি প্রশ্ন)', 'passage-quiz', { arg: `${id}|1`, cls: 'wide' })}
    ${btn('সব ১০টি শব্দ রিভিউতে যোগ করুন', 'passage-learn', { arg: id, cls: 'wide outline' })}`;
  return screen({ title: p.title, subtitle: `${p.subject} · টপিক ${bn(p.topicNo)}`, accent: C3(), body: `<div class="stack">${body}</div>` });
}
on('passage-mode', (arg) => { const [id, g] = arg.split('|'); ls(`passage:${id}`, () => ({})).guess = g === '1'; render(); });
on('passage-quiz', (arg) => { const [id, q] = arg.split('|'); ls(`passage:${id}`, () => ({})).quiz = q === '1'; render(); window.scrollTo(0, 0); });
on('passage-learn', (id) => { const p = C.passages.find((x) => x.id === id); learnMany(p.vocab.map((v) => `readv:${p.id}:${v.word}`)); });
on('vocab', (arg) => {
  const [id, word] = arg.split('|');
  const p = C.passages.find((x) => x.id === id);
  const v = p.vocab.find((x) => x.word === word);
  openModal(`<h2>${esc(v.word)}</h2>${posChip(v.pos)} ${ipa(v.ipa)}<p class="h-sm">${esc(v.meaningBn)}</p>${learnChip(`readv:${p.id}:${v.word}`)}
    <div class="dialog-actions">${btn('🔊 শুনুন', 'speak', { arg: v.word, cls: 'text' })}${btn('ঠিক আছে', 'close-modal', { cls: 'text' })}</div>`);
});

// ---- chapter 9 ----------------------------------------------------------------------------------

/** Topic names and sizes: from the whole book, or from free.json's paraTopics in the free version. */
function topicsMeta() {
  if (C.paraTopics) return C.paraTopics;
  return [...groupBy(C.paraphrases, (p) => p.topicNo)].sort((x, y) => x[0] - y[0])
    .map(([topicNo, l]) => ({ topicNo, topicEn: l[0].topicEn, topicBn: l[0].topicBn, count: l.length }));
}

function paraTopics() {
  const metas = topicsMeta();
  const body = muted('IELTS Reading-এ প্রশ্নের শব্দ আর প্যাসেজের শব্দ প্রায় কখনো হুবহু এক থাকে না। প্রতিটি collocation-এর সাথে দুটি paraphrase শিখে একই ধারণার ভিন্ন রূপ চিনুন।') +
    metas.map((m, idx) => {
      const list = C.paraphrases.filter((p) => p.topicNo === m.topicNo);
      const free = list.filter((p) => canOpen(`para:${p.id}`)).length;
      if (!free) {
        const prev = metas[idx - 1];
        const first = prev && C.paraphrases.some((p) => p.topicNo === prev.topicNo && canOpen(`para:${p.id}`));
        return (first ? unlockBlock('সব ১২টি বিষয়ের ১,১৫২টি collocation ও Paraphrase Match কুইজ') : '') +
          lockedRow(`${bn(m.topicNo)}. ${m.topicEn}`, `${m.topicBn} · ${bn(m.count)}টি collocation`);
      }
      const learned = list.filter((p) => isLearned(`para:${p.id}`)).length;
      return card(`<div class="row">${ring(learned / m.count, C3(), 48, 5, `<b style="color:${C3()}">${bn(m.topicNo)}</b>`)}<div class="grow">
        <b style="color:${C3()}">${esc(m.topicEn)}</b><p>${esc(m.topicBn)}</p>
        <p class="muted small">${isUnlocked() ? `${bn(m.count)}টি collocation · শেখা ${bn(learned)}টি` : `ফ্রি: ${bn(free)}টি · মোট ${bn(m.count)}টি`}</p></div></div>`,
      { href: `#/para/${m.topicNo}`, accent: C3() });
    }).join('');
  return screen({ ...head('PARAPHRASE'), body: `<div class="stack">${body}</div>` });
}

function paraTopic(topic) {
  const all = C.paraphrases.filter((p) => p.topicNo === Number(topic));
  if (!all.length) return paraTopics();
  const list = all.filter((p) => canOpen(`para:${p.id}`));
  if (!list.length) return paraTopics();
  const t = isUnlocked() ? tabIndex(`pt:${topic}`) : 0;
  let body;
  if (t === 1) {
    body = quiz(`pm:${topic}`, () => shuffle(all).slice(0, 10).map((c) => makeQuestion(`“${pick(c.paraphrases)}”\n— কোন collocation-এর paraphrase?`,
      c.collocation, all, (x) => x.collocation, `${c.collocation} = ${c.meaningBn}`, 'IELTS Reading-এর মতো মিলিয়ে নিন')));
  } else {
    const fid = `ps:${topic}`;
    const s = filterValue(fid);
    const q = query(`pq:${topic}`).toLowerCase();
    body = (isUnlocked() ? chipFilter(fid, uniq(all.map((x) => x.structure)), (x) => x) + searchField(`pq:${topic}`, 'খুঁজুন') : '') +
      list.filter((c) => (!s || c.structure === s) && (!q || c.collocation.toLowerCase().includes(q) || c.meaningBn.includes(q))).map((c) => card(`
        <div class="row"><span class="muted">${bn(c.number)}.</span><h3 class="h-sm grow" style="color:${C3()}">${esc(c.collocation)}</h3>${speakBtn(c.collocation)}</div>
        <div class="row wrap">${tag(c.structure, C3())}<b>${esc(c.meaningBn)}</b></div>
        ${c.paraphrases.map((x) => `<p style="color:var(--tertiary)">≈ ${esc(x)}</p>`).join('')}${learnChip(`para:${c.id}`)}`)).join('') +
      (isUnlocked() ? '' : moreLocked(`এই বিষয়ের আরও ${bn((topicsMeta().find((m) => m.topicNo === Number(topic))?.count || list.length) - list.length)}টি collocation ও Paraphrase Match কুইজ`));
  }
  return screen({ title: all[0].topicEn, subtitle: all[0].topicBn, accent: C3(),
    body: (isUnlocked() ? tabs(`pt:${topic}`, [`${bn(all.length)}টি collocation`, 'Paraphrase Match 🎯']) : '') + `<div class="stack">${body}</div>` });
}

// ---- chapter 10 ---------------------------------------------------------------------------------

const TRENDS = [
  ['rose sharply', [0.1, 0.15, 0.2, 0.6, 0.9]], ['increased gradually', [0.2, 0.3, 0.4, 0.5, 0.6]],
  ['fell dramatically', [0.9, 0.85, 0.8, 0.3, 0.1]], ['declined slightly', [0.7, 0.68, 0.65, 0.62, 0.6]],
  ['remained stable', [0.5, 0.51, 0.5, 0.49, 0.5]], ['fluctuated', [0.4, 0.7, 0.35, 0.75, 0.45]],
  ['peaked and then fell', [0.2, 0.5, 0.9, 0.5, 0.3]], ['bottomed out and recovered', [0.8, 0.4, 0.1, 0.45, 0.75]],
  ['levelled off after rising', [0.1, 0.4, 0.7, 0.72, 0.71]],
];

function trendChart(points) {
  const W = 300;
  const H = 120;
  const pts = points.map((v, i) => `${(W * i) / (points.length - 1)},${H * (1 - v)}`).join(' ');
  return `<svg class="trend" viewBox="-8 -8 ${W + 16} ${H + 16}" role="img" aria-label="লেখচিত্র">
    ${[0, 1, 2, 3, 4].map((i) => `<line x1="0" x2="${W}" y1="${(H * i) / 4}" y2="${(H * i) / 4}" class="grid"/>`).join('')}
    <line x1="0" x2="0" y1="0" y2="${H}" class="axis"/>
    <polyline points="${pts}" fill="none" stroke="${C3()}" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>
    ${points.map((v, i) => `<circle cx="${(W * i) / (points.length - 1)}" cy="${H * (1 - v)}" r="4" fill="${C3()}"/>`).join('')}</svg>`;
}

function writeRows(group) {
  const sections = C.writing.sections.filter((s) => s.group === group);
  let html = '';
  if (group === 'task1') html += muted('দুটি গঠন পাল্টে পাল্টে লিখুন: Sales rose sharply in 2020. (verb + adverb) অথবা There was a sharp rise in sales in 2020. (adjective + noun)');
  sections.forEach((s) => {
    const rows = s.rows.map((r, i) => [r, i]).filter(([, i]) => group !== 'academic' || canOpen(`acad:${s.id}:${i}`));
    html += section(`${s.titleBn} · ${s.titleEn}`, C3());
    html += rows.map(([r, i]) => {
      if (group === 'mistakes') return card(`<p class="title" style="color:${WRONG}">✗ ${esc(r[0])}</p><p class="title" style="color:${CORRECT}">✓ ${esc(r[1] || '')}</p><p>${esc(r[2] || '')}</p>`);
      if (group === 'academic') {
        return card(`<div class="row"><div class="grow"><p class="muted">${esc(r[0])}</p><p class="title" style="color:${C3()}">→ ${esc(r[1] || '')}</p>
          <p>${esc(r[2] || '')}</p></div>${speakBtn(r[1] || '')}</div>${learnChip(`acad:${s.id}:${i}`)}`);
      }
      return card(`<div class="row"><h3 class="title grow">${esc(r[0])}</h3>${group !== 'task1' || s.columns.length !== 4 ? speakBtn(r[0].replace('…', '')) : ''}</div>
        ${r.slice(1).map((cell, j) => (cell ? `<p class="label">${esc(s.columns[j + 1] || '')}</p><p>${esc(cell)}</p>` : '')).join('')}`);
    }).join('');
    if (group === 'academic' && !isUnlocked()) html += moreLocked(`আরও ${bn((s.count ?? s.rows.length) - rows.length)}টি একাডেমিক বিকল্প`);
  });
  if (group === 'task2') {
    html += section('বিষয়ভিত্তিক শব্দজুটি · Topic Vocabulary', C3()) + C.writing.topicVocab.map((c) => card(`<b style="color:${C3()}">${esc(c.categoryBn)} · ${esc(c.categoryEn)}</b>
      ${c.items.map((t, i) => `<div class="row li"><div class="grow"><b>${esc(t.en)}</b><p>${esc(t.bn)}</p></div>${speakBtn(t.en)}${learnIcon(`topic:${c.categoryEn}:${i}`)}</div>`).join('')}`)).join('');
  }
  return html;
}

const WRITE_TABS = ['Task 1', 'গ্রাফ কুইজ 📈', 'Task 2', 'Linking Words', 'সাধারণ → একাডেমিক', 'Upgrade It 🎯', 'প্রচলিত ভুল'];
function write() {
  // The free version opens on the one tab with free items.
  const t = tabIndex('wr', isUnlocked() ? 0 : 4);
  let body;
  if (!isUnlocked() && t !== 4) body = lockPanel('এই অংশটি কেনার পর খুলবে');
  else if (t === 1) {
    const order = ls('graph:order', () => ({ list: [] }));
    const q = quiz('graph', () => {
      order.list = shuffle(TRENDS);
      return order.list.map(([ans]) => makeQuestion('লেখচিত্রটি বর্ণনা করুন: Sales ___ between 2010 and 2020.', ans, TRENDS, (x) => x[0], '', 'Task 1 · Graph Describer'));
    });
    const cur = order.list[quizState('graph').i];
    body = (cur ? trendChart(cur[1]) : '') + q;
  } else if (t === 5) {
    body = quiz('upgrade', () => {
      const rows = C.writing.sections.filter((s) => s.group === 'academic').flatMap((s) => s.rows);
      return shuffle(rows).slice(0, 10).map((r) => makeQuestion(`‘${r[0]}’-এর একাডেমিক বিকল্প কোনটি?`, r[1], rows, (x) => x[1], `${r[0]} → ${r[1]} (${r[2] || ''})`, 'Upgrade It · Band বাড়ান'));
    });
  } else body = writeRows(['task1', '', 'task2', 'linking', 'academic', '', 'mistakes'][t]);
  return screen({ ...head('WRITE'), body: tabs('wr', WRITE_TABS.map((x, i) => (!isUnlocked() && i !== 4 ? `🔒 ${x}` : x))) + `<div class="stack">${body}</div>` });
}

registerRoutes({ listen, readSubjects, read: readTopics, passage, paraTopics, para: paraTopic, write });
export { AMBER, escBr, lockedModule };
