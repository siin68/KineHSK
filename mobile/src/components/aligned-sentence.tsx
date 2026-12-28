import React, { useMemo, useState } from "react";
import { Text, View } from "react-native";
import {
  ALIGN_COLORS,
  alignSentence,
  type AlignEntry,
  type AlignedSpan,
} from "../../generated/meaning-align";
import { useApp } from "../state/app-context";
import { TonePinyin } from "./tone-text";
import { T } from "./ui";

export function AlignedSentence({
  text,
  pinyin,
  translationVi,
  entries,
  showPinyin = true,
  showVi = true,
  colorSync = true,
  zhSize = 20,
  pySize = 15,
  viSize = 15,
  interactive = true,
}: {
  text: string;
  pinyin: string;
  translationVi: string;
  entries: readonly AlignEntry[];
  showPinyin?: boolean;
  showVi?: boolean;
  colorSync?: boolean;
  zhSize?: number;
  pySize?: number;
  viSize?: number;
  interactive?: boolean;
}) {
  const { p } = useApp();
  const [selectedPair, setSelectedPair] = useState<number | null>(null);
  const palette = ALIGN_COLORS[p.dark ? "dark" : "light"];

  const aligned = useMemo(
    () => alignSentence(text, pinyin, translationVi, entries),
    [text, pinyin, translationVi, entries],
  );

  const useSync = colorSync && showVi && aligned.pairCount > 0;
  const activeEntry = useMemo(() => {
    if (!useSync || selectedPair === null) return undefined;
    return aligned.hanzi.find((s) => s.pairId === selectedPair)?.entry;
  }, [useSync, selectedPair, aligned.hanzi]);

  const togglePair = (pid: number) => {
    if (!interactive) return;
    setSelectedPair((prev) => (prev === pid ? null : pid));
  };

  const renderSpans = (
    spans: AlignedSpan[],
    baseColor: string,
    boldMatch: boolean,
    underlineMatch = false,
  ) =>
    spans.map((seg, idx) => {
      if (seg.pairId === null) {
        return (
          <Text key={idx} style={{ color: baseColor }}>
            {seg.text}
          </Text>
        );
      }
      const pid = seg.pairId;
      const color = palette[pid % palette.length];
      const active = selectedPair === pid;
      return (
        <Text
          key={idx}
          onPress={interactive ? () => togglePair(pid) : undefined}
          style={{
            color,
            fontWeight: boldMatch || active ? "700" : undefined,
            textDecorationLine: underlineMatch || active ? "underline" : "none",
            backgroundColor: active ? p.wash : undefined,
          }}
        >
          {seg.text}
        </Text>
      );
    });

  if (!useSync) {
    return (
      <View style={{ gap: 4 }}>
        <T size={zhSize} bold>
          {text}
        </T>
        {showPinyin && (
          <TonePinyin pinyin={pinyin} size={pySize} bold={false} />
        )}
        {showVi && (
          <T size={viSize} color={p.muted}>
            {translationVi}
          </T>
        )}
      </View>
    );
  }

  return (
    <View style={{ gap: 4 }}>
      <Text
        style={{
          fontSize: zhSize,
          lineHeight: Math.round(zhSize * 1.4),
          fontWeight: "700",
          color: p.ink,
        }}
      >
        {renderSpans(aligned.hanzi, p.ink, true, false)}
      </Text>
      {showPinyin && (
        <Text
          style={{
            fontSize: pySize,
            lineHeight: Math.round(pySize * 1.4),
            fontWeight: "600",
            color: p.muted,
          }}
        >
          {renderSpans(aligned.pinyin, p.muted, false, false)}
        </Text>
      )}
      {showVi && (
        <Text
          style={{
            fontSize: viSize,
            lineHeight: Math.round(viSize * 1.45),
            color: p.muted,
          }}
        >
          {renderSpans(aligned.vi, p.muted, true, false)}
        </Text>
      )}
      {activeEntry && (
        <View
          style={{
            alignSelf: "flex-start",
            marginTop: 2,
            paddingHorizontal: 10,
            paddingVertical: 4,
            borderRadius: 999,
            backgroundColor: p.bg,
            borderWidth: 1,
            borderColor: p.line,
          }}
        >
          <T size={12} color={p.ink}>
            <T
              size={12}
              bold
              color={palette[(selectedPair ?? 0) % palette.length]}
            >
              {activeEntry.simplified}
            </T>{" "}
            · {activeEntry.pinyin} · {activeEntry.meaningVi}
          </T>
        </View>
      )}
    </View>
  );
}
