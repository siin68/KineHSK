import radicals from "../../generated/radicals.json";
import React from "react";
import { Text, View } from "react-native";
import {
  TONE_COLORS,
  TONE_INFO,
  describeWordRadicals,
  parseToneSyllables,
  splitHighlight,
  type ToneNumber,
} from "../../generated/tones";
import { useApp } from "../state/app-context";
import { Row, T } from "./ui";

export function TonePinyin({
  pinyin,
  size = 16,
  bold = true,
  center = false,
  colored = true,
}: {
  pinyin: string;
  size?: number;
  bold?: boolean;
  center?: boolean;
  colored?: boolean;
}) {
  const { p } = useApp();
  if (!colored) {
    return (
      <T size={size} bold={bold} center={center} color={p.jade}>
        {pinyin}
      </T>
    );
  }
  const palette = TONE_COLORS[p.dark ? "dark" : "light"];
  const tokens = parseToneSyllables(pinyin);
  return (
    <Text
      style={{
        fontSize: size,
        lineHeight: Math.round(size * 1.4),
        fontWeight: bold ? "700" : "400",
        textAlign: center ? "center" : "left",
        color: p.jade,
      }}
    >
      {tokens.map((token, idx) => (
        <Text
          key={idx}
          style={token.tone ? { color: palette[token.tone] } : undefined}
        >
          {token.text}
        </Text>
      ))}
    </Text>
  );
}

export function ToneLegend() {
  const { p } = useApp();
  const palette = TONE_COLORS[p.dark ? "dark" : "light"];
  return (
    <Row wrap style={{ justifyContent: "center", gap: 8 }}>
      {([1, 2, 3, 4, 5] as ToneNumber[]).map((tone) => (
        <T key={tone} size={11} bold color={palette[tone]}>
          {tone === 5
            ? "· nhẹ"
            : `${tone} ${TONE_INFO[tone].mark} ${TONE_INFO[tone].short}`}
        </T>
      ))}
    </Row>
  );
}

export function HighlightedSentence({
  text,
  target,
  size = 18,
  center = false,
}: {
  text: string;
  target: string;
  size?: number;
  center?: boolean;
}) {
  const { p } = useApp();
  const parts = splitHighlight(text, target);
  return (
    <Text
      style={{
        fontSize: size,
        lineHeight: Math.round(size * 1.45),
        fontWeight: "600",
        color: p.ink,
        textAlign: center ? "center" : "left",
      }}
    >
      {parts.map((part, idx) => (
        <Text
          key={idx}
          style={
            part.hit
              ? {
                  color: p.accent,
                  backgroundColor: p.wash,
                  fontWeight: "700",
                }
              : undefined
          }
        >
          {part.text}
        </Text>
      ))}
    </Text>
  );
}

export function RadicalStrip({ word }: { word: string }) {
  const { p } = useApp();
  const items = describeWordRadicals(word, radicals);
  if (!items.length) return null;
  return (
    <Row wrap style={{ justifyContent: "center", gap: 6 }}>
      {items.map((r) => (
        <View
          key={r.char}
          style={{
            flexDirection: "row",
            alignItems: "center",
            gap: 5,
            paddingHorizontal: 10,
            paddingVertical: 5,
            borderRadius: 999,
            backgroundColor: p.bg,
            borderColor: p.line,
            borderWidth: 1,
          }}
        >
          <T bold size={15}>
            {r.char}
          </T>
          <T size={12} color={p.muted}>
            bộ{" "}
            <T bold size={13} color={p.ink}>
              {r.radical}
            </T>
            {r.meaningVi ? ` (${r.meaningVi})` : ""}
          </T>
        </View>
      ))}
    </Row>
  );
}
