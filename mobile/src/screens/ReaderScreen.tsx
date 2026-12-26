import React, { useState } from "react";
import { View } from "react-native";
import { api, HttpError, message } from "../services/api";
import { listen } from "../services/audio";
import { catalog } from "../types/model";
import { useApp } from "../state/app-context";
import { RadicalStrip, TonePinyin } from "../components/tone-text";
import {
  B,
  Card,
  Chips,
  Field,
  Head,
  Page,
  Row,
  Sub,
  T,
  Tap,
} from "../components/ui";

type WordToken = {
  kind: "word";
  text: string;
  traditional: string;
  pinyin: string;
  meaningVi: string;
  level: string | null;
  alternates: { pinyin: string; meaningVi: string }[];
};

type ReaderToken = { kind: "plain"; text: string } | WordToken;

type ReaderAnalysis = {
  tokens: ReaderToken[];
  stats: {
    totalWords: number;
    uniqueWords: number;
    hsk12: number;
    hsk34: number;
    hsk56: number;
    hsk79: number;
    other: number;
  };
};

const SAMPLES = [
  {
    label: "Hội thoại xưởng",
    text: catalog
      .filter((l) => l.track === "factory")
      .slice(0, 2)
      .flatMap((l) => l.examples.slice(0, 2))
      .map((e) => e.text)
      .join(" "),
  },
  {
    label: "Giao tiếp",
    text: catalog
      .filter((l) => l.track === "daily")
      .slice(0, 2)
      .flatMap((l) => l.examples.slice(0, 2))
      .map((e) => e.text)
      .join(" "),
  },
  {
    label: "Văn phòng",
    text: catalog
      .filter((l) => l.track === "office")
      .slice(0, 2)
      .flatMap((l) => l.examples.slice(0, 2))
      .map((e) => e.text)
      .join(" "),
  },
];

export function ReaderScreen() {
  const { p, settings, busy, run, offline, go } = useApp();
  const [text, setText] = useState(SAMPLES[0].text);
  const [analysis, setAnalysis] = useState<ReaderAnalysis | null>(null);
  const [selected, setSelected] = useState<WordToken | null>(null);
  const [showPinyin, setShowPinyin] = useState(true);
  const [showEditor, setShowEditor] = useState(true);
  const [fallbackMsg, setFallbackMsg] = useState("");

  function analyze(source = text) {
    const clean = source.trim();
    if (!clean) return;
    setFallbackMsg("");
    void run(async () => {
      try {
        const res = await api<ReaderAnalysis>("reader/analyze", {
          text: clean,
        });
        setAnalysis(res);
        const first = res.tokens.find((t): t is WordToken => t.kind === "word");
        setSelected(first ?? null);
        setShowEditor(false);
      } catch (e) {
        if (e instanceof HttpError && e.status === 404) {
          setFallbackMsg(
            "Máy chủ web chưa bật API Phòng đọc mới. Bạn có thể mở trên web hoặc cập nhật server.",
          );
          return;
        }
        throw new Error(message(e));
      }
    });
  }

  return (
    <Page>
      {!analysis && (
        <Card style={{ backgroundColor: p.mint, borderColor: p.jade }}>
          <T size={12} bold color={p.jade} style={{ letterSpacing: 1.4 }}>
            PHÒNG ĐỌC THÔNG MINH · 122.597 TỪ CVDICT
          </T>
          <T size={22} bold>
            Dán tin nhắn hoặc đoạn tiếng Trung bất kỳ
          </T>
          <Sub>
            Tự động tách cụm từ, gắn cấp HSK và cho chạm vào từng từ để xem
            Pinyin màu thanh điệu, nghĩa tiếng Việt, bộ thủ và nghe phát âm.
          </Sub>
        </Card>
      )}

      {offline && (
        <Card style={{ backgroundColor: p.sand }}>
          <Sub>
            Phòng Đọc cần kết nối mạng để dùng chỉ mục 122.597 từ trên máy chủ.
          </Sub>
        </Card>
      )}

      {analysis && (
        <Row style={{ justifyContent: "space-between" }}>
          <B
            kind="ghost"
            icon={showEditor ? "chevron-up" : "edit-2"}
            title={showEditor ? "Ẩn ô nhập" : "Dán đoạn khác"}
            on={() => setShowEditor(!showEditor)}
          />
          <B
            kind={showPinyin ? "jade" : "outline"}
            title={showPinyin ? "Pinyin ✓" : "Ẩn Py"}
            on={() => setShowPinyin(!showPinyin)}
          />
        </Row>
      )}

      {showEditor && (
        <>
          <Chips
            items={SAMPLES.map((s) => s.label)}
            active={SAMPLES.find((s) => s.text === text)?.label || ""}
            on={(label) => {
              const hit = SAMPLES.find((s) => s.label === label);
              if (hit) {
                setText(hit.text);
                if (!offline) analyze(hit.text);
              }
            }}
          />

          <Field
            multiline
            value={text}
            onChangeText={setText}
            maxLength={1200}
            placeholder="Dán tin nhắn WeChat, quy trình hoặc đoạn văn tiếng Trung…"
            style={{
              minHeight: 96,
              paddingVertical: 12,
              textAlignVertical: "top",
            }}
          />

          <B
            title={busy ? "Đang tách từ…" : "Phân tích đoạn văn"}
            icon="book-open"
            disabled={busy || offline || !text.trim()}
            on={() => analyze()}
          />
        </>
      )}

      {!!fallbackMsg && (
        <Card style={{ backgroundColor: p.wash }}>
          <Sub>{fallbackMsg}</Sub>
          <B
            kind="outline"
            title="Mở Phòng Đọc trên web"
            on={() =>
              go({ page: "web", id: "/practice/reading", arg: "Đọc hiểu" })
            }
          />
        </Card>
      )}

      {analysis && (
        <>
          <Sub>
            {analysis.stats.uniqueWords} từ riêng biệt · HSK 1–2:{" "}
            {analysis.stats.hsk12} · HSK 3–4: {analysis.stats.hsk34} · HSK 5–6:{" "}
            {analysis.stats.hsk56}. Chạm từ bất kỳ để tra nhanh.
          </Sub>

          <Card style={{ padding: 14 }}>
            <Row wrap style={{ gap: 6, alignItems: "flex-end" }}>
              {analysis.tokens.map((tok, idx) =>
                tok.kind === "plain" ? (
                  <T key={idx} size={18} color={p.muted}>
                    {tok.text}
                  </T>
                ) : (
                  <Tap key={idx} onPress={() => setSelected(tok)}>
                    <View
                      style={{
                        paddingHorizontal: 6,
                        paddingVertical: 4,
                        borderRadius: 10,
                        backgroundColor:
                          selected?.text === tok.text ? p.mint : p.bg,
                        borderWidth: 1,
                        borderColor:
                          selected?.text === tok.text
                            ? p.jade
                            : tok.level === "1" || tok.level === "2"
                              ? p.jade
                              : tok.level === "3" || tok.level === "4"
                                ? p.gold
                                : p.line,
                        alignItems: "center",
                      }}
                    >
                      {showPinyin && !!tok.pinyin && (
                        <TonePinyin pinyin={tok.pinyin} size={11} />
                      )}
                      <T bold size={20}>
                        {tok.text}
                      </T>
                    </View>
                  </Tap>
                ),
              )}
            </Row>
          </Card>

          {selected && (
            <Card style={{ borderColor: p.jade, borderWidth: 1.5, gap: 10 }}>
              <Row wrap style={{ gap: 8 }}>
                <T bold size={28}>
                  {selected.text}
                </T>
                {selected.level && (
                  <T bold size={13} color={p.jade}>
                    HSK {selected.level}
                  </T>
                )}
              </Row>
              <TonePinyin pinyin={selected.pinyin} size={17} />
              <T size={16}>{selected.meaningVi}</T>
              {selected.alternates.length > 0 && (
                <Sub>
                  Âm khác:{" "}
                  {selected.alternates
                    .map((a) => `${a.pinyin} (${a.meaningVi})`)
                    .join(" · ")}
                </Sub>
              )}
              <RadicalStrip word={selected.text} />
              <Row>
                <B
                  flex={1}
                  kind="outline"
                  icon="volume-2"
                  title="Nghe chậm"
                  on={() => listen(selected.text, 0.72)}
                />
                <B
                  flex={1}
                  kind="jade"
                  icon="volume-2"
                  title="Nghe chuẩn"
                  on={() => listen(selected.text, settings?.audioRate)}
                />
              </Row>
            </Card>
          )}
          <Head>Lưu ý</Head>
          <Sub>
            CVDICT · Phong Phan, CC-CEDICT · CC BY-SA 4.0. Đoạn văn bạn dán
            không được lưu trên máy chủ.
          </Sub>
        </>
      )}
    </Page>
  );
}
