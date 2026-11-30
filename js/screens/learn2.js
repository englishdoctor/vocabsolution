// Part 2: Confused Words (ch. 4), Word Equivalents (ch. 5), Everyday Collocations (ch. 6).
import { registerRoutes } from '../app.js';
import { C } from '../content.js';
import { isLearned } from '../store.js';
import { isUnlocked } from '../access.js';
import { bn, esc, partColor, shuffle, pick, uniq, MOD, CORRECT, WRONG, AMBER } from '../util.js';
import {
  screen, card, tabs, tabIndex, posChip, ipa, speakBtn, learnChip, bookmarkBtn, tag, muted, chipFilter, filterValue,
  searchField, query, quiz, makeQuestion, btn,
} from '../ui.js';
import { lockedModule } from '../lock.js';
import { shareButton } from '../share.js';

const SIDE_A = '#1E88E5';
const SIDE_B = '#D81B60';
const head = (id) => ({ title: MOD[id].titleEn, subtitle: `অধ্যায় ${bn(MOD[id].number)} · ${MOD[id].titleBn}`, accent: partColor(MOD[id].part), search: true });

/** Blank the word out of each pair's example sentences and ask which of the two fits. */
export function fillTheBlankQuestions(pairs, count = 10) {
  const out = [];
  for (const pair of shuffle(pairs)) {
    const sides = [pair.a, pair.b].filter((s) => s.exampleEn.toLowerCase().includes(s.word.toLowerCase()));
    if (!sides.length) continue;
    const side = pick(sides);
    const re = new RegExp(`\\b${side.word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\w*`, 'gi');
    const blanked = side.exampleEn.replace(re, '_____');
    if (!blanked.includes('_____')) continue;
    const options = [pair.a.word, pair.b.word];
    out.push({ prompt: blanked, options, correct: options.indexOf(side.word), explanation: `${pair.differenceBn}\n${side.exampleBn}`, hint: `${pair.a.word} না ${pair.b.word}?` });
    if (out.length >= count) break;
  }
  return out;
}

function confused() {
  if (!isUnlocked()) return lockedModule('CONFUSED');
  const t = tabIndex('cf');
  let body;
  if (t === 1) body = quiz('cf', () => fillTheBlankQuestions(C.pairs));
  else {
    const homo = filterValue('homo') === 'yes';
    body = chipFilter('homo', ['yes'], () => 'শুধু একই উচ্চারণ (homophone)', 'সব জোড়া') +
      C.pairs.filter((p) => !homo || p.isHomophone).map((p) => card(`<div class="row"><span class="muted">${bn(p.order)}.</span>
        <b style="color:${SIDE_A}">${esc(p.a.word)}</b><span class="muted">vs</span><b class="grow" style="color:${SIDE_B}">${esc(p.b.word)}</b>
        ${isLearned(`pair:${p.id}`) ? '✓' : ''}</div>${p.isHomophone ? tag('একই উচ্চারণ', AMBER) : ''}`, { href: `#/pair/${p.id}` })).join('');
  }
  return screen({ ...head('CONFUSED'), title: MOD.CONFUSED.titleBn, subtitle: `অধ্যায় ৪ · ${MOD.CONFUSED.titleEn}`,
    body: tabs('cf', ['১০০ জোড়া শব্দ', 'কোনটি বসবে? 🎯']) + `<div class="stack">${body}</div>` });
}

const sideCard = (s, color) => card(`<div class="row"><h3 class="h-sm grow" style="color:${color}">${esc(s.word)}</h3>${speakBtn(s.word)}</div>
  ${posChip(s.pos, false)}${ipa(s.ipa)}<p class="muted small">${esc(s.bnPronunciation)}</p><p class="title">${esc(s.meaningBn)}</p>`, { accent: color });

function pairDetail(id) {
  if (!isUnlocked()) return lockedModule('CONFUSED');
  const p = C.pairs.find((x) => x.id === id) || C.pairs[0];
  const key = `pair:${p.id}`;
  const next = C.pairs[p.order % C.pairs.length];
  const body = `${p.isHomophone ? tag('একই উচ্চারণ · Homophone', AMBER) : ''}
    <div class="grid2">${sideCard(p.a, SIDE_A)}${sideCard(p.b, SIDE_B)}</div>
    ${card(`<p class="label" style="color:${partColor(2)}">পার্থক্য</p><p>${esc(p.differenceBn)}</p>
      ${p.mnemonic ? `<p class="gold-l"><b>💡 মনে রাখুন: ${esc(p.mnemonic)}</b></p>` : ''}`, { accent: partColor(2) })}
    ${[[p.a, SIDE_A], [p.b, SIDE_B]].map(([s, c]) => card(`<div class="row"><p class="label grow" style="color:${c}">${esc(s.word)} ›</p>${speakBtn(s.exampleEn)}</div>
      <p><b>${esc(s.exampleEn)}</b></p><p>${esc(s.exampleBn)}</p>`)).join('')}
    ${learnChip(key)}<a class="btn wide" href="#/pair/${next.id}" data-replace>পরের জোড়া →</a>`;
  return screen({ title: `${p.a.word} vs ${p.b.word}`, subtitle: `পার্থক্য কী? · ${bn(p.order)}`, accent: partColor(2),
    actions: shareButton('pair', p.id) + bookmarkBtn(key), body: `<div class="stack">${body}</div>` });
}

function equivalents() {
  if (!isUnlocked()) return lockedModule('EQUIVALENTS');
  const t = tabIndex('eq');
  let body;
  if (t === 0) {
    const q = query('syn');
    body = searchField('syn', 'শব্দ খুঁজুন') + C.synAnts.filter((s) => !q || s.word.toLowerCase().includes(q.toLowerCase()) || s.meaningBn.includes(q))
      .map((s) => card(`<div class="row"><h3 class="h-sm">${esc(s.word)}</h3>${posChip(s.pos, false)}<span class="grow"></span>${speakBtn(s.word)}</div>
        <p class="title">${esc(s.meaningBn)}</p><p style="color:${CORRECT}">≈ সমার্থক: ${esc(s.synonyms.join(', '))}</p>
        <p style="color:${WRONG}">↔ বিপরীত: ${esc(s.antonyms.join(', '))}</p>${learnChip(`synant:${s.id}`)}`)).join('');
  } else if (t === 1) {
    const cat = filterValue('ow');
    body = chipFilter('ow', uniq(C.oneWords.map((o) => o.categoryBn)), (c) => c) +
      C.oneWords.filter((o) => !cat || o.categoryBn === cat).map((o) => card(`<p>${esc(o.descriptionEn)}</p>
        <div class="row"><h3 class="h-sm grow" style="color:${partColor(2)}">${esc(o.answer)}</h3>${speakBtn(o.answer)}</div>
        <p class="title">${esc(o.meaningBn)}</p>${learnChip(`oneword:${o.id}`)}`)).join('');
  } else {
    body = quiz('eq', () => {
      const syn = C.synAnts;
      const one = C.oneWords;
      const list = [];
      shuffle(syn).slice(0, 4).forEach((s) => list.push(makeQuestion(`'${s.word}'-এর সমার্থক শব্দ কোনটি?`, s.synonyms[0],
        syn.flatMap((x) => [...x.antonyms, ...x.synonyms]).filter((x) => !s.synonyms.includes(x)), (x) => x, `${s.word} = ${s.meaningBn}`, 'Synonym · সমার্থক')));
      shuffle(syn).slice(0, 3).forEach((s) => list.push(makeQuestion(`'${s.word}'-এর বিপরীত শব্দ কোনটি?`, s.antonyms[0],
        syn.flatMap((x) => x.synonyms).filter((x) => !s.antonyms.includes(x)), (x) => x, `${s.word} = ${s.meaningBn}`, 'Antonym · বিপরীত')));
      shuffle(one).slice(0, 3).forEach((o) => list.push(makeQuestion(o.descriptionEn, o.answer, one.filter((x) => x.categoryBn === o.categoryBn),
        (x) => x.answer, `${o.answer} = ${o.meaningBn}`, 'One-word Substitution · এক কথায় প্রকাশ')));
      return shuffle(list);
    });
  }
  return screen({ ...head('EQUIVALENTS'), body: tabs('eq', ['সমার্থক-বিপরীত', 'এক কথায়', 'কুইজ 🎯']) + `<div class="stack">${body}</div>` });
}

function collocations() {
  if (!isUnlocked()) return lockedModule('COLLOCATIONS');
  const t = tabIndex('co');
  const color = partColor(2);
  let body;
  if (t <= 1) {
    const sectionId = t === 0 ? 'power_verbs' : 'daily_life';
    const all = C.collocations.filter((c) => c.section === sectionId);
    const fid = `co:${sectionId}`;
    const g = filterValue(fid);
    body = chipFilter(fid, uniq(all.map((c) => c.groupEn)), (x) => { const c = all.find((y) => y.groupEn === x); return c.groupBn || c.groupEn; }) +
      all.filter((c) => !g || c.groupEn === g).map((c) => card(`<div class="row"><span class="muted">${bn(c.number)}.</span>
        <h3 class="h-sm grow" style="color:${color}">${esc(c.phrase)}</h3>${speakBtn(c.phrase)}</div><p class="title">${esc(c.meaningBn)}</p>
        <div class="row"><div class="grow"><p><b>${esc(c.exampleEn)}</b></p><p class="muted">${esc(c.exampleBn)}</p></div>${speakBtn(c.exampleEn)}</div>
        ${learnChip(`coll:${c.id}`)}`)).join('');
  } else if (t === 2) {
    body = muted('বাংলা থেকে সরাসরি অনুবাদ করলে যে ভুলগুলো সবচেয়ে বেশি হয়:') + C.collocationMistakes.map((m) => card(`
      <p class="title" style="color:${WRONG}">✗ ${esc(m.wrong)}</p>
      <div class="row"><h3 class="h-sm grow" style="color:${CORRECT}">✓ ${esc(m.right)}</h3>${speakBtn(m.right)}</div>
      <p>${esc(m.meaningBn)}</p>${learnChip(`mistake:${m.id}`)}`)).join('');
  } else if (t === 3) {
    body = quiz('verbwheel', () => {
      const power = C.collocations.filter((c) => c.section === 'power_verbs');
      const verbs = uniq(power.map((c) => c.groupEn.toLowerCase()));
      return shuffle(power).slice(0, 10).map((c) => {
        const verb = c.groupEn.toLowerCase();
        const words = c.phrase.split(' ');
        if (words[0].toLowerCase() !== verb) return null;
        return makeQuestion(`_____ ${words.slice(1).join(' ')}`, verb, verbs, (x) => x, `${c.phrase} = ${c.meaningBn}\n${c.exampleEn}`, 'কোন ক্রিয়া বসবে?');
      }).filter(Boolean);
    });
  } else {
    body = quiz('fixit', () => shuffle(C.collocationMistakes).slice(0, 10).map((m) => {
      const options = shuffle([m.wrong, m.right]);
      return { prompt: `“${m.meaningBn}” — ইংরেজিতে কোনটি সঠিক?`, options, correct: options.indexOf(m.right), explanation: `✗ ${m.wrong} → ✓ ${m.right}`, hint: 'Fix-it ✓' };
    }));
  }
  return screen({ ...head('COLLOCATIONS'), body: tabs('co', ['Power Verbs', 'দৈনন্দিন জীবন', 'প্রচলিত ভুল', 'Verb Wheel 🎯', 'Fix-it ✓']) + `<div class="stack">${body}</div>` });
}

registerRoutes({ confused, pair: pairDetail, equivalents, collocations });
export { btn };
