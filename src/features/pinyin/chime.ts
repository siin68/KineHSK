import { useEffect, useRef, useState } from "react";

export function useChime() {
  const [sound, setSound] = useState(false);
  const ref = useRef<AudioContext | null>(null);
  useEffect(
    () => () => {
      void ref.current?.close();
    },
    [],
  );
  function ring(notes: number[]) {
    const ctx = ref.current;
    if (!ctx || ctx.state !== "running") return;
    notes.forEach((freq, i) => {
      const osc = ctx.createOscillator(),
        gain = ctx.createGain();
      const t = ctx.currentTime + i * 0.085;
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.exponentialRampToValueAtTime(0.08, t + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.37);
      osc.connect(gain).connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.4);
    });
  }
  async function toggle() {
    if (sound) {
      setSound(false);
      return;
    }
    const ctx = (ref.current ??= new AudioContext());
    await ctx.resume();
    setSound(true);
    ring([523, 659, 784]);
  }
  return {
    sound,
    toggle,
    play: (notes: number[]) => {
      if (sound) ring(notes);
    },
  };
}
