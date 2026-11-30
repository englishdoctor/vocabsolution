// Everything a visitor sees around locked parts: the unlock button (straight to the payment section
// of the English Doctor website), the three buying steps, and the locked-chapter screen.
import { on, openModal, toast, render } from './app.js';
import { SALES, payHref, isUnlocked } from './access.js';
import { CLOUD, signIn, signOut, checkAccess } from './cloud.js';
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

const email = () => (CLOUD.user?.email || '').toLowerCase();

export function waLink() {
  const who = email() ? ` আমার লগইন Gmail: ${email()}` : P.name ? ` আমার নাম ${P.name}।` : '';
  const text = `আসসালামু আলাইকুম। আমি Vocabsolution অ্যাপটি ${SALES.price}য় কিনতে চাই।${who}`;
  return `https://wa.me/${SALES.whatsapp}?text=${encodeURIComponent(text)}`;
}

/** The main call to action: the payment section of the English Doctor website. */
export const unlockButton = (label = `🔓 পুরো অ্যাপ আনলক করুন · ${SALES.price}`) =>
  `<a class="btn unlock wide" href="${esc(payHref(email()))}" target="_blank" rel="noopener">${label}</a>`;

/** Shown right after the free part of a chapter. */
export const unlockBlock = (text) => `<div class="unlock-block">
  <p>${icon('lock')}<span>${esc(text)}</span></p>${unlockButton()}
  <button class="link small center" data-act="buy" data-arg="">কীভাবে কিনবেন? · আগেই কিনেছেন?</button></div>`;

const googleBtn = (text = 'Google দিয়ে লগইন করুন') =>
  `<button class="btn google wide" data-act="signin"><span class="g">G</span>${text}</button>`;

/** Login → payment on the website with the same Gmail → check again. */
export function buySteps() {
  const signed = !!CLOUD.user;
  const lapsed = CLOUD.enrolled && CLOUD.enrolled.lapsed;
  return `<ol class="steps">
    <li class="${signed ? 'done' : ''}"><b>Gmail দিয়ে লগইন করুন</b>
      ${signed ? `<p class="small">✓ লগইন: <span class="en">${esc(email())}</span></p>`
        : `<p class="small muted">যে Gmail দিয়ে লগইন করবেন, সেটিতেই অ্যাপ খুলবে।</p>${googleBtn()}`}</li>
    <li><b>ওয়েবসাইটে ${SALES.price} পেমেন্ট করুন</b>
      <p class="small muted">বাংলা QR, bKash বা Nagad। ফর্মে TrxID আর একই Gmail লিখুন।</p>${unlockButton(`💳 পেমেন্ট পাতায় যান · ${SALES.price}`)}</li>
    <li><b>পেমেন্ট নিশ্চিত হলে আবার যাচাই করুন</b>
      <p class="small muted">${lapsed ? 'আপনার মেয়াদ শেষ বা অ্যাকাউন্ট বন্ধ আছে। নবায়নের জন্য যোগাযোগ করুন।' : 'সাধারণত কয়েক ঘণ্টার মধ্যে নিশ্চিত করা হয়। তারপর সব অধ্যায় খুলে যাবে।'}</p>
      ${signed ? btn('🔄 আবার যাচাই করুন', 'recheck', { cls: 'outline wide' }) : ''}</li>
  </ol>`;
}

export function purchaseHtml(title = 'এই অংশটি কেনার পর খুলবে') {
  return `<div class="buy">
    <div class="buy-lock">${icon('lock')}</div>
    <h2>${esc(title)}</h2>
    <p class="buy-price">পুরো অ্যাপ মাত্র <b>${SALES.price}</b></p>
    <ul class="ticks">${INCLUDED.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>
    ${buySteps()}
    <a class="btn outline wide" href="${waLink()}" target="_blank" rel="noopener">💬 প্রশ্ন থাকলে WhatsApp করুন</a>
    <p class="muted small center">WhatsApp / bKash / Nagad: <b>${SALES.number}</b> · Facebook পেজ: ${SALES.page}</p>
  </div>`;
}

on('buy', (title) => openModal(`<button class="icon-btn close" data-act="close-modal" aria-label="বন্ধ করুন">${icon('close')}</button>${purchaseHtml(title || undefined)}`));
on('signin', async () => {
  const msg = await signIn();
  if (msg) toast(msg);
});
on('signout', async () => { await signOut(); toast('লগআউট হয়েছে'); render(); });
on('recheck', async () => {
  await checkAccess();
  toast(isUnlocked() ? 'সব অধ্যায় খুলে গেছে 🎉' : CLOUD.status === 'offline' ? 'ইন্টারনেট সংযোগ নেই' : 'এখনো নিশ্চিত হয়নি। একটু পরে আবার চেষ্টা করুন।');
});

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
export { btn, googleBtn };
