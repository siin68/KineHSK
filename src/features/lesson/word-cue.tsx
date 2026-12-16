"use client";

import { useState } from "react";
import { FlipHorizontal2 } from "lucide-react";
import styles from "./word-cue.module.css";

export function WordCue({
  word,
  pinyin,
  compact = false,
}: {
  word: string;
  pinyin: string;
  compact?: boolean;
}) {
  const [flipped, setFlipped] = useState(false);
  return (
    <button
      type="button"
      className={styles.flip}
      data-flipped={flipped}
      data-compact={compact}
      onClick={() => setFlipped((value) => !value)}
    >
      <span className={styles.turn}>
        <span lang="zh-Hans" aria-hidden={flipped} className="han">
          {word}
        </span>
        <span lang="zh-Latn" aria-hidden={!flipped} className={styles.reading}>
          {pinyin}
        </span>
      </span>
      <span className={styles.hint}>
        <FlipHorizontal2 size={16} aria-hidden="true" />
        {flipped ? "Lật về chữ Hán" : "Lật xem Pinyin"}
      </span>
    </button>
  );
}
