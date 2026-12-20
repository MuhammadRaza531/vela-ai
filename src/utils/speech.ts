function stripMarkdownForSpeech(text: string): string {
  return (text || '')
    .replace(/<think>[\s\S]*?<\/think>/gi, '')
    .replace(/```[\s\S]*?```/g, ' Code block omitted. ')
    .replace(/`([^`]+)`/g, '$1')
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    .replace(/[#>*_~|]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function detectSpeechLang(text: string): string {
  if (/[\u0600-\u06FF]/.test(text)) return 'ur-PK';
  if (/[\u0900-\u097F]/.test(text)) return 'hi-IN';
  return 'en-US';
}

export function isSpeechSynthesisSupported(): boolean {
  return typeof window !== 'undefined' && 'speechSynthesis' in window;
}

export function stopSpeaking(): void {
  if (!isSpeechSynthesisSupported()) return;
  window.speechSynthesis.cancel();
}

export function speakText(
  rawText: string,
  callbacks?: { onEnd?: () => void; onError?: () => void }
): boolean {
  if (!isSpeechSynthesisSupported()) {
    callbacks?.onError?.();
    return false;
  }

  const cleanText = stripMarkdownForSpeech(rawText);
  if (!cleanText) {
    callbacks?.onEnd?.();
    return false;
  }

  window.speechSynthesis.cancel();

  const utterance = new SpeechSynthesisUtterance(cleanText);
  const lang = detectSpeechLang(cleanText);
  utterance.lang = lang;
  utterance.rate = 1;
  utterance.pitch = 1;

  const voices = window.speechSynthesis.getVoices();
  const exactVoice = voices.find((v) =>
    v.lang.toLowerCase().startsWith(lang.split('-')[0].toLowerCase())
  );
  if (exactVoice) {
    utterance.voice = exactVoice;
  }

  utterance.onend = () => callbacks?.onEnd?.();
  utterance.onerror = () => callbacks?.onError?.();

  window.speechSynthesis.speak(utterance);
  return true;
}
