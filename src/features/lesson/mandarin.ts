import identifiers from "../../../content/mandarin.json";

// Only public curriculum recordings have IDs. Never put arbitrary input in a URL.
const bundled = new Set<number>(identifiers);
export function mandarinClip(text: string) {
  // FNV-1a over Unicode code points, shared with scripts/mandarin.py.
  let id = 2166136261;
  for (const char of text.trim().normalize("NFC")) {
    id = Math.imul(id ^ char.codePointAt(0)!, 16777619) >>> 0;
  }
  return bundled.has(id) ? "/audio/zh-v1/" + id + ".mp3" : undefined;
}

export function voices() {
  if (typeof window === "undefined" || !window.speechSynthesis) return [];
  return window.speechSynthesis
    .getVoices()
    .filter(
      (v) =>
        /^(?:zh|cmn)(?:[-_]|$)/i.test(v.lang) &&
        !/^zh[-_](?:HK|yue)/i.test(v.lang),
    )
    .sort(
      (a, b) =>
        Number(!/^zh[-_]cn/i.test(a.lang)) - Number(!/^zh[-_]cn/i.test(b.lang)),
    );
}

type Options = {
  src?: string;
  text: string;
  speed: number;
  voice: string;
  onStarted: () => void;
  onFinish: (failed: boolean) => void;
};
let stopActive: (() => void) | undefined;

export function stopMandarin() {
  stopActive?.();
}

// A new card or another speaker button always takes over the current output.
export function playMandarin({
  text,
  src,
  speed,
  voice,
  onStarted,
  onFinish,
}: Options) {
  stopActive?.();
  let ended = false,
    started = false;
  let release: (() => void) | undefined;
  const clip = mandarinClip(text);
  const steps: Array<() => void> = [];
  function finish(failed = false) {
    if (ended) return;
    ended = true;
    stopActive = undefined;
    release?.();
    onFinish(failed);
  }
  function startedPlaying() {
    if (!started && !ended) {
      started = true;
      onStarted();
    }
  }
  function next() {
    if (ended) return;
    release?.();
    release = undefined;
    const step = steps.shift();
    if (!step) return finish(true);
    try {
      step();
    } catch {
      next();
    }
  }
  function file(url: string) {
    const el = new Audio();
    const clean = () => {
      el.onended = null;
      el.onplaying = null;
      el.onerror = null;
      el.pause();
    };
    const failed = () => {
      if (release === clean) next();
    };
    release = clean;
    el.onplaying = startedPlaying;
    el.onended = () => finish();
    el.onerror = failed;
    el.defaultPlaybackRate = speed;
    el.playbackRate = speed;
    el.src = url;
    void el.play().catch(failed);
  }
  function speak(selected?: SpeechSynthesisVoice) {
    const synth = window.speechSynthesis;
    if (!synth || !selected || !window.SpeechSynthesisUtterance) return next();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = selected.lang;
    utterance.voice = selected;
    utterance.rate = speed;
    const timeout = window.setTimeout(next, 3000);
    release = () => {
      clearTimeout(timeout);
      utterance.onstart = null;
      utterance.onend = null;
      utterance.onerror = null;
      synth.cancel();
    };
    utterance.onstart = () => {
      clearTimeout(timeout);
      startedPlaying();
    };
    utterance.onend = () => finish();
    utterance.onerror = (e) => {
      if (["interrupted", "canceled"].includes(e.error)) finish();
      else next();
    };
    synth.speak(utterance);
  }
  if (src) steps.push(() => file(src));
  if (voice) steps.push(() => speak(voices().find((v) => v.name === voice)));
  if (clip && clip !== src) steps.push(() => file(clip));
  steps.push(() => speak(voices().find((v) => v.name !== voice)));
  const stop = () => finish();
  stopActive = stop;
  next();
  return stop;
}
