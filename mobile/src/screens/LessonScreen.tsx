import React, { useEffect, useMemo, useState } from "react";
import { Pressable, View } from "react-native";
import Icon from "@expo/vector-icons/Feather";
import { api } from "../services/api";
import { listen, silence } from "../services/audio";
import {
  catalog,
  localLesson,
  unifiedStages,
  type Lesson,
  type Sense,
} from "../types/model";
import {
  buildRoadmapModel,
  locateLessonInRoadmap,
} from "../../generated/roadmap-path";
import { useApp, useLoad } from "../state/app-context";
import { WordCard } from "../components/word-card";
import { SwipeCard } from "../components/swipe-card";
import { AutoStroke } from "../components/auto-stroke";
import { AlignedSentence } from "../components/aligned-sentence";
import { collectSentenceEntries } from "../../generated/meaning-align";
import {
  HighlightedSentence,
  RadicalStrip,
  ToneLegend,
  TonePinyin,
} from "../components/tone-text";
import {
  B,
  Bar,
  Bubble,
  Card,
  Chips,
  Ear,
  Head,
  Item,
  Page,
  Row,
  Sub,
  T,
  Tap,
  Wait,
} from "../components/ui";

export function LessonScreen() {
  const {
    route,
    offline,
    p,
    go,
    run,
    saved,
    favorite,
    busy,
    settings,
    stats,
    selectRoadTrack,
  } = useApp();
  const slug = route.id || catalog[0].slug;
  const result = useLoad<Lesson>(
    offline ? "" : "lessons/" + encodeURIComponent(slug),
  );
  const [part, select] = useState("Từ mới");
  // Default to flashcard flip mode: front shows pure Hanzi, tap flips back and forth to Pinyin + meaning.
  const [studyMode, setStudyMode] = useState<"browse" | "test">("test");
  const [round, setRound] = useState<Sense[] | null>(null);
  const [missed, setMissed] = useState<Sense[]>([]);
  const [i, set] = useState(0);
  const [flipped, flip] = useState(false);
  const [reverse, setReverse] = useState(false);
  const [showPinyin, setShowPinyin] = useState(false);
  const [toneColors, setToneColors] = useState(true);
  const [autoPlay, setAutoPlay] = useState(false);
  const [spacedRecall, setSpacedRecall] = useState(true);
  const [showPrefs, setShowPrefs] = useState(false);
  const [showMoreActions, setShowMoreActions] = useState(false);
  const [retriedKeys, setRetriedKeys] = useState<string[]>([]);
  const [testHistory, setTestHistory] = useState<
    {
      index: number;
      round: Sense[] | null;
      missed: Sense[];
      retriedKeys: string[];
    }[]
  >([]);
  const [enrolledMissed, setEnrolledMissed] = useState(false);
  const [subLevel, setSubLevel] = useState<
    "Nghe mù" | "Chỉ chữ" | "+ Pinyin" | "Đầy đủ"
  >("Đầy đủ");
  const [colorSync, setColorSync] = useState(true);
  const [peeked, setPeeked] = useState<Record<number, boolean>>({});

  const local = offline || !!result.error;
  const l =
    local && catalog.some((x) => x.slug === slug)
      ? localLesson(slug)
      : result.data;

  const sentenceEntries = useMemo(() => {
    if (!l) return [];
    const primary = l.senses.map((s) => ({
      simplified: s.word.simplified,
      pinyin: s.pinyin,
      meaningVi: s.meaningVi,
    }));
    const fallback = catalog.flatMap((c) =>
      c.words.map((item) => ({
        simplified: item.simplified,
        pinyin: item.pinyin,
        meaningVi: item.meaningVi,
      })),
    );
    return collectSentenceEntries(l.body.examples, primary, fallback);
  }, [l]);

  const journeyLoc = useMemo(() => {
    const stages = unifiedStages();
    const model = buildRoadmapModel(
      stages.map((st) => ({
        key: st.key,
        title: st.title,
        phase: st.phase,
        track: st.track,
        canAdvance: st.canAdvance,
        items: st.items.map((it) => ({
          slug: it.slug,
          title: it.title,
          wordCount: it.words.length,
        })),
      })),
      {
        doneSlugs: stats?.done ?? [],
        advancedSlugs: stats?.advanced ?? [],
        openAttempt: stats?.open
          ? {
              slug: stats.open.lesson.lessonId,
              id: stats.open.id,
              cursor: stats.open.cursor,
            }
          : null,
      },
    );
    return locateLessonInRoadmap(model, slug);
  }, [slug, stats]);

  const deck = round ?? l?.senses ?? [];
  const w = deck[i];
  const isBrowse = studyMode === "browse";
  const showWord = isBrowse || !reverse || flipped;

  useEffect(() => {
    if (!autoPlay || part !== "Từ mới" || !w || !showWord) return;
    listen(w.word.simplified, settings?.audioRate);
    return () => silence();
  }, [autoPlay, part, w, showWord, settings?.audioRate]);

  if (!l) return <Wait error={result.error} reload={result.reload} />;

  const begin = (mode: string) =>
    run(async () => {
      const { id } = await api<{ id: string }>("attempts", {
        lessonId: l.lessonId,
        mode,
      });
      go({ page: "quiz", id });
    });

  function switchStudyMode(next: "browse" | "test") {
    setStudyMode(next);
    setRound(null);
    setMissed([]);
    setRetriedKeys([]);
    setTestHistory([]);
    set(0);
    flip(false);
    setShowPrefs(false);
    setEnrolledMissed(false);
  }

  function advanceTest(known: boolean) {
    if (!w) return;
    setTestHistory((prev) => [
      ...prev,
      {
        index: i,
        round: round ? [...round] : null,
        missed: [...missed],
        retriedKeys: [...retriedKeys],
      },
    ]);
    if (!known) {
      const key = w.id || w.word.simplified;
      setMissed((prev) =>
        prev.some((x) => (x.id || x.word.simplified) === key)
          ? prev
          : [...prev, w],
      );
      if (spacedRecall && !retriedKeys.includes(key)) {
        setRetriedKeys((prev) => [...prev, key]);
        const currentDeck = [...deck];
        const insertAt = Math.min(currentDeck.length, i + 3);
        currentDeck.splice(insertAt, 0, w);
        setRound(currentDeck);
      }
    }
    flip(false);
    setShowPrefs(false);
    set((idx) => idx + 1);
  }

  const canGoBackTest = testHistory.length > 0 || i > 0;

  function goBackTest() {
    setShowPrefs(false);
    if (testHistory.length > 0) {
      const last = testHistory[testHistory.length - 1];
      setTestHistory((prev) => prev.slice(0, -1));
      setRound(last.round);
      setMissed(last.missed);
      setRetriedKeys(last.retriedKeys);
      set(last.index);
      flip(false);
      return;
    }
    if (i > 0) {
      set(i - 1);
      flip(false);
    }
  }

  function stepBrowse(delta: number) {
    const nextIdx = i + delta;
    if (nextIdx < 0) return;
    setShowPrefs(false);
    set(nextIdx);
  }

  function restart(items: Sense[]) {
    setRound(items);
    setMissed([]);
    setRetriedKeys([]);
    setTestHistory([]);
    set(0);
    flip(false);
    setShowPrefs(false);
    setEnrolledMissed(false);
  }

  const missedIds = [...new Set(missed.map((x) => x.id).filter(Boolean))];
  const cardExample =
    w &&
    (w.examples[0] ??
      l.body.examples.find((ex) => ex.text.includes(w.word.simplified)));

  return (
    <Page>
      {journeyLoc && (
        <Card style={{ padding: 12, gap: 9 }}>
          <Row style={{ justifyContent: "space-between", flexWrap: "wrap" }}>
            <Tap
              onPress={() => {
                selectRoadTrack("all");
                go({ page: "road", id: slug });
              }}
            >
              <Row
                style={{
                  backgroundColor: p.wash,
                  borderRadius: 99,
                  paddingHorizontal: 11,
                  paddingVertical: 5,
                  gap: 6,
                }}
              >
                <Icon name="map" size={13} color={p.accent} />
                <T bold size={12} color={p.accent}>
                  Bản đồ · Chặng {journeyLoc.node.stageNumber}/
                  {journeyLoc.totalStages} · Bài {journeyLoc.node.stepNumber}/
                  {journeyLoc.totalLessons}
                </T>
              </Row>
            </Tap>

            <View
              style={{
                backgroundColor: stats?.done.includes(slug)
                  ? p.mint
                  : stats?.advanced.includes(slug)
                    ? p.sand
                    : p.bg,
                borderRadius: 99,
                paddingHorizontal: 10,
                paddingVertical: 4,
              }}
            >
              <T
                bold
                size={11}
                color={
                  stats?.done.includes(slug)
                    ? p.jade
                    : stats?.advanced.includes(slug)
                      ? p.gold
                      : p.muted
                }
              >
                {stats?.open?.lesson.lessonId === slug
                  ? `Đang làm dở${typeof stats.open.cursor === "number" ? " · Câu " + (stats.open.cursor + 1) : ""}`
                  : stats?.done.includes(slug)
                    ? "✓ Đã hoàn thành"
                    : stats?.advanced.includes(slug)
                      ? "» Đã học vượt"
                      : `Phần ${journeyLoc.chapter.number} · ${journeyLoc.chapter.shortTitle}`}
              </T>
            </View>
          </Row>

          <Row style={{ justifyContent: "space-between", gap: 8 }}>
            {journeyLoc.prevNode ? (
              <Tap
                style={{ flex: 1 }}
                onPress={() =>
                  go({ page: "lesson", id: journeyLoc.prevNode!.slug })
                }
              >
                <Row
                  style={{
                    backgroundColor: p.bg,
                    borderColor: p.line,
                    borderWidth: 1,
                    borderRadius: 11,
                    paddingHorizontal: 9,
                    minHeight: 34,
                    gap: 4,
                  }}
                >
                  <Icon name="chevron-left" size={14} color={p.muted} />
                  <T size={12} bold lines={1} style={{ flex: 1 }}>
                    {journeyLoc.prevNode.title}
                  </T>
                </Row>
              </Tap>
            ) : (
              <View style={{ flex: 1 }} />
            )}
            {journeyLoc.nextNode ? (
              <Tap
                style={{ flex: 1 }}
                onPress={() =>
                  go({ page: "lesson", id: journeyLoc.nextNode!.slug })
                }
              >
                <Row
                  style={{
                    backgroundColor: p.bg,
                    borderColor: p.line,
                    borderWidth: 1,
                    borderRadius: 11,
                    paddingHorizontal: 9,
                    minHeight: 34,
                    gap: 4,
                    justifyContent: "flex-end",
                  }}
                >
                  <T
                    size={12}
                    bold
                    lines={1}
                    style={{ flex: 1, textAlign: "right" }}
                  >
                    {journeyLoc.nextNode.title}
                  </T>
                  <Icon name="chevron-right" size={14} color={p.muted} />
                </Row>
              </Tap>
            ) : (
              <View style={{ flex: 1 }} />
            )}
          </Row>
        </Card>
      )}
      <Head>{l.title}</Head>
      {local && !offline && (
        <Item
          title="Đang xem bộ bài trên máy"
          sub="Kết nối lại để lưu tiến độ"
          icon="refresh-cw"
          on={result.reload}
        />
      )}
      <Chips
        items={["Từ mới", "Danh sách", "Mẫu câu", "Giao tiếp"]}
        active={part}
        on={(val) => {
          if (val === "Giao tiếp") {
            go({ page: "dialogue", id: slug });
            return;
          }
          select(val);
        }}
      />

      {part === "Từ mới" &&
        (w ? (
          <>
            <Row style={{ justifyContent: "space-between" }}>
              <T color={p.jade} bold>
                TỪ {i + 1} / {deck.length}
              </T>
              <Row style={{ gap: 4 }}>
                {!isBrowse && (
                  <B
                    kind="ghost"
                    icon="refresh-cw"
                    title={reverse ? "Nghĩa → Chữ" : "Chữ → Nghĩa"}
                    on={() => {
                      setReverse(!reverse);
                      flip(false);
                    }}
                  />
                )}
                <B
                  kind={isBrowse ? "jade" : "ghost"}
                  icon={isBrowse ? "layers" : "book-open"}
                  title={isBrowse ? "Thẻ lật" : "Xem nhanh"}
                  on={() => switchStudyMode(isBrowse ? "test" : "browse")}
                />
              </Row>
            </Row>
            <Bar value={(i + (isBrowse ? 1 : 0)) / Math.max(1, deck.length)} />

            {isBrowse ? (
              <>
                <SwipeCard
                  enabled
                  cardKey={`browse-${i}-${w.id || w.word.simplified}`}
                  leftTone="neutral"
                  allowRight={i > 0}
                  leftLabel="Từ tiếp →"
                  rightLabel="← Từ trước"
                  onSwipeLeft={() => stepBrowse(1)}
                  onSwipeRight={() => stepBrowse(-1)}
                >
                  <Card
                    style={{
                      minHeight: 428,
                      padding: 16,
                      gap: 8,
                      justifyContent: "space-between",
                    }}
                  >
                    <Row
                      style={{ justifyContent: "space-between", height: 44 }}
                    >
                      <T size={12} bold color={p.accent}>
                        {w.pos || "TỪ MỚI"}
                      </T>
                      <Row style={{ gap: 6 }}>
                        <Ear text={w.word.simplified} />
                        {w.id ? (
                          <Bubble
                            icon="heart"
                            kind={saved.includes(w.id) ? 0 : 3}
                            label={saved.includes(w.id) ? "Bỏ lưu" : "Lưu từ"}
                            on={() => favorite(w.id)}
                          />
                        ) : null}
                        <Bubble
                          icon="sliders"
                          kind={showPrefs ? 1 : 3}
                          label="Tùy chỉnh thẻ"
                          on={() => setShowPrefs(!showPrefs)}
                        />
                      </Row>
                    </Row>

                    <Pressable
                      onPress={() =>
                        listen(w.word.simplified, settings?.audioRate)
                      }
                      style={({ pressed }) => ({
                        height: 122,
                        justifyContent: "center",
                        opacity: pressed ? 0.72 : 1,
                      })}
                    >
                      <View
                        style={{
                          height: 60,
                          justifyContent: "center",
                        }}
                      >
                        <T
                          center
                          bold
                          lines={1}
                          size={w.word.simplified.length > 4 ? 34 : 48}
                        >
                          {w.word.simplified}
                        </T>
                      </View>
                      <View style={{ height: 28, justifyContent: "center" }}>
                        <TonePinyin
                          pinyin={w.pinyin}
                          size={20}
                          center
                          colored={toneColors}
                        />
                      </View>
                      <View style={{ height: 30, justifyContent: "center" }}>
                        <T center bold lines={1} size={18}>
                          {w.meaningVi}
                        </T>
                      </View>
                    </Pressable>

                    <View
                      style={{
                        flex: 1,
                        justifyContent: "center",
                        gap: 8,
                        borderTopWidth: 1,
                        borderTopColor: p.line,
                        paddingTop: 10,
                      }}
                    >
                      {cardExample ? (
                        <Pressable
                          onPress={() =>
                            listen(cardExample.text, settings?.audioRate)
                          }
                          style={({ pressed }) => ({
                            backgroundColor: p.bg,
                            padding: 11,
                            borderRadius: 15,
                            opacity: pressed ? 0.78 : 1,
                          })}
                        >
                          <Row style={{ justifyContent: "space-between" }}>
                            <View style={{ flex: 1, gap: 2 }}>
                              <HighlightedSentence
                                text={cardExample.text}
                                target={w.word.simplified}
                                size={16}
                              />
                              <TonePinyin
                                pinyin={cardExample.pinyin}
                                size={13}
                                bold={false}
                                colored={toneColors}
                              />
                              <T size={13} color={p.muted} lines={2}>
                                {cardExample.translationVi}
                              </T>
                            </View>
                            <Ear text={cardExample.text} />
                          </Row>
                        </Pressable>
                      ) : (
                        <Sub center>
                          Chạm vào chữ Hán để nghe lại phát âm chuẩn.
                        </Sub>
                      )}
                      <RadicalStrip word={w.word.simplified} />
                    </View>

                    {showPrefs && (
                      <View
                        style={{
                          position: "absolute",
                          top: 62,
                          left: 14,
                          right: 14,
                          zIndex: 20,
                          elevation: 6,
                          backgroundColor: p.paper,
                          borderRadius: 16,
                          padding: 12,
                          gap: 10,
                          borderColor: p.line,
                          borderWidth: 1,
                        }}
                      >
                        <Row wrap style={{ justifyContent: "center" }}>
                          <B
                            kind={autoPlay ? "jade" : "outline"}
                            icon="volume-2"
                            title={autoPlay ? "Tự đọc ✓" : "Tắt tự đọc"}
                            on={() => setAutoPlay(!autoPlay)}
                          />
                          <B
                            kind={toneColors ? "jade" : "outline"}
                            title={toneColors ? "Màu 4 thanh ✓" : "Màu 4 thanh"}
                            on={() => setToneColors(!toneColors)}
                          />
                        </Row>
                        {toneColors && <ToneLegend />}
                        <B
                          kind="ghost"
                          title="Đóng tùy chỉnh"
                          on={() => setShowPrefs(false)}
                        />
                      </View>
                    )}
                  </Card>
                </SwipeCard>

                <Row>
                  <B
                    title="Trước"
                    icon="arrow-left"
                    kind="outline"
                    disabled={i === 0}
                    on={() => stepBrowse(-1)}
                  />
                  <B
                    flex={1}
                    title={
                      i === deck.length - 1 ? "Xong từ mới →" : "Từ tiếp →"
                    }
                    on={() => stepBrowse(1)}
                  />
                </Row>
              </>
            ) : (
              <>
                <SwipeCard
                  enabled
                  cardKey={`test-${i}-${w.id || w.word.simplified}`}
                  leftLabel="Cần ôn ↺"
                  rightLabel="Đã nhớ ✓"
                  onSwipeLeft={() => advanceTest(false)}
                  onSwipeRight={() => advanceTest(true)}
                >
                  <Card
                    style={{
                      minHeight: 428,
                      padding: 16,
                      gap: 8,
                      justifyContent: "space-between",
                    }}
                  >
                    <Row
                      style={{ justifyContent: "space-between", height: 44 }}
                    >
                      {flipped ? (
                        <T size={12} bold color={p.accent}>
                          {w.pos || "ĐÁP ÁN"}
                        </T>
                      ) : showWord ? (
                        <B
                          kind="ghost"
                          icon={showPinyin ? "eye-off" : "eye"}
                          title={showPinyin ? "Ẩn Py" : "Hiện Py"}
                          on={() => setShowPinyin(!showPinyin)}
                        />
                      ) : (
                        <T size={12} bold color={p.accent}>
                          NHỚ CHỮ HÁN
                        </T>
                      )}
                      {showWord ? (
                        <Row style={{ gap: 6 }}>
                          <Ear text={w.word.simplified} />
                          {w.id ? (
                            <Bubble
                              icon="heart"
                              kind={saved.includes(w.id) ? 0 : 3}
                              label={saved.includes(w.id) ? "Bỏ lưu" : "Lưu từ"}
                              on={() => favorite(w.id)}
                            />
                          ) : null}
                          <Bubble
                            icon="sliders"
                            kind={showPrefs ? 1 : 3}
                            label="Tùy chỉnh thẻ"
                            on={() => setShowPrefs(!showPrefs)}
                          />
                        </Row>
                      ) : (
                        <View style={{ height: 44 }} />
                      )}
                    </Row>

                    {!flipped ? (
                      <Pressable
                        onPress={() => flip(true)}
                        style={({ pressed }) => ({
                          flex: 1,
                          justifyContent: "space-between",
                          opacity: pressed ? 0.78 : 1,
                        })}
                      >
                        {showWord ? (
                          <>
                            <View
                              style={{
                                height: 50,
                                alignItems: "center",
                                justifyContent: "center",
                                gap: 1,
                              }}
                            >
                              <T
                                center
                                bold
                                lines={1}
                                size={w.word.simplified.length > 4 ? 22 : 26}
                              >
                                {w.word.simplified}
                              </T>
                              {showPinyin ? (
                                <TonePinyin
                                  pinyin={w.pinyin}
                                  size={14}
                                  center
                                  colored={toneColors}
                                />
                              ) : null}
                            </View>
                            <View
                              style={{
                                flex: 1,
                                alignItems: "center",
                                justifyContent: "center",
                                gap: 8,
                                borderTopWidth: 1,
                                borderTopColor: p.line,
                                paddingTop: 10,
                              }}
                            >
                              <AutoStroke
                                key={w.id || w.word.simplified}
                                word={w.word.simplified}
                                size={228}
                              />
                              <Sub center>
                                Chạm thẻ để lật xem Pinyin & nghĩa
                              </Sub>
                            </View>
                          </>
                        ) : (
                          <>
                            <View
                              style={{ height: 122, justifyContent: "center" }}
                            >
                              <T center bold lines={2} size={22}>
                                {w.meaningVi}
                              </T>
                            </View>
                            <View
                              style={{
                                flex: 1,
                                justifyContent: "center",
                                borderTopWidth: 1,
                                borderTopColor: p.line,
                                paddingTop: 10,
                              }}
                            >
                              <Sub center>
                                Chạm thẻ để lật xem chữ Hán & Pinyin
                              </Sub>
                            </View>
                          </>
                        )}
                      </Pressable>
                    ) : (
                      <>
                        <Pressable
                          onPress={() => flip((f) => !f)}
                          style={({ pressed }) => ({
                            height: 122,
                            justifyContent: "center",
                            opacity: pressed ? 0.72 : 1,
                          })}
                        >
                          <View
                            style={{ height: 60, justifyContent: "center" }}
                          >
                            <T
                              center
                              bold
                              lines={1}
                              size={w.word.simplified.length > 4 ? 34 : 48}
                            >
                              {w.word.simplified}
                            </T>
                          </View>
                          <View
                            style={{ height: 28, justifyContent: "center" }}
                          >
                            <TonePinyin
                              pinyin={w.pinyin}
                              size={20}
                              center
                              colored={toneColors}
                            />
                          </View>
                          <View
                            style={{ height: 30, justifyContent: "center" }}
                          >
                            <T center bold lines={1} size={18}>
                              {w.meaningVi}
                            </T>
                          </View>
                        </Pressable>

                        <Pressable
                          onPress={() => flip(false)}
                          style={{
                            flex: 1,
                            justifyContent: "center",
                            gap: 8,
                            borderTopWidth: 1,
                            borderTopColor: p.line,
                            paddingTop: 10,
                          }}
                        >
                          {cardExample && (
                            <Pressable
                              onPress={() =>
                                listen(cardExample.text, settings?.audioRate)
                              }
                              style={({ pressed }) => ({
                                backgroundColor: p.bg,
                                padding: 11,
                                borderRadius: 15,
                                opacity: pressed ? 0.78 : 1,
                              })}
                            >
                              <Row style={{ justifyContent: "space-between" }}>
                                <View style={{ flex: 1, gap: 2 }}>
                                  <HighlightedSentence
                                    text={cardExample.text}
                                    target={w.word.simplified}
                                    size={16}
                                  />
                                  <TonePinyin
                                    pinyin={cardExample.pinyin}
                                    size={13}
                                    bold={false}
                                    colored={toneColors}
                                  />
                                  <T size={13} color={p.muted} lines={2}>
                                    {cardExample.translationVi}
                                  </T>
                                </View>
                                <Ear text={cardExample.text} />
                              </Row>
                            </Pressable>
                          )}
                          <RadicalStrip word={w.word.simplified} />
                        </Pressable>
                      </>
                    )}

                    {showPrefs && showWord && (
                      <View
                        style={{
                          position: "absolute",
                          top: 62,
                          left: 14,
                          right: 14,
                          zIndex: 20,
                          elevation: 6,
                          backgroundColor: p.paper,
                          borderRadius: 16,
                          padding: 12,
                          gap: 10,
                          borderColor: p.line,
                          borderWidth: 1,
                        }}
                      >
                        <Row wrap style={{ justifyContent: "center" }}>
                          <B
                            kind={toneColors ? "jade" : "outline"}
                            title="Màu thanh"
                            on={() => setToneColors(!toneColors)}
                          />
                          <B
                            kind={autoPlay ? "jade" : "outline"}
                            icon="volume-2"
                            title={autoPlay ? "Tự đọc ✓" : "Tự đọc"}
                            on={() => setAutoPlay(!autoPlay)}
                          />
                          <B
                            kind={spacedRecall ? "jade" : "outline"}
                            icon="rotate-ccw"
                            title={spacedRecall ? "Nhắc sớm ✓" : "Nhắc sớm"}
                            on={() => setSpacedRecall(!spacedRecall)}
                          />
                        </Row>
                        {toneColors && <ToneLegend />}
                        <B
                          kind="ghost"
                          title="Đóng tùy chỉnh"
                          on={() => setShowPrefs(false)}
                        />
                      </View>
                    )}
                  </Card>
                </SwipeCard>

                <Row style={{ gap: 8 }}>
                  <B
                    title=""
                    label="Quay lại từ trước"
                    icon="arrow-left"
                    disabled={!canGoBackTest}
                    kind="outline"
                    on={goBackTest}
                  />
                  <B
                    flex={1}
                    title="Cần ôn"
                    icon="rotate-ccw"
                    kind="outline"
                    on={() => advanceTest(false)}
                  />
                  <B
                    flex={1}
                    title="Đã nhớ"
                    icon="check"
                    on={() => advanceTest(true)}
                  />
                </Row>
              </>
            )}
          </>
        ) : (
          <Card
            style={{
              backgroundColor: !isBrowse && missed.length ? p.sand : p.mint,
            }}
          >
            <T
              center
              bold
              size={22}
              color={!isBrowse && missed.length ? p.gold : p.jade}
            >
              {isBrowse
                ? `Đã xem hết ${deck.length} từ mới!`
                : `Bạn tự nhớ được ${deck.length - missed.length}/${deck.length} từ`}
            </T>
            <Sub center>
              {isBrowse
                ? "Chuyển ngay sang luyện giao tiếp thực tế hoặc làm bài tập để nhớ sâu."
                : missed.length
                  ? "Hãy ôn lại ngay các từ chưa nhớ để ghim vào trí nhớ dài hạn."
                  : "Tuyệt vời! Bạn sẵn sàng dùng các từ này vào hội thoại và bài tập."}
            </Sub>
            {!isBrowse && missed.length > 0 && (
              <>
                <Row wrap style={{ justifyContent: "center" }}>
                  {missed.map((m, idx) => (
                    <View
                      key={m.id || idx}
                      style={{
                        paddingHorizontal: 12,
                        paddingVertical: 6,
                        borderRadius: 999,
                        backgroundColor: p.paper,
                        borderColor: p.line,
                        borderWidth: 1,
                      }}
                    >
                      <T bold size={16}>
                        {m.word.simplified}
                      </T>
                    </View>
                  ))}
                </Row>
                <B
                  title={"Ôn lại " + missed.length + " từ chưa nhớ"}
                  icon="repeat"
                  on={() => restart(missed)}
                />
                {!local && missedIds.length > 0 && (
                  <B
                    kind="jade"
                    icon="layers"
                    disabled={enrolledMissed || busy}
                    title={
                      enrolledMissed
                        ? "Đã thêm vào lịch ôn FSRS"
                        : "Thêm " + missedIds.length + " từ vào lịch ôn"
                    }
                    on={() =>
                      run(async () => {
                        await api("me/notebooks", {
                          action: "enroll",
                          ids: missedIds,
                        });
                        setEnrolledMissed(true);
                      })
                    }
                  />
                )}
              </>
            )}
            <B
              title="Bước 2: Xem mẫu câu & hội thoại"
              icon="book-open"
              on={() => select("Mẫu câu")}
            />
            {!local && (
              <B
                kind="jade"
                icon="edit"
                disabled={busy}
                title="Bước 3: Làm bài tập kiểm tra"
                on={() => begin("lesson")}
              />
            )}
            <B
              kind="outline"
              icon="message-circle"
              title="Luyện giao tiếp bài này"
              on={() => go({ page: "dialogue", id: slug })}
            />
            {isBrowse && (
              <B
                kind="outline"
                icon="eye-off"
                title="Tự kiểm tra ẩn nghĩa"
                on={() => switchStudyMode("test")}
              />
            )}
            <B
              kind="outline"
              icon="arrow-left"
              title="Quay lại từ vừa xem"
              on={() => {
                if (isBrowse) {
                  set(Math.max(0, deck.length - 1));
                } else {
                  goBackTest();
                }
              }}
            />
            <B
              kind="ghost"
              icon="rotate-ccw"
              title="Xem lại từ đầu"
              on={() => restart(l.senses)}
            />
          </Card>
        ))}

      {part === "Danh sách" && (
        <>
          <Sub>Chạm vào từ để nghe phát âm, xem ví dụ và bộ thủ.</Sub>
          {l.senses.map((s, j) => (
            <WordCard key={s.id || j} w={s} />
          ))}
        </>
      )}

      {part === "Mẫu câu" && (
        <>
          <Card style={{ backgroundColor: p.mint }}>
            <T bold color={p.jade}>
              Cấu trúc cần nhớ
            </T>
            <T>{l.body.grammar}</T>
          </Card>
          <Chips
            items={["Nghe mù", "Chỉ chữ", "+ Pinyin", "Đầy đủ"]}
            active={subLevel}
            on={(val) => {
              setSubLevel(val as "Nghe mù" | "Chỉ chữ" | "+ Pinyin" | "Đầy đủ");
              setPeeked({});
            }}
          />
          <Row style={{ justifyContent: "space-between" }}>
            <Sub>
              {colorSync
                ? "Chạm từ có màu để xem nghĩa ghép."
                : "Đang dùng màu thanh điệu Pinyin."}
            </Sub>
            <Tap onPress={() => setColorSync(!colorSync)}>
              <View
                style={{
                  paddingHorizontal: 11,
                  paddingVertical: 5,
                  borderRadius: 999,
                  backgroundColor: colorSync ? p.mint : p.paper,
                  borderColor: colorSync ? p.jade : p.line,
                  borderWidth: 1,
                }}
              >
                <T size={12} bold color={colorSync ? p.jade : p.muted}>
                  Khớp màu
                </T>
              </View>
            </Tap>
          </Row>
          {subLevel === "Nghe mù" && (
            <Sub>
              Chế độ Nghe mù: bấm Nghe trước rồi chạm vào khung câu để hé xem
              đáp án.
            </Sub>
          )}
          {l.body.examples.map((x, j) => {
            const blind = subLevel === "Nghe mù" && !peeked[j];
            const showPy =
              subLevel === "+ Pinyin" || subLevel === "Đầy đủ" || !!peeked[j];
            const showVi = subLevel === "Đầy đủ" || !!peeked[j];
            return (
              <Card key={j} style={{ gap: 8 }}>
                {blind ? (
                  <Tap
                    onPress={() =>
                      setPeeked((prev) => ({ ...prev, [j]: true }))
                    }
                  >
                    <View
                      style={{
                        padding: 14,
                        borderRadius: 14,
                        backgroundColor: p.bg,
                        borderColor: p.line,
                        borderWidth: 1,
                      }}
                    >
                      <T center bold color={p.accent}>
                        Đang ẩn chữ câu {j + 1} · Chạm để hé xem
                      </T>
                    </View>
                  </Tap>
                ) : (
                  <AlignedSentence
                    text={x.text}
                    pinyin={x.pinyin}
                    translationVi={x.translationVi}
                    entries={sentenceEntries}
                    showPinyin={showPy}
                    showVi={showVi}
                    colorSync={colorSync}
                  />
                )}
                <Row>
                  <B
                    flex={1}
                    kind="jade"
                    icon="volume-2"
                    title="Nghe mẫu"
                    on={() => listen(x.text, settings?.audioRate)}
                  />
                  <B
                    kind="outline"
                    title="Chậm"
                    on={() => listen(x.text, 0.72)}
                  />
                </Row>
              </Card>
            );
          })}
          <B
            kind="ghost"
            icon="radio"
            title="Nghe rảnh tay & Nhại theo bài này"
            on={() => go({ page: "shadowing", id: slug })}
          />
        </>
      )}

      {!local && (
        <>
          <B
            title="Làm bài tập"
            icon="edit"
            disabled={busy}
            on={() => begin("lesson")}
          />
          <B
            kind="ghost"
            icon={showMoreActions ? "chevron-up" : "chevron-down"}
            title={
              showMoreActions
                ? "Ẩn chế độ luyện thêm"
                : "Luyện thêm bài này (Giao tiếp, Nghe, Đọc, Vượt)"
            }
            on={() => setShowMoreActions(!showMoreActions)}
          />
          {showMoreActions && (
            <>
              <Item
                title="Luyện giao tiếp bài này"
                icon="message-circle"
                sub="Đóng vai hội thoại & phản xạ nói theo tình huống"
                kind={1}
                on={() => go({ page: "dialogue", id: slug })}
              />
              <Row>
                <B
                  flex={1}
                  title="Luyện nghe"
                  kind="jade"
                  icon="headphones"
                  on={() => begin("listen")}
                />
                <B
                  flex={1}
                  title="Đọc hiểu"
                  kind="outline"
                  icon="book-open"
                  on={() => begin("read")}
                />
              </Row>
              <Item
                title="Nghe rảnh tay & Nhại theo"
                icon="radio"
                sub="Tự phát chậm → nghỉ nhại → phát chuẩn"
                kind={2}
                on={() => go({ page: "shadowing", id: slug })}
              />
              <Item
                title="Nhớ từ, nói câu (Chấm mic Web)"
                icon="mic"
                sub="Điền từ, thu âm và chấm phát âm cục bộ"
                kind={1}
                on={() =>
                  go({
                    page: "web",
                    id: "/memory/" + slug,
                    arg: "Nhớ từ, nói câu",
                  })
                }
              />
              <Item
                title="Kiểm tra học vượt"
                icon="fast-forward"
                sub="Vượt qua cấp hiện tại bằng bài kiểm tra nhanh"
                on={() => go({ page: "advance", id: slug })}
              />
            </>
          )}
        </>
      )}
    </Page>
  );
}
