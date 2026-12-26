import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { View } from "react-native";
import {
  buildReflexRound,
  reflexGrade,
  scheduleSpacedRetry,
  type ReflexQuestion,
  type ReflexSentence,
} from "../../generated/reflex";
import { listen, silence } from "../services/audio";
import { catalog, tracks } from "../types/model";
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

const TRACK_LABELS = ["Tất cả", "Đời sống", "HSK", "Văn phòng", "Nhà máy"];

export function ReflexScreen() {
  const { p, settings, back } = useApp();
  const sentences = useMemo<ReflexSentence[]>(
    () =>
      catalog.flatMap((l) =>
        l.examples.map((ex) => ({
          text: ex.text,
          pinyin: ex.pinyin,
          translationVi: ex.translationVi,
          track: l.track,
          lessonTitle: l.title,
        })),
      ),
    [],
  );

  const [trackLabel, setTrackLabel] = useState("Tất cả");
  const [limitSec, setLimitSec] = useState(6);
  const [queue, setQueue] = useState<ReflexQuestion[] | null>(null);
  const [index, setIndex] = useState(0);
  const [leftMs, setLeftMs] = useState(0);
  const [picked, setPicked] = useState<string | null>(null);
  const [timedOut, setTimedOut] = useState(false);
  const [firstCorrect, setFirstCorrect] = useState(0);
  const [initialTotal, setInitialTotal] = useState(0);
  const [times, setTimes] = useState<number[]>([]);
  const [missed, setMissed] = useState<ReflexSentence[]>([]);
  const [autoNext, setAutoNext] = useState(true);
  const startAt = useRef(0);

  const current = queue && index < queue.length ? queue[index] : null;
  const resolved = picked !== null || timedOut;

  useEffect(() => () => silence(), []);

  useEffect(() => {
    if (!current || resolved) return;
    startAt.current = Date.now();
    const deadline = startAt.current + limitSec * 1000;
    setLeftMs(limitSec * 1000);
    listen(current.target.text, Math.max(0.9, settings?.audioRate || 1));

    const timer = setInterval(() => {
      const remain = Math.max(0, deadline - Date.now());
      setLeftMs(remain);
      if (remain === 0) {
        clearInterval(timer);
        setTimedOut(true);
        setMissed((prev) =>
          prev.some((s) => s.text === current.target.text)
            ? prev
            : [...prev, current.target],
        );
        setQueue((prev) =>
          prev ? scheduleSpacedRetry(prev, index, current, 2) : prev,
        );
      }
    }, 120);

    return () => clearInterval(timer);
  }, [current, resolved, index, limitSec, settings?.audioRate]);

  function start() {
    silence();
    const trackKey =
      trackLabel === "Tất cả"
        ? "all"
        : Object.keys(tracks).find((k) => tracks[k] === trackLabel) || "all";
    const items = buildReflexRound(sentences, trackKey, 8);
    setQueue(items);
    setInitialTotal(items.length);
    setIndex(0);
    setPicked(null);
    setTimedOut(false);
    setFirstCorrect(0);
    setTimes([]);
    setMissed([]);
  }

  function choose(text: string) {
    if (!current || resolved) return;
    silence();
    const elapsed = Math.max(100, Date.now() - startAt.current);
    setPicked(text);
    if (text === current.target.text) {
      setTimes((prev) => [...prev, elapsed]);
      if (!current.retry) setFirstCorrect((n) => n + 1);
    } else {
      setMissed((prev) =>
        prev.some((s) => s.text === current.target.text)
          ? prev
          : [...prev, current.target],
      );
      setQueue((prev) =>
        prev ? scheduleSpacedRetry(prev, index, current, 2) : prev,
      );
    }
  }

  const next = useCallback(() => {
    silence();
    setPicked(null);
    setTimedOut(false);
    setIndex((i) => i + 1);
  }, []);

  useEffect(() => {
    if (!autoNext || !current || picked !== current.target.text) return;
    const timer = setTimeout(next, 950);
    return () => clearTimeout(timer);
  }, [autoNext, current, picked, next]);

  // 1. Setup
  if (!queue) {
    return (
      <Page>
        <Card style={{ backgroundColor: p.mint, borderColor: p.jade }}>
          <T size={12} bold color={p.jade} style={{ letterSpacing: 1.4 }}>
            KHOA HỌC PHẢN XẠ NÃO BỘ · CHẠY CẢ NGOẠI TUYẾN
          </T>
          <T size={22} bold>
            Phản xạ giao tiếp {limitSec} giây
          </T>
          <Sub>
            Nghe câu nói thật (ẩn chữ) dưới áp lực nhẹ để chuyển từ dịch chậm
            sang phản xạ tự động. Câu sai tự hẹn nhắc lại sau 2 câu nữa.
          </Sub>
        </Card>

        <Head>Chọn chủ đề</Head>
        <Chips items={TRACK_LABELS} active={trackLabel} on={setTrackLabel} />

        <Head>Mốc áp lực thời gian</Head>
        <Chips
          items={["5 giây", "6 giây", "8 giây"]}
          active={limitSec + " giây"}
          on={(val) => setLimitSec(parseInt(val, 10))}
        />

        <B title="Bắt đầu luyện phản xạ" icon="zap" on={start} />
      </Page>
    );
  }

  // 2. Summary
  if (index >= queue.length) {
    const avgMs = times.length
      ? Math.round(times.reduce((a, b) => a + b, 0) / times.length)
      : null;
    const grade = reflexGrade(avgMs);

    return (
      <Page>
        <Card style={{ backgroundColor: missed.length ? p.sand : p.mint }}>
          <T center bold size={22} color={missed.length ? p.gold : p.jade}>
            {grade.title}
          </T>
          <T center bold size={34}>
            {avgMs !== null ? (avgMs / 1000).toFixed(1) + "s / câu" : "—"}
          </T>
          <Sub center>
            Đúng ngay lần đầu: {firstCorrect}/{initialTotal} câu. {grade.note}
          </Sub>
          <B title="Luyện lượt mới" icon="repeat" on={start} />
          <B kind="outline" title="Đổi tốc độ" on={() => setQueue(null)} />
          <B kind="ghost" title="Quay lại" on={back} />
        </Card>

        {missed.length > 0 && (
          <>
            <Head>Câu cần nghe lại ({missed.length})</Head>
            {missed.map((s) => (
              <Card key={s.text} style={{ padding: 14 }}>
                <Row>
                  <View style={{ flex: 1 }}>
                    <T bold size={18}>
                      {s.text}
                    </T>
                    <TonePinyin pinyin={s.pinyin} size={14} bold={false} />
                    <Sub>{s.translationVi}</Sub>
                  </View>
                  <Ear text={s.text} />
                </Row>
              </Card>
            ))}
          </>
        )}
      </Page>
    );
  }

  // 3. Active question
  if (!current) return null;
  const urgent = leftMs <= 2000 && !resolved;

  return (
    <Page>
      <Row style={{ justifyContent: "space-between" }}>
        <T bold color={p.jade}>
          {current.retry
            ? "Nhắc lại sau 2 câu"
            : `Câu ${index + 1} / ${queue.length}`}
        </T>
        <Row style={{ gap: 8 }}>
          <B
            kind={autoNext ? "jade" : "ghost"}
            icon="zap"
            title={autoNext ? "Tự tiếp" : "Dừng"}
            on={() => setAutoNext(!autoNext)}
          />
          <T bold size={22} color={urgent ? p.accent : p.jade}>
            {(leftMs / 1000).toFixed(1)}s
          </T>
        </Row>
      </Row>
      <Bar value={leftMs / (limitSec * 1000)} />

      <Card style={{ gap: 12 }}>
        <Sub center>Nghe kỹ câu nói ({current.target.lessonTitle})</Sub>
        <Row>
          <B
            flex={1}
            kind="jade"
            icon="volume-2"
            title="Nghe lại"
            on={() =>
              listen(
                current.target.text,
                Math.max(0.9, settings?.audioRate || 1),
              )
            }
          />
          <B
            kind="outline"
            title="Chậm"
            on={() => listen(current.target.text, 0.72)}
          />
        </Row>
      </Card>

      {current.choices.map((c, idx) => {
        const isTarget = c.text === current.target.text;
        const border = !resolved
          ? p.line
          : isTarget
            ? p.jade
            : picked === c.text
              ? p.accent
              : p.line;
        const bg = !resolved
          ? p.paper
          : isTarget
            ? p.mint
            : picked === c.text
              ? p.wash
              : p.paper;
        return (
          <Tap key={c.text} disabled={resolved} onPress={() => choose(c.text)}>
            <Card
              style={{
                padding: 14,
                borderColor: border,
                borderWidth: 1.5,
                backgroundColor: bg,
              }}
            >
              <Row>
                <T bold color={p.jade}>
                  {String.fromCharCode(65 + idx)}
                </T>
                <T bold size={16} style={{ flex: 1 }}>
                  {c.translationVi}
                </T>
              </Row>
            </Card>
          </Tap>
        );
      })}

      {resolved && (
        <Card
          style={{
            backgroundColor: picked === current.target.text ? p.mint : p.wash,
            gap: 10,
          }}
        >
          <T bold color={picked === current.target.text ? p.jade : p.accent}>
            {picked === current.target.text
              ? "Phản xạ chính xác!"
              : timedOut
                ? "Hết giờ! Sẽ nhắc lại câu này sau 2 câu nữa."
                : "Chưa đúng! Sẽ nhắc lại câu này sau 2 câu nữa."}
          </T>
          <T bold size={20}>
            {current.target.text}
          </T>
          <TonePinyin pinyin={current.target.pinyin} size={15} bold={false} />
          <Sub>{current.target.translationVi}</Sub>
          <B
            title={
              index + 1 === queue.length ? "Xem kết quả" : "Câu tiếp theo →"
            }
            on={next}
          />
        </Card>
      )}
    </Page>
  );
}
