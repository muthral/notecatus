/** Ucapkan satu kata/kalimat (untuk pratinjau di editor dan petunjuk di quiz). */
export function speakOnce(text: string, lang?: string, rate = 1) {
  if (typeof window === 'undefined' || !('speechSynthesis' in window) || !text.trim()) return;
  window.speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text);
  if (lang) u.lang = lang;
  u.rate = rate;
  window.speechSynthesis.speak(u);
}
