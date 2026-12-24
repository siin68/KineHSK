import React, { useMemo, useState } from "react";
import { View } from "react-native";
import {
  CONTRAST_CATEGORIES,
  buildContrastPairs,
  pickContrastRound,
  type ContrastCategory,
  type ContrastPair,
  type ContrastQuestion,
} from "../../generated/contrast";
import { listen } from "../services/audio";
import { catalog } from "../types/model";
import { useApp } from "../state/app-context";
import { TonePinyin } from "../components/tone-text";
import {
  B,
  Bar,
  Card,
  Chips,
  Ear,
  Head,
  Page,
  Row,
  Sub,
  T,
  Tap,
} from "../components/ui";

const ROUND_SIZE = 10;

export function ContrastScreen() {
  const { p, settings, back } = useApp();
  const pairs = useMemo(
    () =>
      buildContrastPairs(
        catalog.flatMap((l) =>
          l.words.map((w) => ({
            simplified: w.simplified,
            pinyin: w.pinyin,
            meaningVi: w.meaningVi,
          })),
        ),
      ),
    [],
  );

  const [category, setCategory] = useState<ContrastCategory | "all">("all");
  const [hidePinyin, setHidePinyin] = useState(false);
  const [queue, setQueue] = useState<ContrastQuestion[] | null>(null);
  const [index, setIndex] = useState(0);
  const [picked, setPicked] = useState<"a" | "b" | null>(null);
  const [firstPassCorrect, setFirstPassCorrect] = useState(0);
  const [initialTotal, setInitialTotal] = useState(0);
  const [mistakes, setMistakes] = useState<ContrastPair[]>([]);

  const categoryLabels = CONTRAST_CATEGORIES.map((c) => c.short);
  const activeLabel =
    CONTRAST_CATEGORIES.find((c) => c.id === category)?.short || "Tổng hợp";

  function start(nextCategory = category) {
    const items = pickContrastRound(pairs, nextCategory, ROUND_SIZE);
    setCategory(nextCategory);
    setQueue(items);
    setInitialTotal(items.length);
    setIndex(0);
    setPicked(null);
    setFirstPassCorrect(0);
    setMistakes([]);
    if (items[0]) {
      const target = items[0].pair[items[0].targetSide];
      listen(target.simplified, settings?.audioRate);
    }
  }

  function choose(side: "a" | "b") {
    if (!queue || picked) return;
    const current = queue[index];
    if (!current) return;
    const ok = side === current.targetSide;
    setPicked(side);
    if (ok) {
      if (!current.retry) setFirstPassCorrect((n) => n + 1);
    } else {
      setMistakes((prev) =>
        prev.some((x) => x.id === current.pair.id)
          ? prev
          : [...prev, current.pair],
      );
      if (!current.retry) {
        setQueue((prev) =>
          prev
            ? [
                ...prev,
                {
                  id: current.id + "-retry-" + prev.length,
                  pair: current.pair,
                  targetSide: current.targetSide === "a" ? "b" : "a",
                  flipped: !current.flipped,
                  retry: true,
                },
              ]
            : prev,
        );
      }
    }
  }

  function next() {
    if (!queue) return;
    const nextIdx = index + 1;
    setPicked(null);
    setIndex(nextIdx);
    const nextQ = queue[nextIdx];
    if (nextQ) {
      listen(nextQ.pair[nextQ.targetSide].simplified, settings?.audioRate);
    }
  }

  const available =
    category === "all"
      ? pairs.length
      : pairs.filter((x) => x.category === category).length;

  // 1. Setup screen
  if (!queue) {
    return (
      <Page>
        <Card style={{ backgroundColor: p.mint, borderColor: p.jade }}>
          <T size={12} color={p.jade} bold style={{ letterSpacing: 1.4 }}>
            LUYỆN TAI CHUYÊN SÂU · DÙNG CẢ NGOẠI TUYẾN
          </T>
          <T size={23} bold>
            Phân biệt âm và thanh dễ nhầm
          </T>
          <Sub>
            Rèn phản xạ nghe giữa các cặp thanh điệu, bật hơi, uốn lưỡi và vần
            gần âm từ {pairs.length} cặp từ thật trong KineHSK.
          </Sub>
        </Card>

        <Head>Chọn nhóm âm</Head>
        <Chips
          items={categoryLabels}
          active={activeLabel}
          on={(label) => {
            const hit = CONTRAST_CATEGORIES.find((c) => c.short === label);
            if (hit) setCategory(hit.id);
          }}
        />
        <Sub>Hiện có {available} cặp phù hợp trong nhóm này.</Sub>

        <B
          kind={hidePinyin ? "soft" : "outline"}
          icon={hidePinyin ? "eye-off" : "eye"}
          title={
            hidePinyin
              ? "Đang ẩn Pinyin khi nghe (Thử thách)"
              : "Đang hiện Pinyin để so sánh dễ hơn"
          }
          on={() => setHidePinyin(!hidePinyin)}
        />

        <B
          title={"Bắt đầu luyện " + Math.min(ROUND_SIZE, available) + " cặp"}
          icon="headphones"
          disabled={available === 0}
          on={() => start(category)}
        />
      </Page>
    );
  }

  // 2. Summary screen
  if (index >= queue.length) {
    return (
      <Page>
        <Card
          style={{
            backgroundColor: mistakes.length === 0 ? p.mint : p.sand,
          }}
        >
          <T
            center
            bold
            size={24}
            color={mistakes.length === 0 ? p.jade : p.gold}
          >
            Hoàn thành lượt luyện
          </T>
          <T center bold size={34}>
            {firstPassCorrect} / {initialTotal}
          </T>
          <Sub center>
            {mistakes.length === 0
              ? "Bạn nghe phân biệt rất chắc! Hãy thử chế độ ẩn Pinyin hoặc nhóm âm khác."
              : "Các cặp từng nhầm đã được lặp lại trong phiên. Nghe so sánh lại hai từ bên dưới."}
          </Sub>
          <B title="Luyện lượt mới" icon="repeat" on={() => start()} />
          <B kind="outline" title="Đổi nhóm âm" on={() => setQueue(null)} />
          <B kind="ghost" title="Quay lại" on={back} />
        </Card>

        {mistakes.length > 0 && (
          <>
            <Head>Cặp cần nghe lại ({mistakes.length})</Head>
            {mistakes.map((pair) => (
              <Card key={pair.id} style={{ gap: 10 }}>
                <T bold color={p.accent} size={13}>
                  {pair.focus}
                </T>
                <Sub>{pair.tip}</Sub>
                <Row>
                  <View style={{ flex: 1 }}>
                    <Row wrap style={{ gap: 6 }}>
                      <T bold size={19}>
                        {pair.a.simplified}
                      </T>
                      <TonePinyin pinyin={pair.a.pinyin} size={15} />
                    </Row>
                    <Sub>{pair.a.meaningVi}</Sub>
                  </View>
                  <Ear text={pair.a.simplified} />
                </Row>
                <Row>
                  <View style={{ flex: 1 }}>
                    <Row wrap style={{ gap: 6 }}>
                      <T bold size={19}>
                        {pair.b.simplified}
                      </T>
                      <TonePinyin pinyin={pair.b.pinyin} size={15} />
                    </Row>
                    <Sub>{pair.b.meaningVi}</Sub>
                  </View>
                  <Ear text={pair.b.simplified} />
                </Row>
              </Card>
            ))}
          </>
        )}
      </Page>
    );
  }

  // 3. Active question
  const current = queue[index];
  const target = current.pair[current.targetSide];
  const sides = current.flipped ? (["b", "a"] as const) : (["a", "b"] as const);

  return (
    <Page>
      <Row style={{ justifyContent: "space-between" }}>
        <T bold color={p.jade}>
          {current.retry
            ? "Ôn lại cặp vừa nhầm"
            : `Câu ${index + 1} / ${queue.length}`}
        </T>
        <Sub>{current.pair.focus}</Sub>
      </Row>
      <Bar value={index / Math.max(1, queue.length)} />

      <Card style={{ gap: 14 }}>
        <T center bold size={19}>
          Nghe và chọn đúng âm bạn vừa nghe
        </T>
        <Row>
          <B
            flex={1}
            kind="jade"
            icon="volume-2"
            title="Nghe mẫu"
            on={() => listen(target.simplified, settings?.audioRate)}
          />
          <B
            kind="outline"
            title="Chậm"
            on={() => listen(target.simplified, 0.72)}
          />
        </Row>
      </Card>

      <Row style={{ alignItems: "stretch" }}>
        {sides.map((side) => {
          const w = current.pair[side];
          const isTarget = side === current.targetSide;
          const border = !picked
            ? p.line
            : isTarget
              ? p.jade
              : picked === side
                ? p.accent
                : p.line;
          const bg = !picked
            ? p.paper
            : isTarget
              ? p.mint
              : picked === side
                ? p.wash
                : p.paper;
          return (
            <Tap
              key={side}
              disabled={picked !== null}
              style={{ flex: 1 }}
              onPress={() => choose(side)}
            >
              <Card
                style={{
                  borderColor: border,
                  borderWidth: 2,
                  backgroundColor: bg,
                  alignItems: "center",
                  paddingVertical: 20,
                  gap: 6,
                }}
              >
                <T bold center size={w.simplified.length > 1 ? 30 : 40}>
                  {w.simplified}
                </T>
                {(!hidePinyin || picked !== null) && (
                  <TonePinyin pinyin={w.pinyin} size={17} center />
                )}
                <Sub center>{w.meaningVi}</Sub>
              </Card>
            </Tap>
          );
        })}
      </Row>

      {picked && (
        <Card
          style={{
            backgroundColor: picked === current.targetSide ? p.mint : p.wash,
            gap: 12,
          }}
        >
          <T
            bold
            size={17}
            color={picked === current.targetSide ? p.jade : p.accent}
          >
            {picked === current.targetSide
              ? "Chính xác!"
              : `Đáp án là ${target.simplified} (${target.pinyin})`}
          </T>
          <T>{current.pair.tip}</T>
          <Sub>Bấm lần lượt hai loa để tai nghe rõ sự khác biệt:</Sub>
          <Row>
            <B
              flex={1}
              kind="outline"
              icon="volume-2"
              title={`${current.pair.a.simplified} (${current.pair.a.pinyin})`}
              on={() => listen(current.pair.a.simplified, settings?.audioRate)}
            />
            <B
              flex={1}
              kind="outline"
              icon="volume-2"
              title={`${current.pair.b.simplified} (${current.pair.b.pinyin})`}
              on={() => listen(current.pair.b.simplified, settings?.audioRate)}
            />
          </Row>
          <B
            title={
              index + 1 === queue.length ? "Xem tổng kết" : "Câu tiếp theo →"
            }
            on={next}
          />
        </Card>
      )}

      <B
        kind="ghost"
        title={hidePinyin ? "Hiện Pinyin" : "Ẩn Pinyin (tăng độ khó)"}
        on={() => setHidePinyin(!hidePinyin)}
      />
    </Page>
  );
}
