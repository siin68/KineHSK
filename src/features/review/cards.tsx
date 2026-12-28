"use client";
import { useState, useEffectEvent, useEffect, useRef } from "react";
import { useQuery } from "@tanstack/react-query";
import { TaskCard } from "@/features/lesson/task-card";
import { Undo2 } from "lucide-react";
import type { due } from "@/server/services/reviews";
import { Heading, Empty } from "@/components/common";
import { api, message, ApiError } from "@/lib/client";
import { AudioButton } from "@/features/lesson/audio";
import { TonePinyin } from "@/features/lesson/tone-text";
import { examplesFor } from "@/features/lesson/memory-model";
import { Recorder } from "@/features/work/practice";
import { local } from "@/features/lesson/local";
import { toast } from "sonner";
import { Save } from "@/features/lesson/actions";
type Queue = Awaited<ReturnType<typeof due>>;
function interval(ms: number) {
  return ms < 3600000
    ? Math.ceil(ms / 60000) + " phút"
    : ms < 86400000
      ? Math.round(ms / 3600000) + " giờ"
      : Math.round(ms / 86400000) + " ngày";
}
export function Review({
  initial,
  userId,
  book,
}: {
  initial: Queue;
  userId: string;
  book?: string;
}) {
  const { data, refetch } = useQuery({
    queryKey: [userId, "due", book],
    queryFn: () =>
      api<Queue>(
        "reviews/due" + (book ? "?book=" + encodeURIComponent(book) : ""),
      ),
    initialData: initial,
    refetchOnWindowFocus: false,
    staleTime: 30000,
  });
  const [open, flip] = useState(false),
    [last, setLast] = useState<{ id: string; version: number } | null>(null),
    [count, setCount] = useState(0),
    [error, setError] = useState(""),
    [busy, wait] = useState(false);
  const [pending, queued] = useState<string[]>([]);
  useEffect(() => {
    let live = true;
    const read = () => {
      void local.reviews
        .where("userId")
        .equals(userId)
        .toArray()
        .then((rows) => {
          if (live) queued(rows.map((r) => r.cardId));
        })
        .catch(() => {});
    };
    read();
    window.addEventListener("kine-reviews-changed", read);
    return () => {
      live = false;
      window.removeEventListener("kine-reviews-changed", read);
    };
  }, [userId]);
  const ready = data.filter((c) => !pending.includes(c.id));
  const id = useRef(""),
    card = ready[0],
    s = card?.sense;
  const speech =
    card?.direction === "SAY" ? examplesFor(s.word.simplified, s.examples) : [];
  const phrase = speech.length
    ? speech[Math.max(0, card.version - 1) % speech.length]
    : null;
  const offline = ready.filter(
    (c) => c.direction === "READ" || c.direction === "RECALL",
  );
  async function act(rating: number) {
    const target = rating === 0 ? last : card;
    if (busy || !target || (rating && !open)) return;
    wait(true);
    setError("");
    try {
      id.current ||= crypto.randomUUID();
      if (rating && !navigator.onLine) {
        await local.transaction("rw", local.reviews, local.decks, async () => {
          await local.reviews.add({
            cardId: target.id,
            userId,
            requestId: id.current,
            expectedVersion: target.version,
            rating,
            created: Date.now(),
          });
          await local.decks.delete(target.id);
        });
        id.current = "";
        queued((prev) => [...prev, target.id]);
        setLast(null);
        flip(false);
        window.dispatchEvent(new Event("kine-sync"));
        return;
      }
      const result = await api<{ version: number }>(
        "reviews/" + target.id + (rating ? "/rate" : "/undo"),
        {
          requestId: id.current,
          expectedVersion: target.version,
          rating: rating || undefined,
        },
      );
      id.current = "";
      await local.decks.delete(target.id).catch(() => {});
      flip(false);
      setCount((n) => n + (rating ? 1 : -1));
      setLast(rating ? { id: target.id, version: result.version } : null);
      const refreshed = await refetch();
      if (refreshed.error) setError("Chưa tải được lịch mới.");
    } catch (e) {
      setError(message(e));
      if (e instanceof ApiError && e.status === 409) {
        id.current = "";
        setLast(null);
      }
    } finally {
      wait(false);
    }
  }
  const press = useEffectEvent((e: KeyboardEvent) => {
    const target = e.target as HTMLElement | null;
    if (
      e.ctrlKey ||
      e.metaKey ||
      e.altKey ||
      e.repeat ||
      (card?.direction === "SAY" && !!target?.closest("audio, button")) ||
      ["INPUT", "SELECT", "TEXTAREA"].includes(target?.tagName ?? "")
    )
      return;
    if (
      (e.code === "Space" ||
        (e.key === "Enter" && !target?.closest("button, a"))) &&
      !open &&
      card
    ) {
      e.preventDefault();
      flip(true);
      return;
    }
    if (e.key === "r" || e.key === "R") {
      const btn = document.querySelector<HTMLButtonElement>(
        ".task .audio button",
      );
      if (btn) {
        e.preventDefault();
        btn.click();
      }
      return;
    }
    if ((e.key === "z" || e.key === "Z") && last && !busy) {
      e.preventDefault();
      void act(0);
      return;
    }
    if (open && /^[1-4]$/.test(e.key)) {
      e.preventDefault();
      void act(Number(e.key));
    }
  });
  useEffect(() => {
    window.addEventListener("keydown", press);
    return () => window.removeEventListener("keydown", press);
  }, []);
  return (
    <div className="narrow">
      <Heading
        title="Ôn tập"
        sub={
          "Đã ôn " + count + " · Còn " + ready.length + " thẻ trong lượt này"
        }
        back={book ? "/notebook" : "/dashboard"}
      >
        {last && (
          <button
            className="btn outline"
            disabled={busy}
            onClick={() => act(0)}
          >
            <Undo2 />
            Hoàn tác
          </button>
        )}
      </Heading>
      {pending.length > 0 && (
        <p role="status">
          {pending.length} thẻ chờ đồng bộ. Lịch mới được tính theo giờ máy chủ
          khi kết nối lại.
        </p>
      )}
      {error && (
        <div className="stack">
          <p role="alert">{error}</p>
          <button
            className="btn alt"
            onClick={() => {
              flip(false);
              void refetch();
              setError("");
            }}
          >
            Tải lại lịch
          </button>
        </div>
      )}
      {!card ? (
        <Empty
          text={
            count
              ? "Bạn đã ôn hết lượt này. Hãy trở lại khi thẻ tiếp theo đến hạn."
              : "Chưa có thẻ đến hạn trong giới hạn hôm nay."
          }
          href="/vocabulary"
          action="Thêm thẻ"
        />
      ) : (
        <div className="stack">
          <TaskCard>
            <small>
              FSRS ·{" "}
              {card.direction === "SAY"
                ? "Nói trọn câu"
                : card.direction === "READ"
                  ? "Đọc chữ và nhớ nghĩa"
                  : card.direction === "RECALL"
                    ? "Nhớ chữ Hán"
                    : "Nghe và nhớ nghĩa"}
            </small>
            {card.direction === "SAY" ? (
              <>
                <h2>{phrase?.translationVi ?? s.meaningVi}</h2>
                <p>
                  {phrase
                    ? "Nói với từ mang nghĩa “" +
                      s.meaningVi +
                      "” rồi lật thẻ để đối chiếu."
                    : "Hãy đặt câu với từ có nghĩa này."}
                </p>
                <Recorder
                  compact
                  key={card.id}
                  id={s.id}
                  target={phrase ?? undefined}
                  source={{ kind: "example", id: s.id }}
                  revealed={open}
                />
              </>
            ) : card.direction === "LISTEN" ? (
              <AudioButton full text={s.word.simplified} />
            ) : card.direction === "RECALL" ? (
              <button
                type="button"
                className="text-inherit"
                onClick={() => !open && flip(true)}
              >
                <h2>{s.meaningVi}</h2>
              </button>
            ) : (
              <button
                type="button"
                className="han text-inherit"
                onClick={() => !open && flip(true)}
              >
                {s.word.simplified}
              </button>
            )}
            {open ? (
              <div className="stack items-center review-answer">
                <div className="row">
                  <h2>
                    <span lang="zh">{s.word.simplified}</span> ·{" "}
                    <TonePinyin pinyin={s.pinyin} />
                  </h2>
                  <AudioButton text={s.word.simplified} />
                </div>
                <h3>{s.meaningVi}</h3>
                {phrase ? (
                  <>
                    <h2 lang="zh">{phrase.text}</h2>
                    <p>
                      <TonePinyin pinyin={phrase.pinyin} />
                    </p>
                    <AudioButton text={phrase.text} full />
                    <small>
                      Tự đánh giá câu bạn vừa nói. Có thể diễn đạt khác nếu đúng
                      ý và dùng được từ này.
                    </small>
                  </>
                ) : (
                  s.examples[0] && (
                    <p>
                      {s.examples[0].text}
                      <br />
                      {s.examples[0].translationVi}
                    </p>
                  )
                )}
                <Save id={s.id} />
              </div>
            ) : (
              <button className="btn" onClick={() => flip(true)}>
                Lật thẻ · Space
              </button>
            )}
          </TaskCard>
          {!open && offline.length > 0 && (
            <button
              className="textlink"
              onClick={async () => {
                try {
                  const deck = offline.map((c) => {
                    const s = c.sense;
                    return {
                      userId,
                      cardId: c.id,
                      version: c.version,
                      front:
                        c.direction === "READ"
                          ? s.word.simplified
                          : s.meaningVi,
                      back: [s.word.simplified, s.pinyin, s.meaningVi].join(
                        " · ",
                      ),
                    };
                  });
                  await local.decks.bulkPut(deck);
                  toast.success(
                    "Đã tải " +
                      deck.length +
                      " thẻ chữ và nghĩa để ôn ngoại tuyến.",
                  );
                } catch {
                  setError(
                    "Chưa lưu được thẻ. Kiểm tra dung lượng trình duyệt.",
                  );
                }
              }}
            >
              Tải thẻ để ôn ngoại tuyến
            </button>
          )}
          {open && (
            <div className="review-grades grid grid-cols-2 sm:grid-cols-4 gap-3">
              {["Học lại", "Khó", "Nhớ", "Dễ"].map((label, i) => (
                <button
                  key={label}
                  className="tile"
                  disabled={busy}
                  onClick={() => act(i + 1)}
                >
                  <strong>
                    {i + 1} · {label}
                  </strong>
                  <small>{interval(card.intervals[i])}</small>
                </button>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
