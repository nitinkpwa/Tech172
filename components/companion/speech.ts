/**
 * Browser speech for the companion.
 * Replace speakText / startListening with an OpenAI Realtime session later.
 * This module never receives API keys.
 */

type SpeechRec = {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  start: () => void;
  stop: () => void;
  abort: () => void;
  onresult: ((event: { resultIndex: number; results: ArrayLike<{ isFinal: boolean; 0: { transcript: string } }> }) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
};

type SpeechWindow = Window & {
  SpeechRecognition?: new () => SpeechRec;
  webkitSpeechRecognition?: new () => SpeechRec;
};

export function canSpeak() {
  return typeof window !== 'undefined' && typeof window.speechSynthesis !== 'undefined';
}

export function canListen() {
  if (typeof window === 'undefined') return false;
  const host = window as SpeechWindow;
  return Boolean(host.SpeechRecognition || host.webkitSpeechRecognition);
}

function chooseVoice() {
  const voices = window.speechSynthesis.getVoices();
  return voices.find(voice => voice.lang.toLowerCase() === 'en-in')
    || voices.find(voice => voice.lang.toLowerCase().startsWith('en-gb'))
    || voices.find(voice => voice.lang.toLowerCase().startsWith('en'))
    || null;
}

export function stopSpeaking() {
  if (canSpeak()) window.speechSynthesis.cancel();
}

export function speakText(text: string, hooks: { onStart?: () => void; onEnd?: () => void }) {
  if (!canSpeak()) {
    hooks.onEnd?.();
    return () => {};
  }
  const synth = window.speechSynthesis;
  synth.cancel();
  synth.resume();
  const utter = new SpeechSynthesisUtterance(text);
  utter.lang = 'en-IN';
  utter.rate = 0.98;
  utter.pitch = 0.95;
  const voice = chooseVoice();
  if (voice) utter.voice = voice;
  let settled = false;
  const finish = () => {
    if (settled) return;
    settled = true;
    hooks.onEnd?.();
  };
  utter.onstart = () => hooks.onStart?.();
  utter.onend = finish;
  utter.onerror = finish;
  synth.speak(utter);
  return () => {
    synth.cancel();
    finish();
  };
}

export function startListening(handlers: {
  onText: (text: string, final: boolean) => void;
  onEnd: () => void;
  onError: (code: string) => void;
}) {
  const host = window as SpeechWindow;
  const Ctor = host.SpeechRecognition || host.webkitSpeechRecognition;
  if (!Ctor) return null;
  const rec = new Ctor();
  rec.lang = 'en-IN';
  rec.continuous = false;
  rec.interimResults = true;
  rec.onresult = event => {
    let text = '';
    let final = false;
    for (let i = event.resultIndex; i < event.results.length; i += 1) {
      text += event.results[i][0]?.transcript || '';
      if (event.results[i].isFinal) final = true;
    }
    handlers.onText(text.trim(), final);
  };
  rec.onerror = event => handlers.onError(event.error || 'error');
  rec.onend = () => handlers.onEnd();
  try { rec.start(); } catch {
    handlers.onError('start');
    return null;
  }
  return { stop: () => { try { rec.stop(); } catch { /* already stopped */ } } };
}
