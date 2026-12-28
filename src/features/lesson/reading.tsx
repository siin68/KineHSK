"use client";
import { useContext, useMemo, useState } from "react";
import { AudioButton, MediaSettings } from "./audio";
import { TonePinyin } from "./tone-text";
import { Save } from "./actions";
import {
  Dialog,
  DialogContent,
  DialogTitle,
  DialogTrigger,
  DialogDescription,
} from "@/components/ui/dialog";
import type { Entry } from "@/features/dictionary/words";
import type { LessonBody } from "./model";
import { local } from "./local";
import { toast } from "sonner";
import Link from "next/link";
import {
  alignSentence,
  type AlignEntry,
  type AlignedSpan,
} from "@/lib/meaning-align";

type SubtitleLevel = 1 | 2 | 3 | 4;
const LEVELS: [SubtitleLevel, string][] = [
  [1, "Nghe mù"],
  [2, "Chỉ chữ"],
  [3, "+ Pinyin"],
  [4, "Đầy đủ"],
];

const ALIGN_VARS = [
  "var(--align-0)",
  "var(--align-1)",
  "var(--align-2)",
  "var(--align-3)",
  "var(--align-4)",
  "var(--align-5)",
] as const;

function alignColor(pairId: number): string {
  return ALIGN_VARS[pairId % ALIGN_VARS.length];
}

function pairStyle(pairId: number | null, active: boolean) {
  if (pairId === null) return undefined;
  const color = alignColor(pairId);
  return {
    color,
    borderRadius: 5,
    padding: active ? "0 3px" : undefined,
    background: active
      ? `color-mix(in srgb, ${color} 18%, transparent)`
      : undefined,
    transition: "background-color 140ms ease",
  };
}

export function Reading({
  body,
  words,
  glossary,
  version,
  title,
  userId,
}: {
  body: LessonBody;
  words: Entry[];
  glossary?: AlignEntry[];
  version: string;
  title: string;
  userId: string;
}) {
  const defaultPy = useContext(MediaSettings).showPinyin;
  const [level, setLevel] = useState<SubtitleLevel>(4);
  const [py, setPy] = useState(defaultPy);
  const [vi, setVi] = useState(true);
  const [large, size] = useState(false);
  const [colorSync, setColorSync] = useState(true);
  const [peek, setPeek] = useState<Record<number, boolean>>({});
  const [activePair, setActivePair] = useState<{
    row: number;
    pairId: number;
  } | null>(null);

  function chooseLevel(next: SubtitleLevel) {
    setLevel(next);
    setPeek({});
    setActivePair(null);
    if (next === 1 || next === 2) {
      setPy(false);
      setVi(false);
    } else if (next === 3) {
      setPy(true);
      setVi(false);
    } else {
      setPy(true);
      setVi(true);
    }
  }

  const wordBySim = useMemo(
    () => new Map(words.map((w) => [w.word.simplified, w])),
    [words],
  );

  const alignEntries = useMemo<AlignEntry[]>(() => {
    const primary: AlignEntry[] = words.map((w) => ({
      simplified: w.word.simplified,
      pinyin: w.pinyin,
      meaningVi: w.meaningVi,
    }));
    if (!glossary?.length) return primary;
    const seen = new Set(primary.map((p) => p.simplified));
    return [...primary, ...glossary.filter((g) => !seen.has(g.simplified))];
  }, [words, glossary]);

  const alignedRows = useMemo(
    () =>
      body.examples.map((x) =>
        alignSentence(x.text, x.pinyin, x.translationVi, alignEntries),
      ),
    [body.examples, alignEntries],
  );

  const parts = useMemo(
    () =>
      [...words].sort(
        (a, b) => b.word.simplified.length - a.word.simplified.length,
      ),
    [words],
  );
  const pattern = useMemo(
    () =>
      parts.length
        ? new RegExp(
            "(" + parts.map((w) => w.word.simplified).join("|") + ")",
            "g",
          )
        : null,
    [parts],
  );

  const renderWordDialog = (
    w: Entry,
    label: string,
    key: number,
    pid: number | null,
    rowIdx: number,
    synced: boolean,
  ) => {
    const isActive =
      synced &&
      pid !== null &&
      activePair?.row === rowIdx &&
      activePair.pairId === pid;
    return (
      <Dialog key={key}>
        <DialogTrigger
          className={
            synced
              ? "underline decoration-dotted underline-offset-4 min-h-11"
              : "text-primary underline decoration-dotted underline-offset-4 min-h-11"
          }
          style={
            synced
              ? pid !== null
                ? pairStyle(pid, isActive)
                : { color: "var(--foreground)" }
              : undefined
          }
          onMouseEnter={
            synced && pid !== null
              ? () => setActivePair({ row: rowIdx, pairId: pid })
              : undefined
          }
          onMouseLeave={
            synced && pid !== null ? () => setActivePair(null) : undefined
          }
          onFocus={
            synced && pid !== null
              ? () => setActivePair({ row: rowIdx, pairId: pid })
              : undefined
          }
          onBlur={
            synced && pid !== null ? () => setActivePair(null) : undefined
          }
        >
          {label}
        </DialogTrigger>
        <DialogContent>
          <DialogTitle>{label}</DialogTitle>
          <DialogDescription>
            {w.pinyin} · {w.meaningVi}
          </DialogDescription>
          <div className="row">
            <AudioButton text={label} />
            <Save id={w.id} />
            <Link className="textlink" href={"/words/" + w.id}>
              Xem từ
            </Link>
          </div>
        </DialogContent>
      </Dialog>
    );
  };

  const renderAlignedInline = (
    spans: AlignedSpan[],
    rowIdx: number,
    isVi: boolean,
  ) =>
    spans.map((seg, idx) => {
      if (seg.pairId === null) return <span key={idx}>{seg.text}</span>;
      const pid = seg.pairId;
      const isActive = activePair?.row === rowIdx && activePair.pairId === pid;
      return (
        <span
          key={idx}
          style={{
            ...pairStyle(pid, isActive),
            fontWeight: isVi ? 600 : undefined,
            cursor: "default",
          }}
          title={
            seg.entry
              ? `${seg.entry.simplified} (${seg.entry.pinyin}) · ${seg.entry.meaningVi}`
              : undefined
          }
          onMouseEnter={() => setActivePair({ row: rowIdx, pairId: pid })}
          onMouseLeave={() => setActivePair(null)}
        >
          {seg.text}
        </span>
      );
    });

  return (
    <section className="panel stack">
      <h2>Mẫu câu và hội thoại</h2>
      <p>{body.grammar}</p>
      <div className="between">
        <div className="rail" role="group" aria-label="Bóc lớp phụ đề 4 mức">
          {LEVELS.map(([lv, label]) => (
            <button
              key={lv}
              type="button"
              className={level === lv ? "active" : ""}
              aria-pressed={level === lv}
              onClick={() => chooseLevel(lv)}
            >
              {label}
            </button>
          ))}
        </div>
        <div className="row">
          <button
            type="button"
            className={colorSync ? "choice" : "textlink"}
            aria-pressed={colorSync}
            title="Khớp màu chữ Hán, Pinyin và nghĩa tiếng Việt theo từng từ"
            onClick={() => {
              setColorSync(!colorSync);
              setActivePair(null);
            }}
          >
            Khớp màu
          </button>
          <button
            type="button"
            className={large ? "choice" : "textlink"}
            aria-pressed={large}
            onClick={() => size(!large)}
          >
            Cỡ chữ +
          </button>
        </div>
      </div>
      {level === 1 && (
        <small>
          Đang ở chế độ Nghe mù: bấm loa nghe trước rồi chạm vào từng câu để hé
          xem đáp án.
        </small>
      )}
      {body.examples.map((x, i) => {
        const blind = level === 1 && !peek[i];
        const showVi = vi || Boolean(peek[i]);
        const showPy = py || Boolean(peek[i]);
        const aligned = alignedRows[i];
        const useSync = colorSync && showVi && aligned.pairCount > 0;
        return (
          <div className="line" key={i}>
            <b className="number">{i < 4 ? (i % 2 ? "B" : "A") : "例"}</b>
            <div className="grow">
              {blind ? (
                <button
                  type="button"
                  className="textlink"
                  onClick={() => setPeek((prev) => ({ ...prev, [i]: true }))}
                >
                  Đang ẩn chữ để luyện nghe · Bấm để hé xem câu {i + 1}
                </button>
              ) : (
                <>
                  <div
                    lang="zh"
                    style={{ fontSize: large ? "2rem" : "1.35rem" }}
                  >
                    {useSync
                      ? aligned.hanzi.map((seg, k) => {
                          const w = wordBySim.get(seg.text);
                          if (w) {
                            return renderWordDialog(
                              w,
                              seg.text,
                              k,
                              seg.pairId,
                              i,
                              true,
                            );
                          }
                          if (seg.pairId !== null) {
                            const pid = seg.pairId;
                            const isActive =
                              activePair?.row === i &&
                              activePair.pairId === pid;
                            return (
                              <span
                                key={k}
                                className="underline decoration-dotted underline-offset-4"
                                style={{
                                  ...pairStyle(pid, isActive),
                                  cursor: "default",
                                }}
                                title={
                                  seg.entry
                                    ? `${seg.entry.simplified} (${seg.entry.pinyin}) · ${seg.entry.meaningVi}`
                                    : undefined
                                }
                                onMouseEnter={() =>
                                  setActivePair({ row: i, pairId: pid })
                                }
                                onMouseLeave={() => setActivePair(null)}
                              >
                                {seg.text}
                              </span>
                            );
                          }
                          return <span key={k}>{seg.text}</span>;
                        })
                      : (pattern ? x.text.split(pattern) : [x.text]).map(
                          (part, k) => {
                            const w = wordBySim.get(part);
                            return w
                              ? renderWordDialog(w, part, k, null, i, false)
                              : part;
                          },
                        )}
                  </div>
                  {showPy && (
                    <strong
                      style={
                        useSync
                          ? { color: "var(--muted-foreground)" }
                          : undefined
                      }
                    >
                      {useSync ? (
                        renderAlignedInline(aligned.pinyin, i, false)
                      ) : (
                        <TonePinyin pinyin={x.pinyin} />
                      )}
                    </strong>
                  )}
                  {showVi && (
                    <p>
                      {useSync
                        ? renderAlignedInline(aligned.vi, i, true)
                        : x.translationVi}
                    </p>
                  )}
                </>
              )}
            </div>
            <AudioButton text={x.text} />
          </div>
        );
      })}
      <button
        type="button"
        className="textlink"
        onClick={async () => {
          try {
            await local.lessons.put({
              userId,
              version,
              title,
              text: [
                body.grammar,
                ...words.map((w) =>
                  [w.word.simplified, w.pinyin, w.meaningVi].join(" · "),
                ),
                ...body.examples.map((x) =>
                  [x.text, x.pinyin, x.translationVi].join(" · "),
                ),
              ].join("\n"),
            });
            toast.success("Đã lưu bản đọc ngoại tuyến");
          } catch {
            toast.error("Không lưu được trên thiết bị.");
          }
        }}
      >
        Tải bài để đọc ngoại tuyến
      </button>
    </section>
  );
}
