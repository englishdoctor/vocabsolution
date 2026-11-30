// Learner progress, the 1-3-7-30 repetition method, exam and placement rules.
// Mirrors data/ProgressStore.kt, domain/Srs.kt and domain/ExamRules.kt.
// Everything is saved in this browser (localStorage); Settings has backup and restore.

const KEY = 'vocabsolution.progress.v1';

export const Srs = {
  NEW: 0,
  MASTERED: 5,
  GAP: { 1: 2, 2: 4, 3: 23 }, // day1→day3, day3→day7, day7→day30
  STAGE_NAMES: ['নতুন', 'শিখছি · ১ম দিন', 'রিভিউ · ৩য় দিন', 'প্রয়োগ · ৭ম দিন', 'ঝালাই · ৩০তম দিন', 'স্থায়ী'],
  FOREVER: 9e15,
  learn: (today) => ({ stage: 1, due: today + 2, lastReviewed: today, correct: 0, wrong: 0 }),
  /** remembered → next stage; hard → same stage, again tomorrow; forgot → restart from day 1. */
  review(s, grade, today) {
    if (grade === 'remembered') {
      const next = Math.min(s.stage + 1, Srs.MASTERED);
      const gap = Srs.GAP[next];
      return { ...s, stage: next, due: gap == null ? Srs.FOREVER : today + gap, lastReviewed: today, correct: s.correct + 1 };
    }
    if (grade === 'hard') return { ...s, due: today + 1, lastReviewed: today, correct: s.correct + 1 };
    return { ...s, stage: 1, due: today + 1, lastReviewed: today, wrong: s.wrong + 1 };
  },
  isDue: (s, today) => s.stage >= 1 && s.stage < Srs.MASTERED && s.due <= today,
};

export const ExamRules = {
  QUESTIONS: 25,
  PASS_ABOVE: 20,
  MINUTES: 20,
  LEVEL_SETS: { primary: [1, 2, 3], intermediate: [4, 5, 6, 7], advanced: [8, 9, 10] },
  LEVEL_BN: { primary: 'প্রাথমিক স্তর', intermediate: 'মধ্যম স্তর', advanced: 'উচ্চ স্তর' },
  LEVEL_HINT: {
    primary: 'প্রাথমিক শিক্ষক ও সাধারণ সরকারি চাকরি',
    intermediate: 'এনটিআরসিএ ও বেসরকারি ব্যাংক',
    advanced: 'বিসিএস ও বাংলাদেশ ব্যাংক',
  },
  isLevelUnlocked(level, best, placement) {
    const levels = Object.keys(ExamRules.LEVEL_SETS);
    const idx = levels.indexOf(level);
    if (idx <= 0) return true;
    if (placement === 'advanced') return true;
    if (placement === 'intermediate' && level === 'intermediate') return true;
    return ExamRules.LEVEL_SETS[levels[idx - 1]].some((s) => (best[s] || 0) > ExamRules.PASS_ABOVE);
  },
};

// The English Doctor brand theme (navy, blue, purple, gold) is the default look.
const DEFAULT_SETTINGS = { theme: 'dark', fontScale: 1, ttsRate: 0.9 };
const fresh = () => ({
  onboarded: false, name: '', goal: 'general', dailyGoal: 10, placementLevel: null, placementScore: 0,
  cards: {}, bookmarks: [], notes: {}, examBest: {}, examHistory: [],
  xp: 0, streak: 0, bestStreak: 0, lastActiveDay: 0, todayDay: 0, todayCount: 0,
  settings: { ...DEFAULT_SETTINGS },
});

/** Local calendar day as a day number, like LocalDate.toEpochDay(). */
export function today() {
  const d = new Date();
  return Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5);
}

function load() {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const p = { ...fresh(), ...JSON.parse(raw) };
      p.settings = { ...DEFAULT_SETTINGS, ...p.settings };
      return p;
    }
  } catch { /* private mode or corrupt data: start fresh */ }
  return fresh();
}

export let P = load();
const listeners = new Set();
export const subscribe = (f) => listeners.add(f);

function save() {
  try { localStorage.setItem(KEY, JSON.stringify(P)); } catch { /* storage full or blocked */ }
}
function update(fn, { render = true } = {}) {
  P = fn(P);
  save();
  listeners.forEach((f) => f({ render }));
}

export const todayDone = (p = P) => (p.todayDay === today() ? p.todayCount : 0);
export const dueKeys = (p = P) => Object.keys(p.cards).filter((k) => Srs.isDue(p.cards[k], today()));
export const currentStreak = (p = P) => (p.lastActiveDay >= today() - 1 ? p.streak : 0);
export function stageCounts(p = P) {
  const a = [0, 0, 0, 0, 0, 0];
  Object.values(p.cards).forEach((c) => a[c.stage]++);
  return a;
}
export const isLearned = (key) => key in P.cards;
export const isBookmarked = (key) => P.bookmarks.includes(key);

/** Counts an activity for the daily goal, XP and streak. */
function withActivity(p, xpGain, count = 1) {
  const t = today();
  const streak = p.lastActiveDay === t ? p.streak : p.lastActiveDay === t - 1 ? p.streak + 1 : 1;
  return {
    ...p, xp: p.xp + xpGain, streak, bestStreak: Math.max(p.bestStreak, streak),
    lastActiveDay: t, todayDay: t, todayCount: todayDone(p) + count,
  };
}

export const completeOnboarding = (name, goal, dailyGoal) => update((p) => ({ ...p, onboarded: true, name: name.trim(), goal, dailyGoal }));

export function learn(key, opts) {
  update((p) => (key in p.cards ? p : withActivity({ ...p, cards: { ...p.cards, [key]: Srs.learn(today()) } }, 5)), opts);
}
export function learnMany(keys) {
  update((p) => keys.filter((k) => !(k in p.cards)).reduce((q, k) => withActivity({ ...q, cards: { ...q.cards, [k]: Srs.learn(today()) } }, 5), p));
}
export function review(key, grade) {
  update((p) => {
    const cur = p.cards[key] || Srs.learn(today());
    const xp = { remembered: 10, hard: 6, forgot: 2 }[grade];
    return withActivity({ ...p, cards: { ...p.cards, [key]: Srs.review(cur, grade, today()) } }, xp);
  });
}
export const toggleBookmark = (key) =>
  update((p) => ({ ...p, bookmarks: p.bookmarks.includes(key) ? p.bookmarks.filter((k) => k !== key) : [...p.bookmarks, key] }));
export function setNote(key, note) {
  update((p) => {
    const notes = { ...p.notes };
    if (note.trim()) notes[key] = note; else delete notes[key];
    return { ...p, notes };
  }, { render: false });
}
export function recordExam(set, score, byType, wrongKeys) {
  update((p) => {
    const t = today();
    const cards = { ...p.cards };
    wrongKeys.forEach((k) => { cards[k] = { ...Srs.learn(t), due: t + 1 }; });
    return withActivity({
      ...p, cards,
      examBest: { ...p.examBest, [set]: Math.max(score, p.examBest[set] || 0) },
      examHistory: [...p.examHistory, { set, score, day: t, byType }].slice(-100),
    }, score * 2, 0);
  });
}
/** Replaces the whole progress document (after merging with the copy saved in the account). */
export const replaceProgress = (p) => update(() => ({ ...fresh(), ...p, onboarded: true, settings: P.settings }));
export const updateSettings = (patch) => update((p) => ({ ...p, settings: { ...p.settings, ...patch } }));
export const updateProfile = (patch, opts) => update((p) => ({ ...p, ...patch }), opts);
export const resetAll = () => update((p) => ({
  ...fresh(), onboarded: true, name: p.name, goal: p.goal, dailyGoal: p.dailyGoal,
  placementLevel: p.placementLevel, placementScore: p.placementScore, settings: p.settings,
}));

/** Backup file: the whole progress document as JSON. */
export const exportJson = () => JSON.stringify({ app: 'vocabsolution', version: 1, exported: new Date().toISOString(), progress: P }, null, 1);
export function importJson(text) {
  const data = JSON.parse(text);
  const p = data && data.app === 'vocabsolution' ? data.progress : null;
  if (!p || typeof p.cards !== 'object') throw new Error('invalid');
  update(() => ({ ...fresh(), ...p, settings: { ...DEFAULT_SETTINGS, ...p.settings } }));
}
