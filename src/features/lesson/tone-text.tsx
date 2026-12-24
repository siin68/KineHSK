"use client";

import {
  TONE_INFO,
  parseToneSyllables,
  splitHighlight,
  type ToneNumber,
} from "@/lib/tones";

const TONE_VAR: Record<ToneNumber, string> = {
  1: "var(--tone-1)",
  2: "var(--tone-2)",
  3: "var(--tone-3)",
  4: "var(--tone-4)",
  5: "var(--tone-5)",
};

export function TonePinyin({
  pinyin,
  colored = true,
}: {
  pinyin: string;
  colored?: boolean;
}) {
  if (!colored) return <>{pinyin}</>;
  const tokens = parseToneSyllables(pinyin);
  return (
    <>
      {tokens.map((token, idx) =>
        token.tone ? (
          <span key={idx} style={{ color: TONE_VAR[token.tone] }}>
            {token.text}
          </span>
        ) : (
          <span key={idx}>{token.text}</span>
        ),
      )}
    </>
  );
}

export function ToneLegend({ className }: { className?: string }) {
  return (
    <div
      className={className}
      aria-label="Chú giải màu 4 thanh điệu"
      style={{
        display: "flex",
        flexWrap: "wrap",
        justifyContent: "center",
        gap: "6px 12px",
        fontSize: "0.78rem",
        fontWeight: 600,
      }}
    >
      {([1, 2, 3, 4, 5] as ToneNumber[]).map((tone) => (
        <span key={tone} style={{ color: TONE_VAR[tone] }}>
          {tone === 5
            ? "· nhẹ"
            : `${tone} ${TONE_INFO[tone].mark} ${TONE_INFO[tone].short}`}
        </span>
      ))}
    </div>
  );
}

export function HighlightedSentence({
  text,
  target,
}: {
  text: string;
  target: string;
}) {
  const parts = splitHighlight(text, target);
  return (
    <>
      {parts.map((part, idx) =>
        part.hit ? (
          <mark
            key={idx}
            style={{
              background: "var(--tint)",
              color: "var(--primary)",
              padding: "0 4px",
              borderRadius: "6px",
              fontWeight: 700,
            }}
          >
            {part.text}
          </mark>
        ) : (
          <span key={idx}>{part.text}</span>
        ),
      )}
    </>
  );
}
