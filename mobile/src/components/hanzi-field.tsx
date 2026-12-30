import imeLexicon from "../../generated/ime-lexicon.json";
import React, { useMemo, useState } from "react";
import { ScrollView, View } from "react-native";
import {
  applyImeCandidate,
  buildImeIndex,
  lookupImeCandidates,
  splitPinyinBuffer,
  type ImeCandidate,
} from "../../generated/pinyin-ime";
import { useApp } from "../state/app-context";
import { InkModal } from "./ink-modal";
import { B, Field, Row, Sub, T, Tap } from "./ui";

const IME_INDEX = buildImeIndex(imeLexicon as Record<string, string>);

export function HanziField({
  value,
  onChangeText,
  onSubmit,
  disabled,
}: {
  value: string;
  onChangeText: (next: string) => void;
  onSubmit: () => void;
  disabled?: boolean;
}) {
  const { p } = useApp();
  const [inkOpen, setInkOpen] = useState(false);

  const { buffer } = useMemo(() => splitPinyinBuffer(value), [value]);
  const candidates = useMemo(
    () => (buffer ? lookupImeCandidates(IME_INDEX, buffer, 10) : []),
    [buffer],
  );

  function pickCandidate(cand: ImeCandidate) {
    onChangeText(applyImeCandidate(value, cand));
  }

  return (
    <View style={{ gap: 8 }}>
      <Row style={{ gap: 8 }}>
        <View style={{ flex: 1 }}>
          <Field
            value={value}
            onChangeText={onChangeText}
            placeholder="Gõ Pinyin (vd: ba3, nihao) hoặc chữ Hán"
            maxLength={300}
            returnKeyType="send"
            onSubmitEditing={() => {
              if (disabled) return;
              if (candidates.length > 0) {
                pickCandidate(candidates[0]);
              } else if (value.trim()) {
                onSubmit();
              }
            }}
          />
        </View>
        <B
          kind="outline"
          icon="edit-3"
          title="Viết tay"
          on={() => setInkOpen(true)}
        />
      </Row>

      {candidates.length > 0 ? (
        <View
          style={{
            backgroundColor: p.paper,
            borderColor: p.line,
            borderWidth: 1,
            borderRadius: 14,
            padding: 10,
            gap: 8,
          }}
        >
          <Row style={{ justifyContent: "space-between" }}>
            <T size={12} bold color={p.accent}>
              Bộ gõ Pinyin: {buffer}
            </T>
            <T size={12} color={p.muted}>
              Chạm chọn chữ Hán
            </T>
          </Row>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            keyboardShouldPersistTaps="always"
            contentContainerStyle={{ gap: 8 }}
          >
            {candidates.map((cand, idx) => (
              <Tap
                key={cand.hanzi + "-" + idx}
                onPress={() => pickCandidate(cand)}
              >
                <View
                  style={{
                    minWidth: 46,
                    height: 44,
                    paddingHorizontal: 12,
                    borderRadius: 12,
                    backgroundColor: idx === 0 ? p.wash : p.bg,
                    borderColor: idx === 0 ? p.accent : p.line,
                    borderWidth: 1.2,
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  <T bold size={21} color={idx === 0 ? p.accent : p.ink}>
                    {cand.hanzi}
                  </T>
                </View>
              </Tap>
            ))}
          </ScrollView>
        </View>
      ) : buffer ? (
        <Sub>
          Chưa thấy chữ khớp “{buffer}” — thử bỏ dấu thanh, thêm số thanh 1–4
          hoặc bấm Viết tay.
        </Sub>
      ) : !value.trim() ? (
        <Sub>
          Không cần bàn phím tiếng Trung: gõ Pinyin (vd: ba3, nihao) rồi chạm
          chữ Hán gợi ý, hoặc bấm Viết tay.
        </Sub>
      ) : null}

      {inkOpen && (
        <InkModal
          close={() => setInkOpen(false)}
          choose={(word) => {
            const { committed } = splitPinyinBuffer(value);
            onChangeText((buffer ? committed : value) + word);
            setInkOpen(false);
          }}
        />
      )}
    </View>
  );
}
