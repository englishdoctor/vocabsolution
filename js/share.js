// Shareable word card drawn on a canvas (same layout as the Android ShareCardRenderer),
// shared through the system share sheet where supported, otherwise downloaded as PNG.
import { on, toast } from './app.js';
import { C, getItem } from './content.js';
import { pos, MOD } from './util.js';
import { icon } from './icons.js';

export const shareButton = (kind, id) =>
  `<button class="icon-btn" data-act="share" data-arg="${kind}|${id}" aria-label="ছবি হিসেবে শেয়ার করুন">${icon('share')}</button>`;

function cardData(kind, id) {
  if (kind === 'hook') {
    const h = C.hooks.find((x) => x.id === id);
    return { tag: 'Memory Hook', word: h.word, pos: h.pos, ipa: `${h.ipa} · ${h.bnPronunciation}`, meaning: h.meaningBn,
      sections: [['ধ্বনি-সূত্র', `${h.soundSplit}  →  ${h.soundHookBn}`], ['গল্প', h.storyBn], ['মূল সূত্র 🔑', h.keyCueBn], ['উদাহরণ', `${h.exampleEn}\n${h.exampleBn}`]] };
  }
  if (kind === 'pair') {
    const p = C.pairs.find((x) => x.id === id);
    return { tag: 'পার্থক্য কী?', word: `${p.a.word} vs ${p.b.word}`, meaning: `${p.a.word}: ${p.a.meaningBn}\n${p.b.word}: ${p.b.meaningBn}`,
      sections: [['পার্থক্য', p.differenceBn], ...(p.mnemonic ? [['মনে রাখুন 💡', p.mnemonic]] : []), ['উদাহরণ', `${p.a.exampleEn}\n${p.b.exampleEn}`]] };
  }
  const i = getItem(id);
  return { tag: `${MOD[i.module].number}. ${MOD[i.module].titleEn}`, word: i.title, pos: i.pos, ipa: i.subtitle, meaning: i.answer,
    sections: i.detail ? [['বিস্তারিত', i.detail]] : [] };
}

function wrap(ctx, text, width, maxLines) {
  const lines = [];
  for (const para of String(text).split('\n')) {
    let line = '';
    for (const word of para.split(' ')) {
      const test = line ? `${line} ${word}` : word;
      if (ctx.measureText(test).width > width && line) { lines.push(line); line = word; } else line = test;
    }
    lines.push(line);
  }
  if (lines.length > maxLines) { lines.length = maxLines; lines[maxLines - 1] += ' …'; }
  return lines;
}

async function render(d) {
  await document.fonts.load('700 40px "Hind Siliguri"');
  const W = 1080;
  const PAD = 72;
  const inner = W - 2 * PAD - 80;
  const font = (w, s) => `${w} ${s}px "Hind Siliguri", sans-serif`;
  const probe = document.createElement('canvas').getContext('2d');
  const block = (text, f, size, max) => { probe.font = font(f, size); return { f, size, lines: wrap(probe, text, inner, max), lh: size * 1.3 }; };
  const word = block(d.word, 700, d.word.length > 18 ? 72 : 92, 3);
  const ipaB = d.ipa ? block(d.ipa, 400, 36, 2) : null;
  const mean = block(d.meaning, 700, 52, 4);
  const secs = d.sections.map(([l, t]) => [block(l, 700, 32, 1), block(t, 400, 38, 7)]);
  const h = (b) => b.lines.length * b.lh;
  let body = 48 + h(word) + 20 + (d.pos ? 64 : 0) + (ipaB ? h(ipaB) + 16 : 0) + h(mean) + 36;
  secs.forEach(([l, t]) => { body += h(l) + 6 + h(t) + 28; });
  body += 24;
  const header = 190;
  const footer = 150;
  const H = Math.min(2400, header + 40 + body + 40 + footer);
  const cv = document.createElement('canvas');
  cv.width = W;
  cv.height = H;
  const c = cv.getContext('2d');
  c.fillStyle = '#F8F9FC'; c.fillRect(0, 0, W, H);
  c.fillStyle = '#0D2C54'; c.fillRect(0, 0, W, header);
  c.fillStyle = '#fff'; c.font = font(700, 60); c.fillText('Vocabsolution', PAD, 100);
  c.fillStyle = '#F2A900'; c.font = font(700, 34); c.fillText('by English Doctor', PAD, 152);
  c.font = font(700, 30);
  const tw = c.measureText(d.tag).width + 48;
  c.beginPath(); c.roundRect(W - PAD - tw, 70, tw, 54, 27); c.fill();
  c.fillStyle = '#0D2C54'; c.fillText(d.tag, W - PAD - tw + 24, 108);
  const top = header + 40;
  c.fillStyle = '#fff'; c.beginPath(); c.roundRect(PAD, top, W - 2 * PAD, body, 36); c.fill();
  c.fillStyle = d.pos ? pos(d.pos).light : '#0D2C54'; c.fillRect(PAD, top + 36, 10, body - 72);
  let y = top + 48;
  const x = PAD + 40;
  const draw = (b, color) => { c.fillStyle = color; c.font = font(b.f, b.size); b.lines.forEach((l) => { y += b.lh; c.fillText(l, x, y - b.lh * 0.25); }); };
  draw(word, '#0D2C54'); y += 20;
  if (d.pos) {
    const p = pos(d.pos);
    const label = `${p.symbol} ${p.abbr} · ${p.bn}`;
    c.font = font(700, 30);
    const pw = c.measureText(label).width + 40;
    c.fillStyle = `${p.light}22`; c.beginPath(); c.roundRect(x, y, pw, 48, 24); c.fill();
    c.fillStyle = p.light; c.fillText(label, x + 20, y + 35); y += 64;
  }
  if (ipaB) { draw(ipaB, '#5A6270'); y += 16; }
  draw(mean, '#1B1F27'); y += 36;
  secs.forEach(([l, t]) => { draw(l, '#8A6100'); y += 6; draw(t, '#1B1F27'); y += 28; });
  c.fillStyle = '#0D2C54'; c.font = font(700, 34); c.fillText('মুখস্থ নয়, বুঝে শেখা।', PAD, H - 88);
  c.fillStyle = '#5A6270'; c.font = font(400, 28); c.fillText('Vocabsolution · English Doctor · WhatsApp 01682888114', PAD, H - 44);
  return new Promise((res) => cv.toBlob(res, 'image/png'));
}

on('share', async (arg) => {
  const [kind, ...rest] = arg.split('|');
  const d = cardData(kind, rest.join('|'));
  try {
    const blob = await render(d);
    const file = new File([blob], `vocabsolution-${d.word.replace(/[^\w]+/g, '-').toLowerCase()}.png`, { type: 'image/png' });
    if (navigator.canShare?.({ files: [file] })) {
      await navigator.share({ files: [file], title: d.word, text: `${d.word} — Vocabsolution by English Doctor` });
    } else {
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = file.name;
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 2000);
      toast('ছবিটি ডাউনলোড হয়েছে');
    }
  } catch (e) {
    if (e?.name !== 'AbortError') toast('শেয়ার করা যায়নি');
  }
});
