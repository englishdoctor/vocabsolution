// Accounts and the real lock, the same way as the Password to English app (same Firebase project):
// Google login → vocab_enrollments/{gmail} (set by the admin after payment) → vocab_content/key,
// which only enrolled buyers and admins can read → decrypt locked.enc.json → whole book opens.
// The key is cached on the device so the full app also works offline; it is removed on logout,
// or when the enrolment is switched off or expires (checked whenever the app is online).
import { applyFullContent } from './content.js';
import { setUnlocked, isUnlocked } from './access.js';
import { P, subscribe, replaceProgress } from './store.js';

const FB_VER = '10.12.2';
const KEY_CACHE = 'vs.key';
export const CLOUD = { status: 'off', user: null, enrolled: null, admin: false, keySet: null, error: '', db: null, auth: null };
// status: off (no config) | loading | offline | out (signed out) | checking | ready | error
let rerender = () => {};
export const onCloudChange = (fn) => { rerender = fn; };

const b64bytes = (s) => {
  s = s.replace(/-/g, '+').replace(/_/g, '/');
  s += '='.repeat((4 - (s.length % 4)) % 4);
  return Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
};

let encCache = null;
const lockedFile = () => (encCache ??= fetch('locked.enc.json').then((r) => { if (!r.ok) throw new Error('locked.enc.json'); return r.json(); }));

async function decrypt(k) {
  const enc = await lockedFile();
  const key = await crypto.subtle.importKey('raw', b64bytes(k), 'AES-GCM', false, ['decrypt']);
  const pt = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: b64bytes(enc.iv) }, key, b64bytes(enc.ct));
  return { full: JSON.parse(new TextDecoder().decode(pt)), kid: enc.kid };
}

function readCache() { try { return JSON.parse(localStorage.getItem(KEY_CACHE) || 'null'); } catch { return null; } }
function writeCache(o) { try { localStorage.setItem(KEY_CACHE, JSON.stringify(o)); } catch { /* private mode */ } }
function clearCache() { try { localStorage.removeItem(KEY_CACHE); } catch { /* ignore */ } }

async function unlockWith(k) {
  const { full } = await decrypt(k);
  applyFullContent(full);
  setUnlocked(true);
}

/** Back to the free version: forget the key and start again from the free content. */
function relock() {
  clearCache();
  if (isUnlocked()) location.reload();
}

/** On start: a key cached on this device opens the whole book at once, also offline. */
export async function bootUnlock() {
  const c = readCache();
  if (!c?.k) return;
  try { await unlockWith(c.k); } catch { clearCache(); }
}

const loadScript = (src) => new Promise((res, rej) => {
  const s = document.createElement('script');
  s.src = src; s.onload = res; s.onerror = rej;
  document.head.appendChild(s);
});

export async function cloudInit() {
  const cfg = window.FIREBASE_CONFIG;
  if (!cfg?.apiKey) { CLOUD.status = 'off'; return; }
  CLOUD.status = 'loading';
  try {
    for (const m of ['app', 'auth', 'firestore']) await loadScript(`https://www.gstatic.com/firebasejs/${FB_VER}/firebase-${m}-compat.js`);
  } catch {
    CLOUD.status = 'offline';
    rerender();
    return;
  }
  // Same Firebase project and same website as Password to English, so one Google login serves both apps.
  firebase.initializeApp(cfg);
  CLOUD.auth = firebase.auth();
  CLOUD.db = firebase.firestore();
  CLOUD.auth.getRedirectResult().catch(() => {});
  CLOUD.auth.onAuthStateChanged(async (u) => {
    CLOUD.user = u;
    if (!u) {
      Object.assign(CLOUD, { status: 'out', enrolled: null, admin: false });
      relock();
      rerender();
      return;
    }
    await checkAccess();
  });
}

export async function checkAccess() {
  const u = CLOUD.user;
  if (!u) return;
  CLOUD.status = 'checking';
  rerender();
  const email = (u.email || '').toLowerCase();
  try {
    const [admin, enr] = await Promise.all([
      CLOUD.db.doc(`admins/${email}`).get().then((d) => d.exists).catch(() => false),
      CLOUD.db.doc(`vocab_enrollments/${email}`).get(),
    ]);
    CLOUD.admin = admin;
    const e = enr.exists ? enr.data() : null;
    const exp = e?.expires ? e.expires.toMillis() : null;
    const live = !!(e && e.active && (!exp || exp > Date.now()));
    CLOUD.enrolled = e ? { ...e, expMs: exp, lapsed: !live } : false;
    if (live || admin) {
      const kd = await CLOUD.db.doc('vocab_content/key').get();
      const k = kd.exists ? kd.data().k : null;
      CLOUD.keySet = !!k;
      if (k) {
        const c = readCache();
        if (!isUnlocked() || c?.k !== k) await unlockWith(k);
        writeCache({ uid: u.uid, email, k });
      }
    } else {
      relock();
    }
    await pullProgress(u.uid);
    CLOUD.status = 'ready';
  } catch (err) {
    // Offline or temporarily unavailable: keep what this device already has.
    CLOUD.status = navigator.onLine ? 'error' : 'offline';
    CLOUD.error = err?.code || String(err);
  }
  rerender();
}

export async function signIn() {
  if (!CLOUD.auth) {
    return CLOUD.status === 'off' ? 'লগইন এখনো চালু হয়নি' : 'ইন্টারনেট সংযোগ দেখে আবার চেষ্টা করুন';
  }
  const p = new firebase.auth.GoogleAuthProvider();
  p.setCustomParameters({ prompt: 'select_account' });
  try {
    await CLOUD.auth.signInWithPopup(p);
  } catch (e) {
    if (/popup-blocked|operation-not-supported|web-storage-unsupported/.test(e.code || '')) {
      try { await CLOUD.auth.signInWithRedirect(p); } catch { return 'লগইন করা যায়নি। আবার চেষ্টা করুন।'; }
    } else if (!/popup-closed|cancelled-popup/.test(e.code || '')) return `লগইন করা যায়নি: ${e.code || 'অজানা সমস্যা'}`;
  }
  return '';
}

export async function signOut() {
  await pushProgress();
  try { await CLOUD.auth?.signOut(); } catch { /* ignore */ }
  relock();
}

/** The admin opens #/setup/<key> once: the key is checked against locked.enc.json, then stored. */
export async function storeKey(k) {
  const { full, kid } = await decrypt(k);
  await CLOUD.db.doc('vocab_content/key').set({
    k, kid, by: CLOUD.user.email, set: firebase.firestore.FieldValue.serverTimestamp(),
  });
  CLOUD.keySet = true;
  applyFullContent(full);
  setUnlocked(true);
  writeCache({ uid: CLOUD.user.uid, email: CLOUD.user.email.toLowerCase(), k });
}

// ---- progress sync: one small document per learner, merged on login ----------------------------

let timer = null;
let pulling = false;
function queuePush() {
  if (!CLOUD.user || pulling) return;
  clearTimeout(timer);
  timer = setTimeout(pushProgress, 15000);
}
async function pushProgress() {
  clearTimeout(timer);
  if (!CLOUD.user || !CLOUD.db) return;
  const { settings, ...rest } = P;
  try {
    await CLOUD.db.doc(`vocab_users/${CLOUD.user.uid}`).set({
      state: JSON.stringify(rest), email: CLOUD.user.email || '', updated: firebase.firestore.FieldValue.serverTimestamp(),
    });
  } catch { /* try again on the next change */ }
}

function merge(a, b) {
  const o = { ...a };
  o.xp = Math.max(a.xp || 0, b.xp || 0);
  o.bestStreak = Math.max(a.bestStreak || 0, b.bestStreak || 0);
  if ((b.lastActiveDay || 0) > (a.lastActiveDay || 0)) Object.assign(o, { lastActiveDay: b.lastActiveDay, streak: b.streak, todayDay: b.todayDay, todayCount: b.todayCount });
  o.cards = { ...b.cards };
  for (const [k, c] of Object.entries(a.cards || {})) if (!o.cards[k] || c.lastReviewed >= o.cards[k].lastReviewed) o.cards[k] = c;
  o.bookmarks = [...new Set([...(b.bookmarks || []), ...(a.bookmarks || [])])];
  o.notes = { ...b.notes, ...a.notes };
  o.examBest = { ...b.examBest };
  for (const [s, v] of Object.entries(a.examBest || {})) o.examBest[s] = Math.max(v, o.examBest[s] || 0);
  o.examHistory = (a.examHistory || []).length >= (b.examHistory || []).length ? a.examHistory : b.examHistory;
  if (!o.name && b.name) o.name = b.name;
  return o;
}

async function pullProgress(uid) {
  pulling = true;
  try {
    const d = await CLOUD.db.doc(`vocab_users/${uid}`).get();
    if (d.exists) replaceProgress(merge(P, JSON.parse(d.data().state || '{}')));
  } catch { /* keep local progress */ }
  pulling = false;
  queuePush();
}

subscribe(() => queuePush());
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden' && timer) pushProgress(); });
