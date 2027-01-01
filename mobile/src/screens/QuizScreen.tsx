import React, { useEffect, useRef, useState } from "react";
import { Alert } from "react-native";
import { api, uid } from "../services/api";
import { listen } from "../services/audio";
import { labels, unifiedStages } from "../types/model";
import {
  buildRoadmapModel,
  locateLessonInRoadmap,
} from "../../generated/roadmap-path";
import { useApp, useLoad } from "../state/app-context";
import {
  B,
  Bar,
  Card,
  Chips,
  Hanzi,
  Page,
  Row,
  Sub,
  T,
  Tap,
  Wait,
} from "../components/ui";
import { HanziField } from "../components/hanzi-field";

type Opt = { id: string; label: string };
type Feedback = {
  correct: boolean | null;
  solution: string;
  explanation: string;
  example?: string;
};
type Answer = { type: string; value?: string | string[] };
type Question = {
  id: string;
  prompt: {
    type: string;
    cue: string;
    question: string;
    audio?: string;
    options?: Opt[];
    left?: Opt[];
  };
  cuePinyin?: string;
  answered: boolean;
  selected?: Answer;
  feedback?: Feedback;
};
type Attempt = {
  id: string;
  slug: string | null;
  title: string;
  items: Question[];
  deadline: number | null;
  now: number;
  flags: string[];
  mode: string;
  score: number | null;
  done: boolean;
  cursor: number;
};

function formatAnswer(q: Question) {
  const value = q.selected?.value;
  if (!value) return "Bỏ qua";
  return (Array.isArray(value) ? value : [value])
    .map((id) => q.prompt.options?.find((x) => x.id === id)?.label || id)
    .join(" · ");
}

export function QuizScreen() {
  const { route } = useApp();
  const result = useLoad<Attempt>(route.id ? "attempts/" + route.id : "");
  return result.data ? (
    <Round
      key={`${result.data.id}-${result.data.now}-${String(result.data.done)}`}
      initial={result.data}
      reload={result.reload}
    />
  ) : (
    <Wait error={result.error} reload={result.reload} />
  );
}

function Round({
  initial: a,
  reload,
}: {
  initial: Attempt;
  reload: () => void;
}) {
  const { p, run, busy, go, refresh, settings, stats, selectRoadTrack } =
    useApp();
  const [questions, update] = useState(a.items);
  const [flags, mark] = useState(a.flags);
  const [index, set] = useState(
    Math.min(Math.max(0, a.cursor), Math.max(0, a.items.length - 1)),
  );
  const [value, input] = useState("");
  const [chosen, pick] = useState<string[]>([]);
  const [autoNext, setAutoNext] = useState(true);
  const [left, time] = useState(
    a.deadline ? Math.max(0, a.deadline - a.now) : null,
  );
  const path = "attempts/" + a.id + "/";
  const retry = useRef<{ payload: string; id: string } | undefined>(undefined);
  const submitKey = useRef<string | undefined>(undefined);
  const autoTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(
    () => () => {
      if (autoTimer.current) clearTimeout(autoTimer.current);
    },
    [],
  );

  useEffect(() => {
    if (!a.deadline || a.done) return;
    const end = Date.now() + a.deadline - a.now;
    const timer = setInterval(() => {
      const n = Math.max(0, end - Date.now());
      time(n);
      if (!n) {
        clearInterval(timer);
        reload();
      }
    }, 500);
    return () => clearInterval(timer);
  }, [a, reload]);

  if (a.done) {
    const finalItems = a.items;
    const roadmapLoc = a.slug
      ? locateLessonInRoadmap(
          buildRoadmapModel(
            unifiedStages().map((st) => ({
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
            },
          ),
          a.slug,
        )
      : null;

    return (
      <Page>
        <Card style={{ backgroundColor: p.mint }}>
          {roadmapLoc && (
            <T bold size={12} color={p.jade} center>
              CHẶNG {roadmapLoc.node.stageNumber}/{roadmapLoc.totalStages} · BÀI{" "}
              {roadmapLoc.node.stepNumber}/{roadmapLoc.totalLessons}
            </T>
          )}
          <T bold center>
            {a.title}
          </T>
          <T bold size={36} color={p.jade} center>
            {a.score === null ? "Đã nộp" : a.score + " điểm"}
          </T>
          <Sub center>
            {finalItems.filter((x) => x.feedback?.correct).length} câu đúng ·{" "}
            {finalItems.length} câu
          </Sub>
          {roadmapLoc?.nextNode ? (
            <B
              title={"Bài tiếp: " + roadmapLoc.nextNode.title}
              icon="arrow-right"
              on={() => go({ page: "lesson", id: roadmapLoc.nextNode!.slug })}
            />
          ) : (
            <B title="Về hôm nay" on={() => go({ page: "home" }, true)} />
          )}
          {roadmapLoc && (
            <B
              kind="jade"
              icon="map"
              title="Xem vị trí trên Bản đồ lộ trình"
              on={() => {
                selectRoadTrack("all");
                go({
                  page: "road",
                  id: roadmapLoc.nextNode?.slug ?? roadmapLoc.node.slug,
                });
              }}
            />
          )}
          <B
            kind="outline"
            title="Xem phân tích và luyện lại"
            on={() =>
              go({
                page: "web",
                id: "/session/" + a.id + "/result",
                arg: "Kết quả",
              })
            }
          />
        </Card>
        {finalItems.map((x, i) => (
          <Card key={x.id}>
            <T bold color={x.feedback?.correct ? p.jade : p.accent}>
              {i + 1}. {x.prompt.question}
            </T>
            {!!x.prompt.cue && <T>{x.prompt.cue}</T>}
            <Sub>Đã chọn · {formatAnswer(x)}</Sub>
            <T bold>{x.feedback?.solution}</T>
            <Sub>{x.feedback?.explanation}</Sub>
          </Card>
        ))}
      </Page>
    );
  }

  const q = questions[index];
  if (!q) {
    return (
      <Page>
        <Card>
          <Sub center>Không tìm thấy câu hỏi cho lượt học này.</Sub>
          <B title="Về hôm nay" on={() => go({ page: "home" }, true)} />
        </Card>
      </Page>
    );
  }

  const m = q.prompt;
  const exam = a.mode === "exam";
  const multi = m.type === "match" || m.type === "order";
  const options = m.options || [];
  const count = questions.filter((x) => x.answered).length;

  async function jump(i: number, f = flags) {
    if (autoTimer.current) {
      clearTimeout(autoTimer.current);
      autoTimer.current = null;
    }
    await api(path + "progress", { cursor: i, flags: f }, "PUT");
    mark(f);
    set(i);
    input("");
    pick([]);
  }

  function answer(body: Answer) {
    if (autoTimer.current) {
      clearTimeout(autoTimer.current);
      autoTimer.current = null;
    }
    const payload = JSON.stringify({ exerciseId: q.id, answer: body });
    if (retry.current?.payload !== payload)
      retry.current = { id: uid(), payload };
    const requestId = retry.current.id;
    void run(async () => {
      const feedback = await api<Feedback>(path + "answers", {
        exerciseId: q.id,
        answer: body,
        requestId,
      });
      retry.current = undefined;
      update((prev) =>
        prev.map((x) =>
          x.id === q.id
            ? {
                ...x,
                answered: true,
                selected: body,
                feedback: exam ? undefined : feedback,
              }
            : x,
        ),
      );
      input("");
      pick([]);
      if (exam && index < questions.length - 1) {
        await jump(index + 1);
      } else if (!exam && autoNext && feedback.correct === true) {
        const nextCount = questions.filter(
          (x) => x.answered || x.id === q.id,
        ).length;
        autoTimer.current = setTimeout(() => {
          autoTimer.current = null;
          if (index < questions.length - 1) {
            void run(() => jump(index + 1));
          } else if (nextCount === questions.length) {
            finalize();
          }
        }, 850);
      }
    });
  }

  function finalize() {
    void run(async () => {
      submitKey.current ??= uid();
      await api(path + "submit", { requestId: submitKey.current });
      submitKey.current = undefined;
      reload();
      void refresh();
    });
  }

  function submit() {
    if (!exam && count === questions.length) {
      finalize();
      return;
    }
    Alert.alert(
      "Nộp bài?",
      count === questions.length
        ? "Bạn đã trả lời tất cả các câu."
        : "Còn " + (questions.length - count) + " câu chưa trả lời.",
      [{ text: "Xem lại" }, { text: "Nộp bài", onPress: finalize }],
    );
  }

  const navigate = (i: number) => void run(() => jump(i));
  const selected = q.selected?.value;

  return (
    <Page key={q.id}>
      <Row style={{ justifyContent: "space-between" }}>
        <T bold style={{ flex: 1 }}>
          {a.title}
        </T>
        {!exam && (
          <B
            kind={autoNext ? "jade" : "ghost"}
            icon="zap"
            title={autoNext ? "Tự qua câu" : "Thủ công"}
            on={() => setAutoNext(!autoNext)}
          />
        )}
        {left !== null && (
          <T bold color={p.accent}>
            {Math.floor(left / 60000)}:
            {String(Math.floor(left / 1000) % 60).padStart(2, "0")}
          </T>
        )}
        <Sub>
          {count}/{questions.length}
        </Sub>
      </Row>
      <Bar value={count / Math.max(1, questions.length)} />
      {exam && (
        <Chips
          items={questions.map(
            (x, i) =>
              (flags.includes(x.id) ? "⚑ " : "") +
              (i + 1) +
              (x.answered ? " ✓" : ""),
          )}
          active={
            (flags.includes(q.id) ? "⚑ " : "") +
            (index + 1) +
            (q.answered ? " ✓" : "")
          }
          on={(x) => navigate(parseInt(x.replace("⚑ ", ""), 10) - 1)}
        />
      )}
      <Card>
        <T center color={p.accent} bold>
          {labels[m.type]} · {index + 1}/{questions.length}
        </T>
        <T center bold size={20}>
          {m.question}
        </T>
        {!!m.cue && (
          <Hanzi
            key={q.id}
            text={m.cue}
            py={q.cuePinyin}
            size={m.cue.length > 6 ? 21 : 37}
          />
        )}
        {!!m.audio && (
          <Row>
            <B
              flex={1}
              title="Nghe mẫu"
              icon="volume-2"
              kind="jade"
              on={() => listen(m.audio!, settings?.audioRate)}
            />
            <B title="Chậm" kind="outline" on={() => listen(m.audio!, 0.72)} />
          </Row>
        )}
      </Card>
      {multi && (
        <Card>
          <Sub>
            {m.type === "order"
              ? "Chạm từng phần theo thứ tự trong câu."
              : "Chọn nghĩa tương ứng lần lượt từ trên xuống."}
          </Sub>
          {(m.left || options).map((x, i) => (
            <T key={x.id} bold>
              {i + 1}. {m.left ? x.label + " → " : ""}
              {options.find((o) => o.id === chosen[i])?.label || "…"}
            </T>
          ))}
        </Card>
      )}
      {options.map((x, i) => {
        const active = multi ? chosen.includes(x.id) : selected === x.id;
        return (
          <Tap
            key={x.id}
            disabled={busy}
            onPress={() =>
              multi
                ? pick(
                    active
                      ? chosen.filter((c) => c !== x.id)
                      : [...chosen, x.id],
                  )
                : answer({ type: m.type, value: x.id })
            }
          >
            <Card
              style={{
                borderColor: active ? p.jade : p.line,
                backgroundColor: active ? p.mint : p.paper,
                padding: 14,
              }}
            >
              <Row>
                <T color={p.jade} bold>
                  {String.fromCharCode(65 + i)}
                </T>
                <T bold size={17} style={{ flex: 1 }}>
                  {x.label}
                </T>
                {active && <T color={p.jade}>✓</T>}
              </Row>
            </Card>
          </Tap>
        );
      })}
      {multi && (
        <B
          title="Kiểm tra"
          disabled={chosen.length !== options.length || busy}
          on={() => answer({ type: m.type, value: chosen })}
        />
      )}
      {m.type === "typing" && (
        <>
          <HanziField
            value={value}
            onChangeText={input}
            disabled={busy}
            onSubmit={() => {
              if (value.trim() && !busy) answer({ type: m.type, value });
            }}
          />
          <B
            title="Gửi đáp án"
            disabled={!value.trim() || busy}
            on={() => answer({ type: m.type, value })}
          />
        </>
      )}
      {["stroke", "speaking"].includes(m.type) && (
        <>
          <B
            title="Mở công cụ luyện tập"
            kind="outline"
            on={() => go({ page: "web", id: "/session/" + a.id })}
          />
          <Row>
            <B
              flex={1}
              title="Cần luyện thêm"
              kind="soft"
              on={() => answer({ type: m.type, value: "again" })}
            />
            <B
              flex={1}
              title="Đã thực hiện"
              on={() => answer({ type: m.type, value: "ok" })}
            />
          </Row>
        </>
      )}
      {q.answered && (
        <Card
          style={{
            backgroundColor: q.feedback?.correct === false ? p.wash : p.mint,
          }}
        >
          <T bold>
            {!q.feedback
              ? "Đã lưu"
              : q.feedback.correct === null
                ? "Đã ghi nhận"
                : q.feedback.correct
                  ? "Chính xác!"
                  : "Cần xem lại"}
          </T>
          <Sub>Bạn chọn · {formatAnswer(q)}</Sub>
          {q.feedback && (
            <>
              <T bold>{q.feedback.solution}</T>
              <T>{q.feedback.explanation}</T>
              {q.feedback.example && <T>{q.feedback.example}</T>}
            </>
          )}
        </Card>
      )}
      {exam ? (
        <>
          <Row>
            <B
              title="Trước"
              kind="outline"
              disabled={!index}
              on={() => navigate(index - 1)}
            />
            <B
              flex={1}
              title={index === questions.length - 1 ? "Nộp bài" : "Câu tiếp →"}
              on={() =>
                index === questions.length - 1 ? submit() : navigate(index + 1)
              }
            />
          </Row>
          <Row wrap>
            <B
              title={flags.includes(q.id) ? "Bỏ cờ" : "Đánh dấu"}
              icon="flag"
              kind="ghost"
              on={() =>
                run(() =>
                  jump(
                    index,
                    flags.includes(q.id)
                      ? flags.filter((id) => id !== q.id)
                      : [...flags, q.id],
                  ),
                )
              }
            />
            {!q.answered && (
              <B
                kind="ghost"
                title="Bỏ qua"
                on={() => answer({ type: "skip" })}
              />
            )}
            <B kind="ghost" title="Nộp bài" on={submit} />
          </Row>
        </>
      ) : q.answered ? (
        <B
          title={index === questions.length - 1 ? "Hoàn thành" : "Câu tiếp →"}
          on={() =>
            index === questions.length - 1 ? submit() : navigate(index + 1)
          }
        />
      ) : (
        <Row style={{ justifyContent: "space-between" }}>
          <B kind="ghost" title="Bỏ qua" on={() => answer({ type: "skip" })} />
          {a.slug && (
            <B
              kind="ghost"
              icon="fast-forward"
              title="Học vượt"
              on={() => go({ page: "advance", id: a.slug! })}
            />
          )}
        </Row>
      )}
    </Page>
  );
}
