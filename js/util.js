// Shared constants and small helpers. Mirrors the Android app's data/StudyItem.kt, ui/theme and domain code.

const BN_DIGITS = '০১২৩৪৫৬৭৮৯';
export const bn = (n) => String(n).replace(/[0-9]/g, (d) => BN_DIGITS[d]);

/** Escape text for HTML. Every piece of content goes through this before it reaches innerHTML. */
export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
/** Escaped text with line breaks kept. */
export const escBr = (s) => esc(s).replace(/\n/g, '<br>');

export function shuffle(a) {
  const r = a.slice();
  for (let i = r.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [r[i], r[j]] = [r[j], r[i]];
  }
  return r;
}
export const pick = (a) => a[Math.floor(Math.random() * a.length)];
export const groupBy = (a, f) => a.reduce((m, x) => { const k = f(x); (m.get(k) || m.set(k, []).get(k)).push(x); return m; }, new Map());
export const uniq = (a) => [...new Set(a)];

export const MODULES = [
  { id: 'WORD_BUILDING', number: 1, titleEn: 'Word Building Basics', titleBn: 'শব্দ ভাঙা ও গড়ার কৌশল', part: 1 },
  { id: 'ROOT_POWER', number: 2, titleEn: 'Root Power', titleBn: 'এক মূল, অনেক শব্দ', part: 1 },
  { id: 'MEMORY_HOOKS', number: 3, titleEn: 'Memory Hooks', titleBn: 'গল্পে গল্পে শব্দ মনে রাখা', part: 1 },
  { id: 'CONFUSED', number: 4, titleEn: 'Commonly Confused Words', titleBn: 'পার্থক্য কী?', part: 2 },
  { id: 'EQUIVALENTS', number: 5, titleEn: 'Word Equivalents', titleBn: 'সমার্থক, বিপরীত ও এক কথায় প্রকাশ', part: 2 },
  { id: 'COLLOCATIONS', number: 6, titleEn: 'Everyday Collocations', titleBn: 'নিত্যদিনের ২০০ শব্দজুটি', part: 2 },
  { id: 'LISTEN', number: 7, titleEn: 'Listen Smart', titleBn: 'শুনে বোঝার শব্দভান্ডার', part: 3 },
  { id: 'READ', number: 8, titleEn: 'Read Smart', titleBn: 'পড়ে বোঝার শব্দভান্ডার', part: 3 },
  { id: 'PARAPHRASE', number: 9, titleEn: 'The Paraphrase Bank', titleBn: 'একই কথা, ভিন্ন ভাষায়', part: 3 },
  { id: 'WRITE', number: 10, titleEn: 'Write Smart', titleBn: 'লেখায় উচ্চ Band-এর শব্দ', part: 3 },
  { id: 'EXAM', number: 11, titleEn: 'Exam Ready', titleBn: 'চাকরির পরীক্ষার ১০টি MCQ সেট', part: 4 },
];
export const MOD = Object.fromEntries(MODULES.map((m) => [m.id, m]));

export const PART_TITLES = {
  1: 'প্রথম পর্ব · শব্দশক্তির ভিত',
  2: 'দ্বিতীয় পর্ব · সঠিক শব্দ, সঠিক প্রয়োগ',
  3: 'তৃতীয় পর্ব · IELTS শব্দভান্ডার',
  4: 'চতুর্থ পর্ব · চাকরির পরীক্ষার প্রস্তুতি',
};
/** CSS colour for a book part; light and dark variants live in app.css. */
export const partColor = (part) => `var(--part${part})`;

export const MODULE_BLURB = {
  WORD_BUILDING: '৪৮ প্রত্যয় · ৪৮ উপসর্গ · ২০ বিশ্লেষণ · ১২০ অনুশীলন',
  ROOT_POWER: '৯৬টি শব্দ-পরিবার · ২,৬৯৪টি শব্দ',
  MEMORY_HOOKS: '১০০টি কঠিন শব্দ, গল্প ও ধ্বনি-সূত্রে',
  CONFUSED: '১০০ জোড়া কাছাকাছি শব্দের পার্থক্য',
  EQUIVALENTS: '১৪৪ সমার্থক-বিপরীত · ১৩০ এক কথায় প্রকাশ',
  COLLOCATIONS: '২০০ শব্দজুটি ও ২৫টি প্রচলিত ভুল',
  LISTEN: 'IELTS Listening-এর শব্দ, বানানের ফাঁদ',
  READ: '১৫০টি প্যাসেজ · ১,৫০০ একাডেমিক শব্দ',
  PARAPHRASE: '১,১৫২টি collocation ও paraphrase',
  WRITE: 'Task 1 ও Task 2-এর উচ্চ Band-এর ভাষা',
  EXAM: '১০টি সেট · ২৫০টি MCQ · ৩টি স্তর',
};

/** Parts of speech, as marked in the book: ■ noun ▲ verb ● adjective ◆ adverb ○ other. */
export const POS = {
  noun: { symbol: '■', abbr: 'n', bn: 'বিশেষ্য', css: 'var(--noun)', light: '#1565C0' },
  verb: { symbol: '▲', abbr: 'v', bn: 'ক্রিয়া', css: 'var(--verb)', light: '#C62828' },
  adjective: { symbol: '●', abbr: 'adj', bn: 'বিশেষণ', css: 'var(--adj)', light: '#2E7D32' },
  adverb: { symbol: '◆', abbr: 'adv', bn: 'ক্রিয়া-বিশেষণ', css: 'var(--adv)', light: '#6A1B9A' },
  other: { symbol: '○', abbr: '', bn: 'অন্যান্য পদ', css: 'var(--other)', light: '#546E7A' },
};
export const pos = (name) => POS[name] || POS.other;

export const OPTION_KEYS = ['ka', 'kha', 'ga', 'gha'];
export const OPTION_LABELS = { ka: 'ক', kha: 'খ', ga: 'গ', gha: 'ঘ' };
export const MCQ_TYPE_BN = {
  synonym: 'সমার্থক শব্দ', antonym: 'বিপরীত শব্দ', one_word: 'এক কথায় প্রকাশ', spelling: 'শুদ্ধ বানান',
  confused: 'পার্থক্য কী?', collocation: 'শব্দজুটি', fill_blank: 'শূন্যস্থান পূরণ', word_formation: 'শব্দ গঠন',
};
export const READ_SUBJECT_BN = {
  1: 'পরিবেশ ও জলবায়ু', 2: 'স্বাস্থ্য ও চিকিৎসা', 3: 'শিক্ষা ও শেখা', 4: 'প্রযুক্তি ও উদ্ভাবন', 5: 'ইতিহাস ও প্রত্নতত্ত্ব',
  6: 'মনোবিজ্ঞান ও মানব আচরণ', 7: 'ব্যবসা ও অর্থনীতি', 8: 'শিল্প ও সংস্কৃতি', 9: 'মহাকাশ ও বিজ্ঞান', 10: 'ভ্রমণ ও ভূগোল',
};
export const GOALS = [
  ['job', '🏛️ চাকরির প্রস্তুতি', 'BCS, ব্যাংক, NTRCA, প্রাথমিক শিক্ষক নিয়োগ'],
  ['ielts', '🎓 IELTS', 'Listening, Reading, Writing-এর শব্দভান্ডার'],
  ['foundation', '🧱 ভিত মজবুত', 'শব্দ গঠন, Root ও দৈনন্দিন ইংরেজি'],
  ['general', '💬 আত্মবিশ্বাসী ইংরেজি', 'পড়া, লেখা ও বলায় সঠিক শব্দ'],
];
export const STAGE_COLORS = ['#90A4AE', '#42A5F5', '#26A69A', '#FFA726', '#7E57C2', '#2E7D32'];
export const CORRECT = 'var(--correct)';
export const WRONG = 'var(--wrong)';
export const AMBER = '#FF8F00';
