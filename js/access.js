// What a visitor can use before buying. Everything else is locked until the account is unlocked.
// The locked content itself is served from Firestore behind security rules; this list only decides
// which items ship inside the public app and are shown as open.

export const FREE = {
  // Chapter 3 · Memory Hooks: the first 10 stories.
  hooks: ['hook_001', 'hook_002', 'hook_003', 'hook_004', 'hook_005', 'hook_006', 'hook_007', 'hook_008', 'hook_009', 'hook_010'],
  // Chapter 2 · Root Power: 10 words of the ACT family (every part of speech, root + suffix and prefix + root).
  roots: { root_01: ['act', 'action', 'active', 'actively', 'activity', 'actual', 'actually', 'react', 'reaction', 'interact'] },
  // Chapter 9 · Paraphrase Bank: one strong collocation from each of the first 10 IELTS topics.
  paraphrases: ['para_01_001', 'para_02_001', 'para_03_001', 'para_04_001', 'para_05_001',
    'para_06_001', 'para_07_001', 'para_08_001', 'para_09_001', 'para_10_001'],
  // Chapter 10 · Write Smart: the first 10 "simple → academic" upgrades.
  writing: { write_13: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9] },
};

const free = new Set([
  ...FREE.hooks.map((id) => `hook:${id}`),
  ...Object.entries(FREE.roots).flatMap(([f, ws]) => ws.map((w) => `root:${f}:${w}`)),
  ...FREE.paraphrases.map((id) => `para:${id}`),
  ...Object.entries(FREE.writing).flatMap(([s, rows]) => rows.map((i) => `acad:${s}:${i}`)),
]);

/** True if the card is open for everyone. */
export const isFreeKey = (key) => free.has(key);

// ---- unlock state --------------------------------------------------------------------------------
// Set by the account layer (Firebase) once a purchase is confirmed. Until that is connected the app
// runs as the free version. On localhost only, localStorage "vs.devUnlock" = "1" opens everything
// for testing.
let unlocked = false;
const devHost = ['localhost', '127.0.0.1'].includes(location.hostname);
function devUnlock() {
  try { return devHost && localStorage.getItem('vs.devUnlock') === '1'; } catch { return false; }
}
export const isUnlocked = () => unlocked || devUnlock();
export function setUnlocked(v) { unlocked = !!v; }

/** Can this card be opened right now? */
export const canOpen = (key) => isUnlocked() || isFreeKey(key);

/** Chapters that contain free items (shown as "partly open" while locked). */
export const PARTLY_FREE = new Set(['ROOT_POWER', 'MEMORY_HOOKS', 'PARAPHRASE', 'WRITE']);
export const moduleOpen = (id) => isUnlocked() || PARTLY_FREE.has(id);

export const SALES = { price: '৩০০ টাকা', whatsapp: '8801682888114', number: '01682888114', page: 'English Doctor' };

/**
 * Payment section of the English Doctor website (englishdoctor.github.io). `?book=app` pre-selects
 * the Vocabsolution app in its "বই বা অ্যাপ বাছুন" list, the same way the Password to English app
 * links with `?book=ptapp`. There the buyer pays by Bangla QR, bKash or Nagad and confirms with the
 * TrxID and the Gmail they log in with.
 */
export const PAYMENT_URL = 'https://englishdoctor.github.io/?book=app#pay';
export const payHref = () => PAYMENT_URL;
