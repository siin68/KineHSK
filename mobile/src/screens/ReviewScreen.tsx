import React, { useRef, useState } from "react";
import { Pressable, View } from "react-native";
import { api, HttpError, uid } from "../services/api";
import { listen } from "../services/audio";
import { type Sense } from "../types/model";
import { useApp, useLoad } from "../state/app-context";
import {
  HighlightedSentence,
  RadicalStrip,
  TonePinyin,
} from "../components/tone-text";
import { SwipeCard } from "../components/swipe-card";
import {
  B,
  Card,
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

type Due = {
  id: string;
  version: number;
  direction: string;
  sense: Sense;
  intervals: number[];
};

function interval(n: number) {
  return n < 3600000
    ? Math.max(1, Math.round(n / 60000)) + " phút"
    : n < 86400000
      ? Math.round(n / 3600000) + " giờ"
      : Math.round(n / 86400000) + " ngày";
}

export function ReviewScreen() {
  const { p, run, busy, go, refresh, settings } = useApp();
  const { data, error, reload } = useLoad<Due[]>("reviews/due");
  const [show, flip] = useState(false);
  const [previous, remember] = useState<{ id: string; version: number }>();
  const pending = useRef<{ key: string; id: string } | undefined>(undefined);
  const card = data?.[0];
  const w = card?.sense;

  function rate(c: { id: string; version: number }, rating?: number) {
    const key = c.id + c.version + rating;
    if (pending.current?.key !== key) pending.current = { key, id: uid() };
    const requestId = pending.current.id;
    void run(async () => {
      try {
        const result = await api<{ version: number }>(
          "reviews/" + c.id + (rating ? "/rate" : "/undo"),
          { expectedVersion: c.version, requestId, rating },
        );
        remember(rating ? { id: c.id, version: result.version } : undefined);
        flip(false);
        reload();
        void refresh();
      } catch (e) {
        if (e instanceof HttpError && e.status === 409) {
          flip(false);
          reload();
        }
        throw e;
      }
    });
  }

  return (
    <Page>
      {previous && (
        <B
          kind="ghost"
          title="Hoàn tác lượt vừa ôn"
          icon="rotate-ccw"
          disabled={busy}
          on={() => rate(previous)}
        />
      )}
      {!data ? (
        <Wait error={error} reload={reload} />
      ) : !card || !w ? (
        <Card>
          <Head>Đã hết thẻ đến hạn</Head>
          <Sub>Lịch ôn sẽ được điều chỉnh theo mức độ bạn nhớ từng từ.</Sub>
          <B title="Học thêm từ mới" on={() => go({ page: "home" }, true)} />
        </Card>
      ) : card.direction === "SAY" ? (
        <Item
          title="Ôn nói theo ngữ cảnh"
          sub="Mở thẻ nói và kiểm tra phát âm"
          icon="mic"
          on={() => go({ page: "web", id: "/review", arg: "Ôn nói" })}
        />
      ) : (
        <>
          <Head>Còn {data.length} thẻ đến hạn</Head>
          <SwipeCard
            enabled={show && !busy}
            cardKey={`${card.id}-${card.version}`}
            leftLabel="Quên ↺"
            rightLabel="Nhớ ✓"
            onSwipeLeft={() => rate(card, 1)}
            onSwipeRight={() => rate(card, 3)}
          >
            <Pressable
              disabled={show || card.direction === "LISTEN"}
              onPress={() => flip(true)}
              style={({ pressed }) => ({
                opacity: pressed && !show ? 0.82 : 1,
              })}
            >
              <Card
                style={{
                  minHeight: 336,
                  paddingVertical: 20,
                  gap: 14,
                  justifyContent: "space-between",
                }}
              >
                <View style={{ minHeight: 74, justifyContent: "center" }}>
                  {card.direction === "LISTEN" && !show ? (
                    <B
                      kind="jade"
                      title="Nghe mẫu"
                      icon="volume-2"
                      on={() => listen(w.word.simplified, settings?.audioRate)}
                    />
                  ) : (
                    <T size={card.direction === "RECALL" ? 26 : 48} bold center>
                      {card.direction === "RECALL"
                        ? w.meaningVi
                        : w.word.simplified}
                    </T>
                  )}
                </View>

                <View
                  style={{
                    flex: 1,
                    justifyContent: "center",
                    gap: 10,
                    borderTopWidth: 1,
                    borderTopColor: p.line,
                    paddingTop: 12,
                  }}
                >
                  {!show ? (
                    <Sub center>
                      Thử nhớ lại rồi chạm thẻ hoặc bấm Xem đáp án bên dưới.
                    </Sub>
                  ) : (
                    <>
                      <Row style={{ justifyContent: "center" }}>
                        <TonePinyin pinyin={w.pinyin} size={22} center />
                        <Ear text={w.word.simplified} />
                      </Row>
                      <T bold center size={19}>
                        {card.direction === "READ"
                          ? w.meaningVi
                          : w.word.simplified + " · " + w.meaningVi}
                      </T>
                      <RadicalStrip word={w.word.simplified} />
                      {w.examples[0] && (
                        <Row style={{ justifyContent: "center" }}>
                          <HighlightedSentence
                            text={w.examples[0].text}
                            target={w.word.simplified}
                            size={15}
                            center
                          />
                          <Ear text={w.examples[0].text} />
                        </Row>
                      )}
                      {w.examples[0] && (
                        <Sub center>{w.examples[0].translationVi}</Sub>
                      )}
                    </>
                  )}
                </View>
              </Card>
            </Pressable>
          </SwipeCard>
          {!show ? (
            <B title="Xem đáp án" on={() => flip(true)} />
          ) : (
            <>
              <Row wrap>
                {["Quên", "Khó", "Nhớ", "Dễ"].map((x, i) => (
                  <Tap
                    key={x}
                    disabled={busy}
                    style={{ width: "48%" }}
                    onPress={() => rate(card, i + 1)}
                  >
                    <Card
                      style={{
                        gap: 1,
                        backgroundColor: [p.wash, p.sand, p.mint, p.paper][i],
                      }}
                    >
                      <T center bold>
                        {x}
                      </T>
                      <Sub center>{interval(card.intervals[i])}</Sub>
                    </Card>
                  </Tap>
                ))}
              </Row>
              <Sub center>
                Vuốt trái (Quên) hoặc vuốt phải (Nhớ) trực tiếp trên thẻ.
              </Sub>
            </>
          )}
        </>
      )}
      {!show && (
        <B
          title="Ôn theo bộ & tải thẻ ngoại tuyến"
          kind="ghost"
          on={() => go({ page: "web", id: "/review", arg: "Ôn tập đầy đủ" })}
        />
      )}
    </Page>
  );
}
