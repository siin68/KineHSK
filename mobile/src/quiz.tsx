import React, { useEffect, useState, useRef } from "react";
import { Alert } from "react-native";
import { api, uid } from "./api";
import { labels } from "./model";
import {
  B,
  Bar,
  Card,
  Chips,
  Field,
  Hanzi,
  Head,
  Item,
  Page,
  Row,
  Sub,
  T,
  Tap,
  Wait,
  useApp,
  useLoad,
  listen,
} from "./ui";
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
export function Exams() {
  const { go, run } = useApp();
  const [mode, set] = useState("Thi thử");
  function start(examId: string) {
    void run(async () => {
      const { id } = await api<{ id: string }>("attempts", {
        examId,
        mode:
          mode === "Luyện tự do" && examId !== "placement"
            ? "practice"
            : "exam",
      });
      go({ page: "quiz", id });
    });
  }
  return (
    <Page>
      <Item
        icon="compass"
        title="Xác định điểm bắt đầu"
        sub="12 câu đánh giá đầu vào"
        on={() => start("placement")}
      />
      <Head>Đề luyện tập</Head>
      <Chips items={["Thi thử", "Luyện tự do"]} active={mode} on={set} />
      <Sub>
        {mode === "Thi thử"
          ? "Có giới hạn thời gian. Đáp án được mở sau khi nộp."
          : "Xem giải thích ngay khi trả lời."}
      </Sub>
      <Item
        icon="message-square"
        kind={1}
        title="Giao tiếp cơ bản"
        on={() => start("basic")}
      />
      <Item
        icon="tool"
        kind={2}
        title="Trao đổi trong ca làm"
        on={() => start("work")}
      />
      <B
        kind="outline"
        title="Thông tin và lịch sử thi"
        on={() => go({ page: "web", id: "/exams", arg: "Thi thử" })}
      />
    </Page>
  );
}
export function Quiz() {
  const { route } = useApp();
  const result = useLoad<Attempt>("attempts/" + route.id);
  return result.data ? (
    <Round initial={result.data} reload={result.reload} />
  ) : (
    <Wait {...result} />
  );
}
function Round({
  initial: a,
  reload,
}: {
  initial: Attempt;
  reload: () => void;
}) {
  const { p, run, busy, go, refresh } = useApp();
  const [questions, update] = useState(a.items),
    [flags, mark] = useState(a.flags),
    [index, set] = useState(a.cursor),
    [value, input] = useState(""),
    [chosen, pick] = useState<string[]>([]),
    [left, time] = useState(
      a.deadline ? Math.max(0, a.deadline - a.now) : null,
    );
  const path = "attempts/" + a.id + "/";
  const retry = useRef<{ payload: string; id: string } | undefined>(undefined);
  const q = questions[index],
    m = q.prompt,
    exam = a.mode === "exam",
    multi = m.type === "match" || m.type === "order";
  const options = m.options || [];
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
  }, [a]);
  const count = questions.filter((x) => x.answered).length;
  async function jump(i: number, f = flags) {
    await api(path + "progress", { cursor: i, flags: f }, "PUT");
    mark(f);
    set(i);
    input("");
    pick([]);
  }
  function answer(body: Answer) {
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
      if (exam && index < questions.length - 1) await jump(index + 1);
    });
  }
  function submit() {
    Alert.alert(
      "Nộp bài?",
      count === questions.length
        ? "Bạn đã trả lời tất cả các câu."
        : "Còn " + (questions.length - count) + " câu chưa trả lời.",
      [
        { text: "Xem lại" },
        {
          text: "Nộp bài",
          onPress: () =>
            run(async () => {
              await api(path + "submit", { requestId: uid() });
              reload();
              void refresh();
            }),
        },
      ],
    );
  }
  const navigate = (i: number) => (a.done ? set(i) : void run(() => jump(i)));
  if (a.done)
    return (
      <Page>
        <Card style={{ backgroundColor: p.mint }}>
          <T bold center>
            {a.title}
          </T>
          <T bold size={36} color={p.jade} center>
            {a.score === null ? "Đã nộp" : a.score + " điểm"}
          </T>
          <Sub center>
            {questions.filter((x) => x.feedback?.correct).length} câu đúng ·{" "}
            {questions.length} câu
          </Sub>
          <B title="Về hôm nay" on={() => go({ page: "home" }, true)} />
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
        {questions.map((x, i) => (
          <Card key={x.id}>
            <T bold color={x.feedback?.correct ? p.jade : p.accent}>
              {i + 1}. {x.prompt.question}
            </T>
            {!!x.prompt.cue && <T>{x.prompt.cue}</T>}
            <Sub>Đã chọn · {format(x)}</Sub>
            <T bold>{x.feedback?.solution}</T>
            <Sub>{x.feedback?.explanation}</Sub>
          </Card>
        ))}
      </Page>
    );
  const selected = q.selected?.value;
  return (
    <Page key={q.id}>
      <Row style={{ justifyContent: "space-between" }}>
        <T bold style={{ flex: 1 }}>
          {a.title}
        </T>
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
      <Bar value={count / questions.length} />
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
        on={(x) => navigate(parseInt(x.replace("⚑ ", "")) - 1)}
      />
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
              on={() => listen(m.audio!)}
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
          <Field
            value={value}
            onChangeText={input}
            placeholder="Nhập đáp án"
            maxLength={300}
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
          <Sub>Bạn chọn · {format(q)}</Sub>
          {q.feedback && (
            <>
              <T bold>{q.feedback.solution}</T>
              <T>{q.feedback.explanation}</T>
              {q.feedback.example && <T>{q.feedback.example}</T>}
            </>
          )}
        </Card>
      )}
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
          <B kind="ghost" title="Bỏ qua" on={() => answer({ type: "skip" })} />
        )}
        <B kind="ghost" title="Nộp bài" on={submit} />
      </Row>
      {a.slug && (
        <B
          kind="outline"
          title="Kiểm tra học vượt"
          on={() =>
            go({ page: "web", id: "/learn/" + a.slug, arg: "Học vượt" })
          }
        />
      )}
    </Page>
  );
}
function format(q: Question) {
  const value = q.selected?.value;
  if (!value) return "Bỏ qua";
  return (Array.isArray(value) ? value : [value])
    .map((id) => q.prompt.options?.find((x) => x.id === id)?.label || id)
    .join(" · ");
}
