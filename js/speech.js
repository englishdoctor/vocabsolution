// British English pronunciation through the browser's speech engine (the book uses British IPA).
import { P } from './store.js';

let voice = null;
function pickVoice() {
  const vs = window.speechSynthesis?.getVoices() || [];
  voice = vs.find((v) => /^en[-_]GB/i.test(v.lang) && /google|natural|online/i.test(v.name))
    || vs.find((v) => /^en[-_]GB/i.test(v.lang))
    || vs.find((v) => /^en[-_]US/i.test(v.lang))
    || vs.find((v) => /^en/i.test(v.lang)) || null;
}
if ('speechSynthesis' in window) {
  pickVoice();
  speechSynthesis.addEventListener?.('voiceschanged', pickVoice);
}

export const canSpeak = () => 'speechSynthesis' in window;

export function speak(text, slow = false) {
  if (!canSpeak() || !text) return false;
  speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(String(text));
  if (voice) u.voice = voice;
  u.lang = voice?.lang || 'en-GB';
  u.rate = (P.settings.ttsRate || 0.9) * (slow ? 0.7 : 1);
  speechSynthesis.speak(u);
  return true;
}
