import React, { useEffect, useRef, useState } from "react";
import { View } from "react-native";
import Icon from "@expo/vector-icons/Feather";
import { api, uid } from "../services/api";
import { useApp, useLoad } from "../state/app-context";
import {
  B,
  Bar,
  Bubble,
  Card,
  Ear,
  Hanzi,
  Head,
  Page,
  Row,
  Sub,
  T,
  Tap,
  Wait,
} from "../components/ui";

const MISS_LIMIT = 3;

type AdvanceReview = {
  id: string;
  hanzi: string;
  meaning: string;
  pinyin: string;
  correct: boolean;
  answer: string | null;
};

type AdvanceView = {
  id: string;
  status: "OPEN" | "PASSED" | "FAILED";
  count: number;
  total: number;
  misses: number;
  last: AdvanceReview | null;
  mistakes: AdvanceReview[];
  current: {
    cue: string;
    cuePinyin?: string;
    kind: "meaning" | "hanzi" | "pinyin";
    choices: string[];
  } | null;
};

type AdvanceData = {
  slug: string;
  revision: string;
  stage: string;
  title: string;
  target: string;
  next: string;
  nextStage: string | null;
  nextTitle: string;
  total: number;
  lessonCount: number;
  round: AdvanceView | null;
  attempt: { id: string; cursor: number } | null;
};

const PROMPT_LABELS: Record<"meaning" | "hanzi" | "pinyin", string> = {
  meaning: "Chọn nghĩa phù hợp",
  hanzi: "Chọn chữ Hán",
  pinyin: "Chọn cách đọc đúng",
};

export function AdvanceScreen() {
  const { p, route, run, busy, go, back, refresh } = useApp();
  const slug = route.id || "";
  const result = useLoad<AdvanceData>(
    slug ? "me/advance/" + encodeURIComponent(slug) : "",
  );
  const data = result.data;
  const [round, setRound] = useState<AdvanceView | null>(null);
  const [enrolled, setEnrolled] = useState(false);
  const pendingStart = useRef<string | undefined>(undefined);
  const pendingAnswer = useRef<{ key: string; id: string } | undefined>(
    undefined,
  );

  useEffect(() => {
    if (data) {
      setRound(data.round);
      setEnrolled(false);
      pendingStart.current = undefined;
      pendingAnswer.current = undefined;
    }
  }, [data]);

  if (!data) {
    if (result.error) {
      return (
        <Page>
          <Card>
            <Head>Học vượt</Head>
            <Sub>{result.error}</Sub>
            <B title="Thử lại" icon="refresh-ccw" on={result.reload} />
            {!!slug && (
              <B
                kind="outline"
                title="Mở học vượt trên web"
                on={() =>
                  go({
                    page: "web",
                    id: "/advance/" + encodeURIComponent(slug),
                    arg: "Học vượt",
                  })
                }
              />
            )}
            <B kind="ghost" title="Quay lại" on={back} />
          </Card>
        </Page>
      );
    }
    return <Wait />;
  }

  const nextLabel = data.nextStage ? "chặng " + data.nextStage : data.next;

  function start() {
    if (!data) return;
    void run(async () => {
      pendingStart.current ??= uid();
      const view = await api<AdvanceView>("me/advance", {
        action: "start",
        slug: data.slug,
        revision: data.revision,
        requestId: pendingStart.current,
      });
      pendingStart.current = undefined;
      setRound(view);
      setEnrolled(false);
    });
  }

  function answer(choice: number | null) {
    if (!round || busy) return;
    const key = round.id + ":" + round.count + ":" + String(choice);
    if (pendingAnswer.current?.key !== key) {
      pendingAnswer.current = { key, id: uid() };
    }
    const requestId = pendingAnswer.current.id;
    void run(async () => {
      const view = await api<AdvanceView>("me/advance", {
        action: "answer",
        roundId: round.id,
        index: round.count,
        choice,
        requestId,
      });
      pendingAnswer.current = undefined;
      setRound(view);
      if (view.status !== "OPEN") {
        void refresh();
      }
    });
  }

  // 1. Overview before starting an advance challenge.
  if (!round) {
    return (
      <Page>
        <Card style={{ backgroundColor: p.mint, borderColor: p.jade }}>
          <T size={12} color={p.jade} bold style={{ letterSpacing: 1.4 }}>
            THỬ SỨC HỌC VƯỢT
          </T>
          <T size={24} bold>
            Lên {nextLabel}
          </T>
          <Sub>
            {data.title} → {data.nextTitle}
          </Sub>
        </Card>
        <Card>
          <Row>
            <Bubble icon="layers" kind={1} />
            <View style={{ flex: 1 }}>
              <T bold>
                {data.total} từ · {data.total} câu (kiểm tra kỹ 3 kỹ năng)
              </T>
              <Sub>
                Kiểm tra tích lũy toàn bộ từ của {data.lessonCount} bài đến hết{" "}
                {data.title} qua Nghĩa, Chữ Hán và Pinyin với phương án nhiễu
                gần âm. Mỗi từ xuất hiện một lần.
              </Sub>
            </View>
          </Row>
          <Row>
            <Bubble icon="x-circle" kind={0} />
            <View style={{ flex: 1 }}>
              <T bold>Được sai tối đa {MISS_LIMIT - 1} câu</T>
              <Sub>
                Sai lần thứ {MISS_LIMIT} là dừng. Bỏ qua cũng tính một lần sai.
              </Sub>
            </View>
          </Row>
          <Row>
            <Bubble icon="check-circle" kind={2} />
            <View style={{ flex: 1 }}>
              <T bold>Giữ nguyên bài đang học</T>
              <Sub>
                Bạn có thể tạm dừng và quay lại. Các bài đã vượt vẫn mở để tự ôn
                lại.
              </Sub>
            </View>
          </Row>
        </Card>
        <B
          title="Bắt đầu học vượt"
          icon="arrow-right"
          disabled={busy || data.total < 4}
          on={start}
        />
        {data.total < 4 && <Sub center>Chưa đủ từ để tạo bài kiểm tra.</Sub>}
        <B
          kind="outline"
          title={
            data.attempt
              ? "Quay lại câu " + (data.attempt.cursor + 1)
              : "Về bài học"
          }
          on={back}
        />
      </Page>
    );
  }

  // 2. Active question screen.
  const q = round.current;
  if (q) {
    const danger = round.misses >= MISS_LIMIT - 1;
    return (
      <Page>
        <Row style={{ justifyContent: "space-between" }}>
          <T bold>
            Câu {round.count + 1} / {round.total}
          </T>
          <Row
            style={{
              backgroundColor: danger ? p.wash : p.paper,
              borderColor: danger ? p.accent : p.line,
              borderWidth: 1,
              borderRadius: 16,
              paddingHorizontal: 10,
              paddingVertical: 5,
              gap: 5,
            }}
          >
            <Icon
              name="alert-circle"
              size={15}
              color={danger ? p.accent : p.muted}
            />
            <T bold size={13} color={danger ? p.accent : p.muted}>
              Sai {round.misses}/{MISS_LIMIT}
            </T>
          </Row>
        </Row>
        <Bar value={round.count / Math.max(1, round.total)} />
        <Card>
          <T center color={p.accent} bold>
            Học vượt · {data.title}
          </T>
          <T center bold size={20}>
            {PROMPT_LABELS[q.kind]}
          </T>
          {q.cuePinyin ? (
            <Hanzi
              key={round.count}
              text={q.cue}
              py={q.cuePinyin}
              size={q.cue.length > 4 ? 36 : 48}
            />
          ) : (
            <T
              center
              bold
              size={q.kind === "hanzi" ? 23 : q.cue.length > 4 ? 36 : 48}
            >
              {q.cue}
            </T>
          )}
        </Card>
        {q.choices.map((choice, idx) => (
          <Tap
            key={round.count + "-" + idx}
            disabled={busy}
            onPress={() => answer(idx)}
          >
            <Card style={{ padding: 14 }}>
              <Row>
                <T color={p.jade} bold>
                  {String.fromCharCode(65 + idx)}
                </T>
                <T bold size={q.kind === "hanzi" ? 22 : 17} style={{ flex: 1 }}>
                  {choice}
                </T>
              </Row>
            </Card>
          </Tap>
        ))}
        {round.last ? (
          <Card
            style={{
              padding: 13,
              backgroundColor: round.last.correct ? p.mint : p.wash,
            }}
          >
            <Row>
              <View style={{ flex: 1 }}>
                <T bold color={round.last.correct ? p.jade : p.accent}>
                  {round.last.correct ? "Đúng" : "Chưa đúng"}
                </T>
                <T bold size={17}>
                  {round.last.hanzi} · {round.last.pinyin}
                </T>
                <Sub>{round.last.meaning}</Sub>
              </View>
              <Ear text={round.last.hanzi} />
            </Row>
          </Card>
        ) : (
          <Sub center>
            Chọn để trả lời ngay. Sai lần thứ {MISS_LIMIT} sẽ dừng lượt.
          </Sub>
        )}
        <Row>
          <B
            flex={1}
            kind="ghost"
            title="Bỏ qua (+1 sai)"
            disabled={busy}
            on={() => answer(null)}
          />
          <B kind="outline" title="Tạm dừng" on={back} />
        </Row>
      </Page>
    );
  }

  // 3. Result screen (PASSED / FAILED).
  const passed = round.status === "PASSED";
  const mistakeIds = [...new Set(round.mistakes.map((m) => m.id))];

  return (
    <Page>
      <Card style={{ backgroundColor: passed ? p.mint : p.wash }}>
        <T center bold size={24} color={passed ? p.jade : p.accent}>
          {passed ? "Đã vượt " + data.title : "Cần ôn thêm một chút"}
        </T>
        <T center bold size={30}>
          {round.count - round.misses} đúng · {round.misses} sai
        </T>
        <Sub center>
          {passed
            ? "Tiếp theo là " + data.next + " · " + data.nextTitle + "."
            : "Lượt dừng ở lần sai thứ " +
              MISS_LIMIT +
              ". Bài đang học của bạn vẫn được giữ nguyên."}
        </Sub>
        {passed ? (
          <B
            title={"Học " + data.next}
            icon="arrow-right"
            on={() => go({ page: "lesson", id: data.target })}
          />
        ) : (
          <B title="Thử lại" icon="repeat" disabled={busy} on={start} />
        )}
        <B kind="outline" title="Về bài học" on={back} />
      </Card>
      {round.mistakes.length > 0 && (
        <>
          <Head>Từ cần xem lại ({round.mistakes.length})</Head>
          <B
            kind="jade"
            icon="layers"
            disabled={enrolled || busy}
            title={
              enrolled
                ? "Đã thêm vào lịch ôn"
                : "Thêm " + mistakeIds.length + " từ sai vào lịch ôn"
            }
            on={() =>
              run(async () => {
                await api("me/notebooks", {
                  action: "enroll",
                  ids: mistakeIds,
                });
                setEnrolled(true);
                void refresh();
              })
            }
          />
          {round.mistakes.map((m, idx) => (
            <Card key={m.id + "-" + idx} style={{ padding: 14 }}>
              <Row>
                <View style={{ flex: 1 }}>
                  <T bold size={20}>
                    {m.hanzi}{" "}
                    <T size={15} color={p.jade}>
                      {m.pinyin}
                    </T>
                  </T>
                  <T>{m.meaning}</T>
                  <Sub>Bạn chọn · {m.answer ?? "Bỏ qua"}</Sub>
                </View>
                <Ear text={m.hanzi} />
              </Row>
            </Card>
          ))}
        </>
      )}
    </Page>
  );
}
