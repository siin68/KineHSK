import speakingData from "../../generated/speaking.json";
import React, { useEffect, useMemo, useRef, useState } from "react";
import { type ScrollView, View } from "react-native";
import Icon from "@expo/vector-icons/Feather";
import {
  DIALOGUE_TRACKS,
  buildResponseChoices,
  filterByTrack,
  type DialogueScenario,
  type SpeakingSituation,
} from "../../generated/dialogue";
import { listen, silence } from "../services/audio";
import { catalog, tracks } from "../types/model";
import { useApp } from "../state/app-context";
import { TonePinyin } from "../components/tone-text";
import { AlignedSentence } from "../components/aligned-sentence";
import { collectSentenceEntries } from "../../generated/meaning-align";
import { SwipeCard } from "../components/swipe-card";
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

type RawPrompt = {
  term: string;
  task: string;
  frame: string;
  pinyin: string;
  tip: string;
};

export function DialogueScreen() {
  const { p, route, settings, go, offline } = useApp();
  const [mode, setMode] = useState<"chat" | "situations">("chat");
  const [track, setTrack] = useState("all");

  const allCourseWords = useMemo(
    () =>
      catalog.flatMap((l) =>
        l.words.map((w) => ({
          simplified: w.simplified,
          pinyin: w.pinyin,
          meaningVi: w.meaningVi,
        })),
      ),
    [],
  );

  const scenarios = useMemo<DialogueScenario[]>(
    () =>
      catalog
        .filter((l) => l.examples.length >= 2)
        .map((l) => ({
          slug: l.slug,
          title: l.title,
          track: l.track,
          objective: l.objective,
          lines: l.examples.slice(0, 4),
        })),
    [],
  );

  const allLines = useMemo(
    () =>
      scenarios.flatMap((s) =>
        s.lines.map((line) => ({ ...line, track: s.track })),
      ),
    [scenarios],
  );

  const situations = useMemo<SpeakingSituation[]>(() => {
    const map = speakingData as Record<string, RawPrompt[]>;
    const out: SpeakingSituation[] = [];
    for (const l of catalog) {
      const list = map[l.slug] || [];
      for (const item of list) {
        const sample = l.examples.find((e) => e.text.includes(item.term));
        out.push({
          slug: l.slug,
          lessonTitle: l.title,
          track: l.track,
          ...item,
          sample,
        });
      }
    }
    return out;
  }, []);

  const initialScenario = route.id
    ? scenarios.find((s) => s.slug === route.id) || null
    : null;

  const [activeSlug, setActiveSlug] = useState<string | null>(
    initialScenario?.slug ?? null,
  );
  // Role 0 = A (speaks turns 0, 2), Role 1 = B (speaks turns 1, 3; partner speaks first).
  const [myRole, setMyRole] = useState<0 | 1>(1);
  // How many messages are already revealed in the chat log.
  const [shown, setShown] = useState(1);
  const [showPinyin, setShowPinyin] = useState(settings?.showPinyin ?? true);
  const [showVi, setShowVi] = useState(true);
  const [replyMode, setReplyMode] = useState<"speak" | "pick">("speak");
  const [hintOpen, setHintOpen] = useState(false);
  const [wrongPick, setWrongPick] = useState<string | null>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const fallbackRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const scrollRef = useRef<ScrollView | null>(null);
  const initialPlayedRef = useRef(false);

  // Situational reflex state
  const [sitIndex, setSitIndex] = useState(0);
  const [sitRevealed, setSitRevealed] = useState(false);

  const filteredScenarios = useMemo(
    () => filterByTrack(scenarios, track),
    [scenarios, track],
  );
  const filteredSituations = useMemo(
    () => filterByTrack(situations, track),
    [situations, track],
  );

  const scenario = activeSlug
    ? (scenarios.find((s) => s.slug === activeSlug) ?? null)
    : null;

  const clearTimer = () => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    if (fallbackRef.current) {
      clearTimeout(fallbackRef.current);
      fallbackRef.current = null;
    }
  };

  useEffect(() => {
    return () => {
      clearTimer();
      silence();
    };
  }, []);

  // Auto-play partner's opening line when jumping straight from a lesson into DialogueScreen.
  useEffect(() => {
    if (initialPlayedRef.current) return;
    if (initialScenario?.lines[0] && myRole === 1) {
      initialPlayedRef.current = true;
      listen(initialScenario.lines[0].text, settings?.audioRate);
    }
  }, [initialScenario, myRole, settings?.audioRate]);

  // Smoothly keep latest chat bubble / completion card in view.
  useEffect(() => {
    if (mode !== "chat" || !activeSlug || shown <= 1) return;
    const t = setTimeout(() => {
      scrollRef.current?.scrollToEnd({ animated: true });
    }, 80);
    return () => clearTimeout(t);
  }, [mode, activeSlug, shown]);

  function startScenario(slug: string, role: 0 | 1 = 1) {
    clearTimer();
    silence();
    const target = scenarios.find((s) => s.slug === slug);
    setActiveSlug(slug);
    setMyRole(role);
    setHintOpen(false);
    setWrongPick(null);
    // If partner goes first (myRole === 1), reveal turn 0 immediately and auto-play it.
    if (role === 1 && target?.lines[0]) {
      setShown(1);
      listen(target.lines[0].text, settings?.audioRate);
    } else {
      setShown(0);
    }
  }

  function advanceAfterMyReply(currentLineIdx: number) {
    if (!scenario) return;
    clearTimer();
    const afterMine = currentLineIdx + 1;
    const myLine = scenario.lines[currentLineIdx];
    setShown(afterMine);
    setHintOpen(false);
    setWrongPick(null);

    const hasPartnerNext =
      afterMine < scenario.lines.length && afterMine % 2 !== myRole;
    if (!hasPartnerNext) {
      listen(myLine.text, settings?.audioRate);
      return;
    }

    let partnerTriggered = false;
    const triggerPartner = () => {
      if (partnerTriggered) return;
      partnerTriggered = true;
      clearTimer();
      timerRef.current = setTimeout(() => {
        timerRef.current = null;
        setShown(afterMine + 1);
        listen(scenario.lines[afterMine].text, settings?.audioRate);
      }, 320);
    };

    // Wait for learner's line to finish cleanly before partner responds (with safe fallback timeout).
    listen(myLine.text, settings?.audioRate, triggerPartner);
    fallbackRef.current = setTimeout(
      triggerPartner,
      Math.max(1800, myLine.text.length * 380),
    );
  }

  const trackLabels = DIALOGUE_TRACKS.map(([, label]) => label);
  const activeTrackLabel =
    DIALOGUE_TRACKS.find(([k]) => k === track)?.[1] ?? "Tất cả";

  const onSelectTrack = (label: string) => {
    const hit = DIALOGUE_TRACKS.find(([, l]) => l === label);
    if (hit) {
      setTrack(hit[0]);
      setSitIndex(0);
      setSitRevealed(false);
    }
  };

  // Active Chat Roleplay view
  if (mode === "chat" && scenario) {
    const finished = shown >= scenario.lines.length;
    const currentTurn = !finished ? shown : -1;
    const isMyTurn = currentTurn >= 0 && currentTurn % 2 === myRole;
    const targetLine = isMyTurn ? scenario.lines[currentTurn] : null;
    const choices = targetLine
      ? buildResponseChoices(
          allLines,
          { ...targetLine, track: scenario.track },
          3,
        )
      : [];
    const currentScenarioIdx = filteredScenarios.findIndex(
      (s) => s.slug === scenario.slug,
    );
    const nextScenario =
      filteredScenarios.length > 1
        ? filteredScenarios[
            (currentScenarioIdx + 1 + filteredScenarios.length) %
              filteredScenarios.length
          ]
        : null;

    return (
      <Page scrollRef={scrollRef}>
        <Row style={{ justifyContent: "space-between" }}>
          <View style={{ flex: 1 }}>
            <T size={12} bold color={p.jade}>
              ĐÓNG VAI · {tracks[scenario.track] || scenario.track}
            </T>
            <T bold size={20}>
              {scenario.title}
            </T>
          </View>
          <B
            kind="ghost"
            title="Đổi bài"
            on={() => {
              clearTimer();
              silence();
              setActiveSlug(null);
            }}
          />
        </Row>

        <Bar value={shown / Math.max(1, scenario.lines.length)} />

        <Row style={{ gap: 8 }}>
          <B
            flex={1}
            kind="outline"
            icon="refresh-cw"
            title={myRole === 1 ? "Vai B (Đáp)" : "Vai A (Mở)"}
            on={() => startScenario(scenario.slug, myRole === 1 ? 0 : 1)}
          />
          <B
            flex={1}
            kind={replyMode === "pick" ? "jade" : "outline"}
            icon={replyMode === "pick" ? "message-square" : "mic"}
            title={replyMode === "pick" ? "Chọn đáp án" : "Tự nói"}
            on={() => {
              setReplyMode(replyMode === "speak" ? "pick" : "speak");
              setWrongPick(null);
            }}
          />
        </Row>

        <Row style={{ justifyContent: "space-between", gap: 8 }}>
          <Row style={{ gap: 6 }}>
            {[
              ["Pinyin", showPinyin, () => setShowPinyin(!showPinyin)],
              ["Dịch", showVi, () => setShowVi(!showVi)],
            ].map(([label, active, toggle]) => (
              <Tap key={label as string} onPress={toggle as () => void}>
                <View
                  style={{
                    paddingHorizontal: 12,
                    paddingVertical: 6,
                    borderRadius: 999,
                    backgroundColor: active ? p.mint : p.paper,
                    borderColor: active ? p.jade : p.line,
                    borderWidth: 1,
                  }}
                >
                  <T size={12} bold color={active ? p.jade : p.muted}>
                    {label as string}
                  </T>
                </View>
              </Tap>
            ))}
          </Row>
          <Sub>
            {Math.min(shown, scenario.lines.length)}/{scenario.lines.length}{" "}
            lượt
          </Sub>
        </Row>

        {/* Chat history bubbles */}
        <View style={{ gap: 10 }}>
          {scenario.lines.slice(0, shown).map((line, idx) => {
            const mine = idx % 2 === myRole;
            const lessonMeta = catalog.find((l) => l.slug === scenario.slug);
            const entries = collectSentenceEntries(
              [line],
              lessonMeta
                ? lessonMeta.words.map((w) => ({
                    simplified: w.simplified,
                    pinyin: w.pinyin,
                    meaningVi: w.meaningVi,
                  }))
                : [],
              allCourseWords,
            );
            return (
              <Tap
                key={idx}
                onPress={() => listen(line.text, settings?.audioRate)}
              >
                <View
                  style={{
                    alignSelf: mine ? "flex-end" : "flex-start",
                    maxWidth: "88%",
                    backgroundColor: mine ? p.mint : p.paper,
                    borderColor: mine ? p.jade : p.line,
                    borderWidth: 1,
                    borderRadius: 18,
                    padding: 14,
                    gap: 4,
                  }}
                >
                  <Row style={{ justifyContent: "space-between", gap: 8 }}>
                    <T size={11} bold color={mine ? p.jade : p.muted}>
                      {mine ? "BẠN" : "ĐỐI PHƯƠNG"}
                    </T>
                    <Icon
                      name="volume-2"
                      size={15}
                      color={mine ? p.jade : p.accent}
                    />
                  </Row>
                  <AlignedSentence
                    text={line.text}
                    pinyin={line.pinyin}
                    translationVi={line.translationVi}
                    entries={entries}
                    showPinyin={showPinyin}
                    showVi={showVi}
                    zhSize={19}
                    pySize={14}
                    viSize={14}
                    interactive={false}
                  />
                </View>
              </Tap>
            );
          })}
        </View>

        {/* Learner's active turn */}
        {isMyTurn && targetLine && (
          <Card style={{ borderColor: p.accent, borderWidth: 1.5, gap: 12 }}>
            <T size={12} bold color={p.accent}>
              ĐẾN LƯỢT BẠN ĐÁP LỜI · LƯỢT {currentTurn + 1}/
              {scenario.lines.length}
            </T>
            <T bold size={19}>
              “{targetLine.translationVi}”
            </T>

            {replyMode === "speak" ? (
              <>
                {hintOpen ? (
                  <View
                    style={{
                      padding: 12,
                      borderRadius: 14,
                      backgroundColor: p.bg,
                      gap: 4,
                    }}
                  >
                    <TonePinyin pinyin={targetLine.pinyin} size={17} />
                    <Sub>Chữ Hán: {targetLine.text}</Sub>
                  </View>
                ) : (
                  <B
                    kind="ghost"
                    icon="help-circle"
                    title="Gợi ý cách nói"
                    on={() => setHintOpen(true)}
                  />
                )}
                <B
                  title="Tôi đã nói · Nghe đối chiếu"
                  icon="volume-2"
                  on={() => advanceAfterMyReply(currentTurn)}
                />
              </>
            ) : (
              <>
                <Sub>Chọn câu tiếng Trung đúng với ý trên:</Sub>
                {choices.map((c, idx) => {
                  const isWrong = wrongPick === c.text;
                  return (
                    <Tap
                      key={c.text}
                      onPress={() => {
                        if (c.text === targetLine.text) {
                          advanceAfterMyReply(currentTurn);
                        } else {
                          setWrongPick(c.text);
                          listen(c.text, settings?.audioRate);
                        }
                      }}
                    >
                      <View
                        style={{
                          padding: 13,
                          borderRadius: 14,
                          borderWidth: 1.5,
                          borderColor: isWrong ? p.accent : p.line,
                          backgroundColor: isWrong ? p.wash : p.bg,
                          gap: 3,
                        }}
                      >
                        <Row>
                          <T bold color={p.jade}>
                            {String.fromCharCode(65 + idx)}
                          </T>
                          <T bold size={17} style={{ flex: 1 }}>
                            {c.text}
                          </T>
                        </Row>
                        {showPinyin && (
                          <TonePinyin
                            pinyin={c.pinyin}
                            size={13}
                            bold={false}
                          />
                        )}
                      </View>
                    </Tap>
                  );
                })}
                {wrongPick && (
                  <T size={13} bold color={p.accent}>
                    Câu này chưa khớp ngữ cảnh — thử chọn câu khác nhé!
                  </T>
                )}
              </>
            )}
          </Card>
        )}

        {/* Partner speaking indicator if waiting */}
        {!finished && !isMyTurn && (
          <Card style={{ backgroundColor: p.bg }}>
            <Row style={{ justifyContent: "space-between" }}>
              <Sub>Đối phương đang đáp lời…</Sub>
              <B
                kind="ghost"
                title="Hiện ngay"
                on={() => {
                  clearTimer();
                  setShown(currentTurn + 1);
                  listen(scenario.lines[currentTurn].text, settings?.audioRate);
                }}
              />
            </Row>
          </Card>
        )}

        {finished && (
          <Card style={{ backgroundColor: p.mint, borderColor: p.jade }}>
            <T center bold size={20} color={p.jade}>
              Hoàn thành đoạn hội thoại!
            </T>
            <Sub center>
              Chạm vào bất kỳ bong bóng nào ở trên để nghe lại. Đổi vai để luyện
              cả hỏi lẫn đáp nhé.
            </Sub>
            <Row>
              <B
                flex={1}
                kind="jade"
                icon="refresh-cw"
                title={myRole === 1 ? "Đổi sang Vai A" : "Đổi sang Vai B"}
                on={() => startScenario(scenario.slug, myRole === 1 ? 0 : 1)}
              />
              {nextScenario && (
                <B
                  flex={1}
                  title="Bài tiếp →"
                  on={() => startScenario(nextScenario.slug, 1)}
                />
              )}
            </Row>
            <B
              kind="outline"
              icon="volume-2"
              title="Nghe lại toàn bộ hội thoại"
              on={() =>
                listen(
                  scenario.lines.map((x) => x.text).join(" "),
                  settings?.audioRate,
                )
              }
            />
          </Card>
        )}

        {!offline && (
          <B
            kind="ghost"
            icon="mic"
            title="Chấm phát âm bằng micro (trên Web)"
            on={() =>
              go({
                page: "web",
                id: "/dialogues?lesson=" + encodeURIComponent(scenario.slug),
                arg: "Chấm giao tiếp",
              })
            }
          />
        )}
      </Page>
    );
  }

  const currentSit =
    filteredSituations[sitIndex % Math.max(1, filteredSituations.length)];

  return (
    <Page>
      <Chips
        items={["Đóng vai chat", "81 tình huống"]}
        active={mode === "chat" ? "Đóng vai chat" : "81 tình huống"}
        on={(val) => {
          silence();
          setMode(val === "Đóng vai chat" ? "chat" : "situations");
        }}
      />

      <Chips items={trackLabels} active={activeTrackLabel} on={onSelectTrack} />

      {mode === "chat" ? (
        <>
          <Card style={{ backgroundColor: p.mint, borderColor: p.jade }}>
            <T size={12} bold color={p.jade} style={{ letterSpacing: 1.2 }}>
              LUYỆN GIAO TIẾP THỰC CHIẾN · CHẠY CẢ NGOẠI TUYẾN
            </T>
            <T bold size={20}>
              Chọn 1 tình huống để bắt đầu hội thoại
            </T>
            <Sub>
              Đối phương tự đọc tiếng Trung, bạn đáp lại bằng giọng nói hoặc
              chọn nhanh câu trả lời (khi ở nơi đông người).
            </Sub>
          </Card>

          {filteredScenarios.map((s) => (
            <Tap key={s.slug} onPress={() => startScenario(s.slug, 1)}>
              <Card style={{ padding: 14, gap: 6 }}>
                <Row>
                  <View style={{ flex: 1, gap: 3 }}>
                    <T size={12} bold color={p.jade}>
                      {tracks[s.track] || s.track} · {s.lines.length} lượt thoại
                    </T>
                    <T bold size={17}>
                      {s.title}
                    </T>
                    <Sub>{s.lines[0]?.translationVi}</Sub>
                  </View>
                  <Icon name="chevron-right" size={19} color={p.muted} />
                </Row>
              </Card>
            </Tap>
          ))}
        </>
      ) : currentSit ? (
        <>
          <Row style={{ justifyContent: "space-between" }}>
            <T bold color={p.jade}>
              TÌNH HUỐNG {(sitIndex % filteredSituations.length) + 1} /{" "}
              {filteredSituations.length}
            </T>
            <Sub>{currentSit.lessonTitle}</Sub>
          </Row>
          <Bar
            value={
              ((sitIndex % filteredSituations.length) + 1) /
              Math.max(1, filteredSituations.length)
            }
          />

          <SwipeCard
            enabled
            cardKey={`sit-${track}-${sitIndex}`}
            leftTone="neutral"
            leftLabel="Tình huống tiếp →"
            rightLabel="← Trước"
            onSwipeLeft={() => {
              silence();
              setSitRevealed(false);
              setSitIndex((n) => (n + 1) % filteredSituations.length);
            }}
            onSwipeRight={() => {
              silence();
              setSitRevealed(false);
              setSitIndex(
                (n) =>
                  (n - 1 + filteredSituations.length) %
                  filteredSituations.length,
              );
            }}
          >
            <Card style={{ padding: 20, gap: 14 }}>
              <T size={12} bold color={p.accent}>
                PHẢN XẠ TÌNH HUỐNG ·{" "}
                {tracks[currentSit.track] || currentSit.track}
              </T>
              <T bold size={20}>
                {currentSit.task}
              </T>

              {!sitRevealed ? (
                <Tap
                  onPress={() => {
                    setSitRevealed(true);
                    if (currentSit.sample) {
                      listen(currentSit.sample.text, settings?.audioRate);
                    }
                  }}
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
                    <T center bold size={14} color={p.jade}>
                      Chạm để xem khung câu & câu mẫu
                    </T>
                  </View>
                </Tap>
              ) : (
                <View
                  style={{
                    backgroundColor: p.bg,
                    borderRadius: 16,
                    padding: 14,
                    gap: 8,
                    borderColor: p.jade,
                    borderWidth: 1,
                  }}
                >
                  <T size={12} bold color={p.jade}>
                    KHUNG CÂU GỢI Ý
                  </T>
                  <T bold size={22}>
                    {currentSit.frame}
                  </T>
                  <TonePinyin pinyin={currentSit.pinyin} size={16} />
                  <T size={14} color={p.muted}>
                    Mẹo: {currentSit.tip}
                  </T>
                  {currentSit.sample && (
                    <View
                      style={{
                        borderTopWidth: 1,
                        borderTopColor: p.line,
                        paddingTop: 10,
                        gap: 4,
                      }}
                    >
                      <Row>
                        <View style={{ flex: 1, gap: 2 }}>
                          <T size={12} bold color={p.muted}>
                            CÂU MẪU TRONG BÀI
                          </T>
                          <T bold size={17}>
                            {currentSit.sample.text}
                          </T>
                          <TonePinyin
                            pinyin={currentSit.sample.pinyin}
                            size={13}
                            bold={false}
                          />
                          <Sub>{currentSit.sample.translationVi}</Sub>
                        </View>
                        <Ear text={currentSit.sample.text} />
                      </Row>
                    </View>
                  )}
                </View>
              )}
            </Card>
          </SwipeCard>

          <Row>
            <B
              title="Trước"
              kind="outline"
              on={() => {
                silence();
                setSitRevealed(false);
                setSitIndex(
                  (n) =>
                    (n - 1 + filteredSituations.length) %
                    filteredSituations.length,
                );
              }}
            />
            <B
              flex={1}
              title="Tình huống tiếp →"
              on={() => {
                silence();
                setSitRevealed(false);
                setSitIndex((n) => (n + 1) % filteredSituations.length);
              }}
            />
          </Row>
        </>
      ) : (
        <Head>Chưa có tình huống cho nhóm này.</Head>
      )}
    </Page>
  );
}
