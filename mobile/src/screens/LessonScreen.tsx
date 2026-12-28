import React, { useEffect, useState } from "react";
import { View } from "react-native";
import { api } from "../services/api";
import { listen, silence } from "../services/audio";
import { catalog, localLesson, type Lesson, type Sense } from "../types/model";
import { useApp, useLoad } from "../state/app-context";
import { WordCard } from "../components/word-card";
import { SwipeCard } from "../components/swipe-card";
import {
  HighlightedSentence,
  RadicalStrip,
  ToneLegend,
  TonePinyin,
} from "../components/tone-text";
import {
  B,
  Bar,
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
  const { route, offline, p, go, run, saved, favorite, busy, settings } =
    useApp();
  const slug = route.id || catalog[0].slug;
  const result = useLoad<Lesson>(
    offline ? "" : "lessons/" + encodeURIComponent(slug),
  );
  const [part, select] = useState("Từ mới");
  // Default to direct "browse" mode: show full word + meaning + example + auto-audio, glide with 1 tap/swipe.
  const [studyMode, setStudyMode] = useState<"browse" | "test">("browse");
  const [round, setRound] = useState<Sense[] | null>(null);
  const [missed, setMissed] = useState<Sense[]>([]);
  const [i, set] = useState(0);
  const [flipped, flip] = useState(false);
  const [reverse, setReverse] = useState(false);
  const [showPinyin, setShowPinyin] = useState(settings?.showPinyin ?? true);
  const [toneColors, setToneColors] = useState(true);
  const [autoPlay, setAutoPlay] = useState(true);
  const [spacedRecall, setSpacedRecall] = useState(true);
  const [showPrefs, setShowPrefs] = useState(false);
  const [showMoreActions, setShowMoreActions] = useState(false);
  const [retriedKeys, setRetriedKeys] = useState<string[]>([]);
  const [enrolledMissed, setEnrolledMissed] = useState(false);
  const [subLevel, setSubLevel] = useState<
    "Nghe mù" | "Chỉ chữ" | "+ Pinyin" | "Đầy đủ"
  >("Đầy đủ");
  const [peeked, setPeeked] = useState<Record<number, boolean>>({});

  const local = offline || !!result.error;
  const l =
    local && catalog.some((x) => x.slug === slug)
      ? localLesson(slug)
      : result.data;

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
    set(0);
    flip(false);
    setEnrolledMissed(false);
  }

  function advanceTest(known: boolean) {
    if (!w) return;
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
    set((idx) => idx + 1);
  }

  function stepBrowse(delta: number) {
    const nextIdx = i + delta;
    if (nextIdx < 0) return;
    set(nextIdx);
  }

  function restart(items: Sense[]) {
    setRound(items);
    setMissed([]);
    setRetriedKeys([]);
    set(0);
    flip(false);
    setEnrolledMissed(false);
  }

  const missedIds = [...new Set(missed.map((x) => x.id).filter(Boolean))];
  const cardExample =
    w &&
    (w.examples[0] ??
      l.body.examples.find((ex) => ex.text.includes(w.word.simplified)));

  return (
    <Page>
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
                  kind={isBrowse ? "ghost" : "jade"}
                  icon={isBrowse ? "eye-off" : "book-open"}
                  title={isBrowse ? "Tự kiểm tra" : "Xem đầy đủ"}
                  on={() => switchStudyMode(isBrowse ? "test" : "browse")}
                />
              </Row>
            </Row>
            <Bar value={(i + (isBrowse ? 1 : 0)) / Math.max(1, deck.length)} />

            {isBrowse ? (
              <>
                <SwipeCard
                  enabled
                  leftLabel="Từ tiếp →"
                  rightLabel={i > 0 ? "← Từ trước" : "Từ tiếp →"}
                  onSwipeLeft={() => stepBrowse(1)}
                  onSwipeRight={() => stepBrowse(i > 0 ? -1 : 1)}
                >
                  <Card style={{ padding: 20, gap: 14 }}>
                    <Row style={{ justifyContent: "space-between" }}>
                      <T size={12} bold color={p.accent}>
                        {w.pos || "TỪ MỚI"}
                      </T>
                      <Row style={{ gap: 6 }}>
                        <Ear text={w.word.simplified} />
                        {w.id ? (
                          <B
                            icon="heart"
                            kind={saved.includes(w.id) ? "soft" : "ghost"}
                            title={saved.includes(w.id) ? "Đã lưu" : "Lưu"}
                            on={() => favorite(w.id)}
                          />
                        ) : null}
                      </Row>
                    </Row>

                    <Tap
                      onPress={() =>
                        listen(w.word.simplified, settings?.audioRate)
                      }
                    >
                      <View style={{ gap: 6, paddingVertical: 4 }}>
                        <T
                          center
                          bold
                          size={w.word.simplified.length > 4 ? 38 : 54}
                        >
                          {w.word.simplified}
                        </T>
                        <TonePinyin
                          pinyin={w.pinyin}
                          size={22}
                          center
                          colored={toneColors}
                        />
                        <T center bold size={20}>
                          {w.meaningVi}
                        </T>
                      </View>
                    </Tap>

                    <RadicalStrip word={w.word.simplified} />

                    {cardExample && (
                      <Tap
                        onPress={() =>
                          listen(cardExample.text, settings?.audioRate)
                        }
                      >
                        <View
                          style={{
                            backgroundColor: p.bg,
                            padding: 13,
                            borderRadius: 16,
                            gap: 6,
                          }}
                        >
                          <Row style={{ justifyContent: "space-between" }}>
                            <View style={{ flex: 1, gap: 4 }}>
                              <HighlightedSentence
                                text={cardExample.text}
                                target={w.word.simplified}
                                size={18}
                              />
                              <TonePinyin
                                pinyin={cardExample.pinyin}
                                size={14}
                                bold={false}
                                colored={toneColors}
                              />
                              <T size={14} color={p.muted}>
                                {cardExample.translationVi}
                              </T>
                            </View>
                            <Ear text={cardExample.text} />
                          </Row>
                        </View>
                      </Tap>
                    )}

                    <Row style={{ justifyContent: "space-between" }}>
                      <B
                        kind={autoPlay ? "jade" : "ghost"}
                        icon="volume-2"
                        title={autoPlay ? "Tự đọc ✓" : "Tắt tự đọc"}
                        on={() => setAutoPlay(!autoPlay)}
                      />
                      <B
                        kind={showPrefs ? "jade" : "ghost"}
                        icon="sliders"
                        title="Màu thanh"
                        on={() => setShowPrefs(!showPrefs)}
                      />
                    </Row>

                    {showPrefs && (
                      <View
                        style={{
                          backgroundColor: p.bg,
                          borderRadius: 14,
                          padding: 10,
                          gap: 8,
                          borderColor: p.line,
                          borderWidth: 1,
                        }}
                      >
                        <B
                          kind={toneColors ? "jade" : "outline"}
                          title={
                            toneColors
                              ? "Đang bật màu 4 thanh"
                              : "Bật màu 4 thanh"
                          }
                          on={() => setToneColors(!toneColors)}
                        />
                        {toneColors && <ToneLegend />}
                      </View>
                    )}
                  </Card>
                </SwipeCard>

                <Row>
                  {i > 0 && (
                    <B title="Trước" kind="outline" on={() => stepBrowse(-1)} />
                  )}
                  <B
                    flex={1}
                    title={
                      i === deck.length - 1 ? "Xong từ mới →" : "Từ tiếp →"
                    }
                    on={() => stepBrowse(1)}
                  />
                </Row>
                <Sub center>
                  Chạm vào chữ để nghe lại · Vuốt ngang để lướt nhanh.
                </Sub>
              </>
            ) : (
              <>
                <SwipeCard
                  enabled={flipped}
                  leftLabel="Cần ôn ↺"
                  rightLabel="Đã nhớ ✓"
                  onSwipeLeft={() => advanceTest(false)}
                  onSwipeRight={() => advanceTest(true)}
                >
                  <Card style={{ padding: 20, gap: 16 }}>
                    <Tap onPress={() => flip(!flipped)}>
                      <View style={{ gap: 10, paddingVertical: 8 }}>
                        <T center size={12} bold color={p.accent}>
                          {flipped
                            ? w.pos || "ĐÁP ÁN"
                            : reverse
                              ? "BẠN NHỚ CHỮ NÀO?"
                              : "TỪ NÀY NGHĨA LÀ GÌ?"}
                        </T>
                        {showWord && (
                          <T
                            center
                            bold
                            size={w.word.simplified.length > 4 ? 38 : 56}
                          >
                            {w.word.simplified}
                          </T>
                        )}
                        {showWord && (flipped || showPinyin) && (
                          <TonePinyin
                            pinyin={w.pinyin}
                            size={22}
                            center
                            colored={toneColors}
                          />
                        )}
                        {(flipped || reverse) && (
                          <T center bold size={21}>
                            {w.meaningVi}
                          </T>
                        )}
                        {!flipped && (
                          <Sub center>
                            {reverse
                              ? "Chạm vào thẻ để hiện chữ Hán"
                              : "Thử nhớ nghĩa rồi chạm vào thẻ"}
                          </Sub>
                        )}
                      </View>
                    </Tap>

                    {flipped && (
                      <>
                        <RadicalStrip word={w.word.simplified} />
                        {cardExample && (
                          <View
                            style={{
                              backgroundColor: p.bg,
                              padding: 13,
                              borderRadius: 16,
                              gap: 8,
                            }}
                          >
                            <HighlightedSentence
                              text={cardExample.text}
                              target={w.word.simplified}
                              size={18}
                            />
                            <TonePinyin
                              pinyin={cardExample.pinyin}
                              size={14}
                              bold={false}
                              colored={toneColors}
                            />
                            <T size={14} color={p.muted}>
                              {cardExample.translationVi}
                            </T>
                            <Row>
                              <B
                                flex={1}
                                kind="jade"
                                icon="volume-2"
                                title="Nghe câu"
                                on={() =>
                                  listen(cardExample.text, settings?.audioRate)
                                }
                              />
                              <B
                                kind="outline"
                                title="Chậm"
                                on={() => listen(cardExample.text, 0.72)}
                              />
                            </Row>
                          </View>
                        )}
                      </>
                    )}

                    {showWord && (
                      <Row wrap style={{ justifyContent: "center" }}>
                        <Ear text={w.word.simplified} />
                        {w.id ? (
                          <B
                            icon="heart"
                            kind={saved.includes(w.id) ? "soft" : "outline"}
                            title={saved.includes(w.id) ? "Đã lưu" : "Lưu"}
                            on={() => favorite(w.id)}
                          />
                        ) : null}
                        {!flipped && (
                          <B
                            kind="outline"
                            icon={showPinyin ? "eye-off" : "eye"}
                            title={showPinyin ? "Ẩn Py" : "Hiện Py"}
                            on={() => setShowPinyin(!showPinyin)}
                          />
                        )}
                        <B
                          kind={showPrefs ? "jade" : "ghost"}
                          icon="sliders"
                          title="Tùy chỉnh"
                          on={() => setShowPrefs(!showPrefs)}
                        />
                      </Row>
                    )}

                    {showPrefs && showWord && (
                      <View
                        style={{
                          backgroundColor: p.bg,
                          borderRadius: 14,
                          padding: 10,
                          gap: 8,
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
                      </View>
                    )}
                  </Card>
                </SwipeCard>

                {flipped ? (
                  <Row>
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
                ) : (
                  <Row>
                    <B
                      title="Trước"
                      disabled={!i}
                      kind="outline"
                      on={() => {
                        flip(false);
                        set(i - 1);
                      }}
                    />
                    <B
                      flex={1}
                      title={reverse ? "Hiện chữ Hán" : "Hiện nghĩa"}
                      icon="eye"
                      on={() => flip(true)}
                    />
                  </Row>
                )}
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
              kind="jade"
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
                  <>
                    <T size={20} bold>
                      {x.text}
                    </T>
                    {showPy && (
                      <TonePinyin pinyin={x.pinyin} size={15} bold={false} />
                    )}
                    {showVi && <T color={p.muted}>{x.translationVi}</T>}
                  </>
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
