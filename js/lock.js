// The purchase prompt shown on every locked part, and the locked-chapter screen.
import { on, openModal } from './app.js';
import { SALES, payHref } from './access.js';
import { P } from './store.js';
import { esc, MOD, partColor, bn, MODULE_BLURB } from './util.js';
import { screen, icon, btn } from './ui.js';

const INCLUDED = [
  '১১টি অধ্যায়ের পুরো বই, অ্যাপে',
  '২,৬৯৪টি শব্দ · ৯৬টি শব্দ-পরিবার',
  '১০০টি মনে রাখার গল্প',
  '১,১৫২টি IELTS paraphrase · ১৫০টি প্যাসেজ',
  '১০টি MCQ সেট (২৫০টি প্রশ্ন)',
  'ইন্টারনেট ছাড়াই চলে · কোনো বিজ্ঞাপন নেই',
];

export function waLink() {
  const who = P.name ? ` আমার নাম ${P.name}।` : '';
  const text = `আসসালামু আলাইকুম। আমি Vocabsolution ওয়েব অ্যাপটি ${SALES.price}য় কিনতে চাই।${who}`;
  return `https://wa.me/${SALES.whatsapp}?text=${encodeURIComponent(text)}`;
}

/** The main call to action: opens the payment page on the English Doctor website. */
export function unlockButton(label = `🔓 পুরো অ্যাপ আনলক করুন · ${SALES.price}`) {
  const href = payHref();
  return href
    ? `<a class="btn unlock wide" href="${href}" target="_blank" rel="noopener">${label}</a>`
    : `<button class="btn unlock wide" data-act="buy">${label}</button>`;
}

/** Shown right after the free part of a chapter. */
export const unlockBlock = (text) => `<div class="unlock-block">
  <p>${icon('lock')}<span>${esc(text)}</span></p>${unlockButton()}</div>`;

export function purchaseHtml(title = 'এই অংশটি কেনার পর খুলবে') {
  return `<div class="buy">
    <div class="buy-lock">${icon('lock')}</div>
    <h2>${esc(title)}</h2>
    <p class="buy-price">পুরো অ্যাপ মাত্র <b>${SALES.price}</b></p>
    <ul class="ticks">${INCLUDED.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>
    ${payHref() ? `${unlockButton()}<a class="btn outline wide" href="${waLink()}" target="_blank" rel="noopener">💬 প্রশ্ন থাকলে WhatsApp করুন</a>`
      : `<a class="btn wa wide" href="${waLink()}" target="_blank" rel="noopener">💬 WhatsApp করুন ${SALES.number}</a>`}
    <p class="muted small center">bKash / Nagad: <b>${SALES.number}</b> · Facebook পেজ: ${SALES.page}</p>
    <p class="muted small center">পেমেন্টের পর আপনার অ্যাকাউন্টে সব অধ্যায় খুলে দেওয়া হবে।</p>
  </div>`;
}

on('buy', (title) => openModal(`<button class="icon-btn close" data-act="close-modal" aria-label="বন্ধ করুন">${icon('close')}</button>${purchaseHtml(title || undefined)}`));

/** A whole chapter that has nothing free in it. */
export function lockedModule(id) {
  const m = MOD[id];
  return screen({
    title: m.titleEn, subtitle: `অধ্যায় ${bn(m.number)} · ${m.titleBn}`, accent: partColor(m.part), search: true,
    body: `<div class="card accent" style="--accent:${partColor(m.part)}"><p class="muted">এই অধ্যায়ে যা আছে</p>
      <p class="title">${esc(MODULE_BLURB[id])}</p></div>${purchaseHtml('এই অধ্যায়টি কেনার পর খুলবে')}`,
  });
}

/** A row standing in for a locked card in a list. */
export const lockedRow = (title, sub = '') => `<button class="card click locked" data-act="buy">
  <div class="row"><div class="grow"><b>${esc(title)}</b>${sub ? `<p class="muted small">${esc(sub)}</p>` : ''}</div>
  <span class="lock-i">${icon('lock')}</span></div></button>`;

/** After the free part of a list: what is still locked, and the unlock button. */
export const moreLocked = (text) => unlockBlock(text);

export const lockPanel = (text) => `<div class="stack">${purchaseHtml(text)}</div>`;
export { btn };
