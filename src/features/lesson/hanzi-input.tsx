"use client";
import { useMemo, useRef, useState } from "react";
import imeLexicon from "../../../content/ime-lexicon.json";
import {
  applyImeCandidate,
  buildImeIndex,
  lookupImeCandidates,
  splitPinyinBuffer,
  type ImeCandidate,
} from "@/lib/pinyin-ime";
import { InkInput } from "@/features/dictionary/ink-input";
import styles from "./hanzi-input.module.css";

const IME_INDEX = buildImeIndex(imeLexicon as Record<string, string>);

export function HanziInput({
  value,
  onChange,
  onEnter,
}: {
  value: string;
  onChange: (next: string) => void;
  onEnter?: () => void;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [activeIdx, setActiveIdx] = useState(0);

  const { buffer } = useMemo(() => splitPinyinBuffer(value), [value]);
  const candidates = useMemo(
    () => (buffer ? lookupImeCandidates(IME_INDEX, buffer, 10) : []),
    [buffer],
  );
  const safeIdx =
    candidates.length > 0 ? Math.min(activeIdx, candidates.length - 1) : 0;

  function pickCandidate(cand: ImeCandidate) {
    const next = applyImeCandidate(value, cand);
    onChange(next);
    setActiveIdx(0);
    inputRef.current?.focus();
  }

  function insertHandwritten(word: string) {
    const { committed } = splitPinyinBuffer(value);
    onChange((buffer ? committed : value) + word);
    setActiveIdx(0);
    inputRef.current?.focus();
  }

  return (
    <div className={styles.wrap}>
      <div className={styles.row}>
        <input
          ref={inputRef}
          className={styles.field}
          placeholder="Gõ Pinyin (vd: ba3, nihao) hoặc chữ Hán"
          aria-label="Câu trả lời"
          autoComplete="off"
          autoCapitalize="none"
          spellCheck={false}
          value={value}
          onChange={(e) => {
            onChange(e.target.value);
            setActiveIdx(0);
          }}
          onKeyDown={(e) => {
            if (e.nativeEvent.isComposing) return;
            if (candidates.length > 0) {
              if (e.key === " " || e.key === "Tab") {
                e.preventDefault();
                pickCandidate(candidates[safeIdx]);
                return;
              }
              if (e.key === "ArrowRight") {
                e.preventDefault();
                setActiveIdx((safeIdx + 1) % candidates.length);
                return;
              }
              if (e.key === "ArrowLeft") {
                e.preventDefault();
                setActiveIdx(
                  (safeIdx - 1 + candidates.length) % candidates.length,
                );
                return;
              }
              if (e.key === "Enter") {
                e.preventDefault();
                // 1st Enter commits highlighted Hanzi instead of accidentally submitting raw Pinyin.
                pickCandidate(candidates[safeIdx]);
                return;
              }
            } else if (e.key === "Enter") {
              e.preventDefault();
              onEnter?.();
            }
          }}
        />
        <InkInput
          triggerLabel="Viết tay"
          submitLabel="Chèn chữ"
          actionIcon="check"
          onSearch={insertHandwritten}
        />
      </div>

      {candidates.length > 0 ? (
        <div
          className={styles.bar}
          role="listbox"
          aria-label="Gợi ý chữ Hán từ Pinyin"
        >
          <div className={styles.barHead}>
            <span className={styles.bufferTag}>Bộ gõ Pinyin: {buffer}</span>
            <span>Nhấn Space / Enter hoặc bấm chọn chữ Hán</span>
          </div>
          <div className={styles.chips}>
            {candidates.map((cand, idx) => (
              <button
                key={cand.hanzi + "-" + idx}
                type="button"
                role="option"
                aria-selected={idx === safeIdx}
                data-active={idx === safeIdx}
                className={styles.chip}
                lang="zh-Hans"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => pickCandidate(cand)}
              >
                <span className={styles.index}>{idx + 1}</span>
                <span>{cand.hanzi}</span>
              </button>
            ))}
          </div>
        </div>
      ) : buffer ? (
        <p className={styles.hint}>
          Chưa thấy chữ khớp “{buffer}” — thử bỏ dấu thanh, thêm số thanh 1–4
          hoặc bấm <b>Viết tay</b>.
        </p>
      ) : !value.trim() ? (
        <p className={styles.hint}>
          Không cần bàn phím tiếng Trung: gõ Pinyin (vd: <code>ba3</code>,{" "}
          <code>nihao</code>) rồi chọn chữ Hán gợi ý, hoặc bấm <b>Viết tay</b>.
        </p>
      ) : null}
    </div>
  );
}
