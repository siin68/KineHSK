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
  const [py, setPy] = useState(useContext(MediaSettings).showPinyin),
    [vi, setVi] = useState(true),
    [large, size] = useState(false);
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
      <div className="rail">
        <button className={py ? "active" : ""} onClick={() => setPy(!py)}>
          Pinyin
        </button>
        <button className={vi ? "active" : ""} onClick={() => setVi(!vi)}>
          Bản dịch
        </button>
        <button className={large ? "active" : ""} onClick={() => size(!large)}>
          Cỡ chữ +
        </button>
      </div>
      {body.examples.map((x, i) => (
        <div className="line" key={i}>
          <b className="number">{i < 4 ? (i % 2 ? "B" : "A") : "例"}</b>
          <div className="grow">
            <div lang="zh" style={{ fontSize: large ? "2rem" : "1.35rem" }}>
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
                        <Link className="textlink" href={"/words/" + w.id}>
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
            {py && (
              <strong>
                <TonePinyin pinyin={x.pinyin} />
              </strong>
            )}
            {vi && <p>{x.translationVi}</p>}
          </div>
          <AudioButton text={x.text} />
        </div>
      ))}
      <button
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
