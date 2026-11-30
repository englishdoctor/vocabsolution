// Admin panel (#/admin): enrol buyers by Gmail after their payment is confirmed, extend, switch off,
// delete. One-time activation (#/setup/<key>): stores the content key in Firestore.
// Uses the same admins/ list as Password to English; Vocabsolution buyers live in vocab_enrollments/.
import { registerRoutes, on, ls, render, toast, replace } from '../app.js';
import { CLOUD, storeKey } from '../cloud.js';
import { bn, esc } from '../util.js';
import { screen, card, btn, section, muted } from '../ui.js';
import { googleBtn } from '../lock.js';

const st = () => ls('admin', () => ({ list: null, last: null, more: false, found: undefined, msg: '' }));
const fmt = (ms) => (ms ? bn(new Date(ms).toLocaleDateString('en-GB')) : 'মেয়াদহীন');

function gate(title) {
  if (['loading', 'checking'].includes(CLOUD.status)) return screen({ title, body: muted('যাচাই করা হচ্ছে…') });
  if (CLOUD.status === 'off' || CLOUD.status === 'offline') return screen({ title, body: muted('ইন্টারনেট সংযোগ দিয়ে খুলুন।') });
  if (!CLOUD.user) return screen({ title, body: `<div class="stack">${muted('অ্যাডমিন Gmail দিয়ে লগইন করুন।')}${googleBtn()}</div>` });
  if (!CLOUD.admin) {
    return screen({ title, body: `<div class="stack"><p>এই পাতা শুধু অ্যাডমিনের জন্য। আপনি লগইন করেছেন <b class="en">${esc(CLOUD.user.email)}</b> দিয়ে।</p>
      ${btn('অন্য অ্যাকাউন্টে লগইন', 'signout', { cls: 'outline wide' })}</div>` });
  }
  return null;
}

function row(id, e) {
  const exp = e.expires ? e.expires.toMillis() : null;
  const live = e.active && (!exp || exp > Date.now());
  return `<div class="admin-row"><div><b class="en">${esc(id)}</b>
    <p class="muted small">${esc(e.name || '')}${e.phone ? ` · ${esc(e.phone)}` : ''} · মেয়াদ: ${fmt(exp)} ·
      <b style="color:${live ? 'var(--correct)' : 'var(--wrong)'}">${live ? 'সক্রিয়' : e.active ? 'মেয়াদ শেষ' : 'বন্ধ'}</b></p></div>
    <div class="wrap">${btn(e.active ? 'বন্ধ করুন' : 'চালু করুন', 'ad-toggle', { arg: id, cls: 'outline' })}
      ${btn('+৬ মাস', 'ad-extend', { arg: id, cls: 'outline' })}${btn('মুছুন', 'ad-del', { arg: id, cls: 'outline danger' })}</div></div>`;
}

function admin() {
  const g = gate('অ্যাডমিন প্যানেল');
  if (g) return g;
  const s = st();
  const body = `<div class="stack">
    ${section('তালাবদ্ধ অংশ')}
    ${CLOUD.keySet ? '<div class="ok-box">চালু আছে। কাউকে ভর্তি করলেই তার জন্য পুরো অ্যাপ খুলে যাবে।</div>'
      : '<div class="bad-box">এখনো চালু হয়নি। Claude-এর দেওয়া একবারের "চালু করার লিংক"টি এই ব্রাউজারে খুলুন।</div>'}
    ${section('নতুন ক্রেতা ভর্তি')}
    <form class="card stack" data-form="ad-add" autocomplete="off">
      <label class="field"><span>ক্রেতার Gmail (যেটা দিয়ে অ্যাপে লগইন করবেন)</span><input id="ad-email" type="email" required placeholder="student@gmail.com" inputmode="email"></label>
      <div class="grid2"><label class="field"><span>নাম</span><input id="ad-name"></label><label class="field"><span>ফোন (ঐচ্ছিক)</span><input id="ad-phone" inputmode="tel"></label></div>
      <label class="field"><span>মেয়াদ</span><select id="ad-exp"><option value="0" selected>মেয়াদহীন (আজীবন)</option><option value="6">৬ মাস</option><option value="12">১২ মাস</option></select></label>
      <button class="btn wide" type="submit">✓ ভর্তি নিশ্চিত করুন</button>${s.msg}
    </form>
    ${section('ক্রেতা খুঁজুন')}
    <form class="card stack" data-form="ad-find"><div class="row"><input class="grow field-in" id="ad-q" type="email" placeholder="Gmail দিয়ে খুঁজুন" inputmode="email">
      <button class="btn" type="submit">খুঁজুন</button></div>
      ${s.found === undefined ? '' : s.found ? row(s.found[0], s.found[1]) : muted('এই Gmail-এ কোনো ভর্তি নেই।')}</form>
    ${section('সাম্প্রতিক ভর্তি')}
    <div class="card">${s.list ? (s.list.length ? s.list.map(([id, e]) => row(id, e)).join('') : muted('এখনো কেউ ভর্তি হয়নি।')) : muted('তালিকা দেখতে নিচের বাটন চাপুন।')}
      ${btn(s.list ? 'আরও দেখুন' : 'তালিকা দেখুন', 'ad-load', { cls: `outline wide ${s.list && !s.more ? 'disabled' : ''}` })}</div>
  </div>`;
  return screen({ title: 'অ্যাডমিন প্যানেল', subtitle: CLOUD.user.email, body });
}

const ref = (email) => CLOUD.db.doc(`vocab_enrollments/${email}`);
async function refreshRow(email) {
  const d = await ref(email).get();
  const s = st();
  if (s.list) s.list = s.list.map(([id, e]) => (id === email ? [id, d.data()] : [id, e])).filter(([id]) => id !== email || d.exists);
  if (s.found && s.found[0] === email) s.found = d.exists ? [email, d.data()] : null;
  render();
}

document.addEventListener('submit', async (ev) => {
  const f = ev.target.dataset.form;
  if (f !== 'ad-add' && f !== 'ad-find') return;
  ev.preventDefault();
  const s = st();
  if (f === 'ad-find') {
    const email = document.getElementById('ad-q').value.trim().toLowerCase();
    if (!email) return;
    const d = await ref(email).get().catch(() => null);
    s.found = d && d.exists ? [email, d.data()] : null;
    render();
    return;
  }
  const email = document.getElementById('ad-email').value.trim().toLowerCase();
  const months = Number(document.getElementById('ad-exp').value);
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) { s.msg = '<div class="bad-box">সঠিক Gmail লিখুন।</div>'; render(); return; }
  let expires = null;
  if (months) { const d = new Date(); d.setMonth(d.getMonth() + months); expires = firebase.firestore.Timestamp.fromDate(d); }
  try {
    await ref(email).set({
      email, name: document.getElementById('ad-name').value.trim(), phone: document.getElementById('ad-phone').value.trim(),
      active: true, expires, created: firebase.firestore.FieldValue.serverTimestamp(), by: CLOUD.user.email,
    }, { merge: true });
    s.msg = `<div class="ok-box">ভর্তি সম্পন্ন: <b class="en">${esc(email)}</b> · মেয়াদ: ${months ? `${bn(months)} মাস` : 'আজীবন'}। ক্রেতাকে এই Gmail দিয়ে লগইন করে "আবার যাচাই করুন" চাপতে বলুন।</div>`;
    s.list = null;
  } catch (e) {
    s.msg = `<div class="bad-box">সংরক্ষণ হয়নি (${esc(e.code || e)})।</div>`;
  }
  render();
});

on('ad-load', async () => {
  const s = st();
  try {
    let q = CLOUD.db.collection('vocab_enrollments').orderBy('created', 'desc').limit(30);
    if (s.list && s.last) q = q.startAfter(s.last);
    const snap = await q.get();
    s.list = [...(s.list || []), ...snap.docs.map((d) => [d.id, d.data()])];
    s.last = snap.docs[snap.docs.length - 1] || s.last;
    s.more = snap.size === 30;
    render();
  } catch (e) { toast(`তালিকা আনা যায়নি: ${e.code || e}`); }
});
on('ad-toggle', async (email) => {
  try { const cur = (await ref(email).get()).data(); await ref(email).update({ active: !cur.active }); await refreshRow(email); toast('হালনাগাদ হয়েছে'); } catch (e) { toast(`কাজটি হয়নি: ${e.code || e}`); }
});
on('ad-extend', async (email) => {
  try {
    const cur = (await ref(email).get()).data();
    const base = cur.expires && cur.expires.toMillis() > Date.now() ? cur.expires.toDate() : new Date();
    base.setMonth(base.getMonth() + 6);
    await ref(email).update({ expires: firebase.firestore.Timestamp.fromDate(base), active: true });
    await refreshRow(email);
    toast('মেয়াদ ৬ মাস বাড়ানো হয়েছে');
  } catch (e) { toast(`কাজটি হয়নি: ${e.code || e}`); }
});
on('ad-del', async (email, el) => {
  if (el.dataset.sure !== '1') { el.dataset.sure = '1'; el.textContent = 'নিশ্চিত?'; return; }
  try { await ref(email).delete(); await refreshRow(email); toast('মুছে ফেলা হয়েছে'); } catch (e) { toast(`কাজটি হয়নি: ${e.code || e}`); }
});

let setupBusy = false;
function setup(key) {
  const g = gate('পুরো অ্যাপ চালু করা');
  if (g) return g;
  if (!setupBusy) {
    setupBusy = true;
    storeKey(key).then(() => { toast('পুরো অ্যাপ চালু হয়েছে ✓'); replace('#/admin'); })
      .catch((e) => { ls('setup', () => ({})).err = e.code || e.name || String(e); render(); })
      .finally(() => { setupBusy = false; });
  }
  const err = ls('setup', () => ({})).err;
  return screen({ title: 'পুরো অ্যাপ চালু করা', body: err
    ? `<div class="bad-box">চালু করা যায়নি (${esc(err)})। লিংকটি পুরোপুরি কপি হয়েছে কিনা দেখে আবার খুলুন।</div>`
    : muted('চালু করা হচ্ছে…') });
}

registerRoutes({ admin, setup });
export { card };
