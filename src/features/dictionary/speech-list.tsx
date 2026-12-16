"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useRef } from "react";
import {
  ArrowRight,
  Check,
  Mic,
  Search,
  ChevronLeft,
  AudioLines,
} from "lucide-react";
import { Empty } from "@/components/common";
import { Recorder } from "@/features/work/practice";
import { AudioButton } from "@/features/lesson/audio";
import { Save } from "@/features/lesson/actions";
import { requiredMatches } from "@/features/pronunciation/progress";
import type { pronunciationList } from "@/server/services/pronunciation";
import { latinKeys } from "@/features/pinyin/rules";
import styles from "./notebook.module.css";

export type Item = Awaited<ReturnType<typeof pronunciationList>>[number];
export function SpeechList({
  items,
  fixed,
}: {
  items: Item[];
  fixed: boolean;
}) {
  const router = useRouter();
  const [query, search] = useState("");
  const [choice, pick] = useState("");
  const [sentence, toggle] = useState(false);
  const [filter, choose] = useState<"any" | "sound" | "tone">("any");
  const panel = useRef<HTMLDivElement>(null);
  const all = items.filter((w) =>
    fixed ? w.streak >= requiredMatches : w.streak < requiredMatches,
  );
  const rows = all
    .filter(
      (w) =>
        filter === "any" || (filter === "tone" ? w.toneMisses : w.soundMisses),
    )
    .filter((w) =>
      [w.hanzi, w.pinyin, latinKeys(w.pinyin), w.sense?.meaningVi]
        .join(" ")
        .toLowerCase()
        .includes(query.trim().toLowerCase()),
    );
  const item = items.find((w) => w.id === choice);
  function select(w?: Item) {
    pick(w?.id ?? "");
    toggle(false);
    requestAnimationFrame(() => {
      panel.current?.scrollIntoView({ block: "start" });
      panel.current?.focus({ preventScroll: true });
    });
  }
  if (item) {
    const cursor = rows.findIndex((w) => w.id === choice);
    const next = rows[cursor + 1] ?? rows.find((w) => w.id !== choice);
    const done = item.streak === requiredMatches;
    const context = !!item.sentence && !!item.sentencePinyin;
    const model =
      sentence && context
        ? { text: item.sentence!, pinyin: item.sentencePinyin! }
        : { text: item.hanzi, pinyin: item.pinyin };
    return (
      <div tabIndex={-1} ref={panel} className={styles.focus}>
        <div className="between">
          <button className="textlink" onClick={() => select()}>
            <ChevronLeft size={17} />
            Danh sách
          </button>
          {next && (
            <button className="textlink" onClick={() => select(next)}>
              Từ tiếp theo
              <ArrowRight size={17} />
            </button>
          )}
        </div>
        <section className={"panel stack " + styles.lesson}>
          <div className="between">
            <div className={styles.progress} role="status">
              {Array.from({ length: requiredMatches }, (_, i) => (
                <span key={i} data-met={item.streak > i}>
                  {item.streak > i ? <Check size={14} /> : i + 1}
                </span>
              ))}
              <b>{done ? "Đã sửa" : item.streak + "/2 lượt đúng liên tiếp"}</b>
            </div>
            {item.sense && <Save id={item.sense.id} />}
          </div>
          <div className={styles.hero}>
            <div className="han" lang="zh">
              {item.hanzi}
            </div>
            <strong>{item.pinyin}</strong>
            {item.sense && <p>{item.sense.meaningVi}</p>}
            <History item={item} />
          </div>
          {context && (
            <div className={styles.modes}>
              <button aria-pressed={!sentence} onClick={() => toggle(false)}>
                Đọc từ
              </button>
              <button aria-pressed={sentence} onClick={() => toggle(true)}>
                Đọc trong câu
              </button>
            </div>
          )}
          {sentence && (
            <div className={styles.example}>
              <h2 lang="zh">{model.text}</h2>
              <strong>{model.pinyin}</strong>
              <p>{item.translationVi}</p>
            </div>
          )}
          <AudioButton key={model.text} full text={model.text} />
          <small>
            {sentence
              ? "Đọc cả câu. Chỉ từ đang luyện được tính vào tiến độ."
              : "Đọc rõ từ trên rồi dừng ghi âm. Bật chấm tự động để cập nhật tiến độ."}
          </small>
          <Recorder
            key={item.id + String(sentence)}
            compact
            id={item.id}
            target={model}
            source={{ kind: "retry", id: item.id, sentence }}
            onSaved={() => router.refresh()}
          />
          {done && (
            <div className={styles.success}>
              <Check size={21} />
              <b>Bạn đã đọc đúng hai lần liên tiếp.</b>
            </div>
          )}
          <div className="row">
            {next && (
              <button className="btn" onClick={() => select(next)}>
                Luyện từ khác
                <ArrowRight size={17} />
              </button>
            )}
            <button className="btn outline" onClick={() => select()}>
              Về danh sách
            </button>
          </div>
        </section>
      </div>
    );
  }
  return (
    <div ref={panel} tabIndex={-1} className={"stack " + styles.focus}>
      <div className={styles.banner}>
        <div>
          <h2>{fixed ? "Những từ bạn đã sửa" : "Luyện lại từ hay sai"}</h2>
          <p>
            {fixed
              ? "Nếu mắc lại lỗi, từ đó sẽ trở về mục Cần sửa."
              : "Từ sai nhiều lần được xếp trước. Đọc đúng hai lần liên tiếp để chuyển sang Đã sửa. Lượt chưa rõ giữ nguyên tiến độ."}
          </p>
        </div>
        {rows.length > 0 && (
          <button className="btn" onClick={() => select(rows[0])}>
            <Mic size={18} />
            Luyện ngay
          </button>
        )}
      </div>
      {all.length > 0 && (
        <>
          <div className={styles.filters}>
            <label>
              <Search size={17} />
              <input
                aria-label="Tìm từ cần luyện"
                placeholder="Tìm chữ Hán, Pinyin, nghĩa…"
                value={query}
                onChange={(e) => search(e.target.value)}
              />
            </label>
            <div className="rail">
              <button
                aria-pressed={filter === "any"}
                className={filter === "any" ? "active" : ""}
                onClick={() => choose("any")}
              >
                Tất cả
              </button>
              <button
                aria-pressed={filter === "sound"}
                className={filter === "sound" ? "active" : ""}
                onClick={() => choose("sound")}
              >
                Sai âm
              </button>
              <button
                aria-pressed={filter === "tone"}
                className={filter === "tone" ? "active" : ""}
                onClick={() => choose("tone")}
              >
                Sai thanh
              </button>
            </div>
          </div>
          {rows.length === 0 && <p role="status">Không tìm thấy từ phù hợp.</p>}
          {rows.map((w) => (
            <div className={"panel " + styles.entry} key={w.id}>
              <div className={styles.row}>
                <div className={styles.identity}>
                  {w.sense ? (
                    <Link href={"/words/" + w.sense.id} lang="zh">
                      {w.hanzi}
                    </Link>
                  ) : (
                    <span lang="zh">{w.hanzi}</span>
                  )}
                  <div>
                    <strong>{w.pinyin}</strong>
                    <p>{w.sense?.meaningVi}</p>
                  </div>
                </div>
                <div className={styles.tools}>
                  <AudioButton text={w.hanzi} />
                  {w.sense && <Save id={w.sense.id} />}
                </div>
              </div>
              <History item={w} />
              {w.sentence && <small lang="zh">{w.sentence}</small>}
              <div className={styles.bottom}>
                <span>{fixed ? "Đã sửa" : w.streak + "/2 lượt đúng"}</span>
                <button
                  className="btn alt"
                  aria-label={"Luyện lại " + w.hanzi}
                  onClick={() => select(w)}
                >
                  <AudioLines size={17} />
                  Luyện lại
                </button>
              </div>
            </div>
          ))}
        </>
      )}
      {all.length === 0 && (
        <Empty
          text={
            fixed
              ? "Chưa có từ nào đạt hai lần đúng liên tiếp."
              : "Bạn chưa có từ cần sửa. Khi chấm phát âm, các lỗi đủ rõ sẽ tự vào đây."
          }
          action={fixed ? "Xem từ cần sửa" : "Đi luyện nói"}
          href={fixed ? "/notebook?tab=speech" : "/practice/speaking"}
        />
      )}
    </div>
  );
}
function History({ item }: { item: Item }) {
  return (
    <div className={styles.history}>
      <b>{item.misses} lượt cần sửa</b>
      {item.soundMisses > 0 && <span>Sai âm · {item.soundMisses}</span>}
      {item.toneMisses > 0 && <span>Sai thanh · {item.toneMisses}</span>}
    </div>
  );
}
