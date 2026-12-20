interface SpeechRecognitionLike {
  lang: string;
  onresult: ((event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onend: (() => void) | null;
  onerror: (() => void) | null;
  start: () => void;
}

type SpeechRecognitionCtor = new () => SpeechRecognitionLike;

export function startVoiceDictation(callbacks: {
  onTranscript: (text: string) => void;
  onStart?: () => void;
  onEnd?: () => void;
  onUnsupported?: () => void;
}): void {
  const win = window as unknown as {
    SpeechRecognition?: SpeechRecognitionCtor;
    webkitSpeechRecognition?: SpeechRecognitionCtor;
  };
  const Ctor = win.SpeechRecognition || win.webkitSpeechRecognition;
  if (!Ctor) {
    callbacks.onUnsupported?.();
    return;
  }
  const recognition = new Ctor();
  recognition.lang = 'en-US';
  callbacks.onStart?.();
  recognition.onresult = (event) => {
    const transcript = event.results?.[0]?.[0]?.transcript;
    if (transcript) callbacks.onTranscript(transcript);
  };
  recognition.onend = () => callbacks.onEnd?.();
  recognition.onerror = () => callbacks.onEnd?.();
  recognition.start();
}
