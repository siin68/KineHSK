"use client";
import { useContext, useState } from "react";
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

type SubtitleLevel = 1 | 2 | 3 | 4;
const LEVELS: [SubtitleLevel, string][] = [
  [1, "1. Nghe mù"],
  [2, "2. Chỉ chữ Hán"],
  [3, "3. + Pinyin màu"],
  [4, "4. Đầy đủ"],
];

export function Reading({
  body,
  words,
  version,
  title,
  userId,
}: {
  body: LessonBody;
  words: Entry[];
  version: string;
  title: string;
  userId: string;
}) {
  const defaultPy = useContext(MediaSettings).showPinyin;
  const [level, setLevel] = useState<SubtitleLevel>(4);
  const [py, setPy] = useState(defaultPy);
  const [vi, setVi] = useState(true);
  const [large, size] = useState(false);
  const [peek, setPeek] = useState<Record<number, boolean>>({});

  function chooseLevel(next: SubtitleLevel) {
    setLevel(next);
    setPeek({});
    if (next === 1) {
      setPy(false);
      setVi(false);
    } else if (next === 2) {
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

  const parts = [...words].sort(
    (a, b) => b.word.simplified.length - a.word.simplified.length,
  );
  const pattern = new RegExp(
    "(" + parts.map((w) => w.word.simplified).join("|") + ")",
    "g",
  );
  return (
    <section className="panel stack">
      <h2>Mẫu câu và hội thoại</h2>
      <p>{body.grammar}</p>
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
      <div className="rail">
        <button
          type="button"
          className={py ? "active" : ""}
          onClick={() => {
            const next = !py;
            setPy(next);
            if (level === 1 && next) setLevel(3);
          }}
        >
          Pinyin
        </button>
        <button
          type="button"
          className={vi ? "active" : ""}
          onClick={() => {
            const next = !vi;
            setVi(next);
            if (level === 1 && next) setLevel(4);
          }}
        >
          Bản dịch
        </button>
        <button
          type="button"
          className={large ? "active" : ""}
          onClick={() => size(!large)}
        >
          Cỡ chữ +
        </button>
      </div>
      {level === 1 && (
        <small>
          Đang ở chế độ Nghe mù: bấm loa nghe trước rồi chạm vào từng câu để hé
          xem đáp án.
        </small>
      )}
      {body.examples.map((x, i) => {
        const blind = level === 1 && !peek[i];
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
                    {x.text.split(pattern).map((part, k) => {
                      const w = words.find((w) => w.word.simplified === part);
                      return w ? (
                        <Dialog key={k}>
                          <DialogTrigger className="text-primary underline decoration-dotted underline-offset-4 min-h-11">
                            {part}
                          </DialogTrigger>
                          <DialogContent>
                            <DialogTitle>{part}</DialogTitle>
                            <DialogDescription>
                              {w.pinyin} · {w.meaningVi}
                            </DialogDescription>
                            <div className="row">
                              <AudioButton text={part} />
                              <Save id={w.id} />
                              <Link
                                className="textlink"
                                href={"/words/" + w.id}
                              >
                                Xem từ
                              </Link>
                            </div>
                          </DialogContent>
                        </Dialog>
                      ) : (
                        part
                      );
                    })}
                  </div>
                  {(py || peek[i]) && (
                    <strong>
                      <TonePinyin pinyin={x.pinyin} />
                    </strong>
                  )}
                  {(vi || peek[i]) && <p>{x.translationVi}</p>}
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
