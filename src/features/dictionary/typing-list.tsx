"use client";

import Link from "next/link";
import { useState } from "react";
import { Keyboard, Search } from "lucide-react";
import { Empty } from "@/components/common";
import { AudioButton } from "@/features/lesson/audio";
import { Save } from "@/features/lesson/actions";
import { RetryTyping } from "@/features/pinyin/selection";
import { typingKeys } from "@/features/pinyin/rules";
import { searchable } from "@/lib/normalization";
import type { typingList } from "@/server/services/pinyin-mistakes";
import styles from "./notebook.module.css";

export type TypingItem = Awaited<ReturnType<typeof typingList>>[number];
const modes = {
  all: "Tất cả",
  wrong: "Sai chữ",
  needsTone: "Sai thanh",
  skips: "Bỏ qua",
} as const;

export function TypingList({ items }: { items: TypingItem[] }) {
  const [query, search] = useState("");
  const [mode, choose] = useState<keyof typeof modes>("all");
  const rows = items.filter((item) => {
    const { card } = item;
    return (
      (mode === "all" || item[mode]) &&
      [card.word.simplified, card.pinyin, card.meaningVi].some((s) =>
        searchable(s).includes(searchable(query)),
      )
    );
  });
  if (!items.length)
    return (
      <Empty
        text="Không còn từ cần gõ lại. KineHSK sẽ lưu những từ bạn gõ sai hoặc bỏ qua khi chơi."
        href="/games/pinyin"
        action="Chơi Pinyin"
      />
    );
  return (
    <>
      <div className={styles.banner}>
        <div>
          <h2>Cần gõ lại</h2>
          <p>
            Gõ đúng một lần để bỏ từ khỏi danh sách. Nếu từng sai thanh, hãy gõ
            đúng cả số thanh.
          </p>
        </div>
        {rows.length > 0 && <RetryTyping ids={rows.map((w) => w.card.id)} />}
      </div>
      <div className={styles.filters}>
        <label>
          <Search size={17} />
          <input
            aria-label="Tìm từ cần gõ lại"
            placeholder="Chữ Hán, Pinyin, nghĩa…"
            value={query}
            onChange={(e) => search(e.target.value)}
          />
        </label>
        <div className={"rail " + styles.typeFilters}>
          {(Object.keys(modes) as (keyof typeof modes)[]).map((m) => (
            <button
              key={m}
              aria-pressed={mode === m}
              className={mode === m ? "active" : ""}
              onClick={() => choose(m)}
            >
              {modes[m]}
            </button>
          ))}
        </div>
      </div>
      {rows.length === 0 && <p role="status">Không tìm thấy từ phù hợp.</p>}
      {rows.map((w) => {
        const { card } = w;
        const text = card.word.simplified;
        return (
          <article className={"panel " + styles.entry} key={card.id}>
            <div className={styles.row}>
              <div className={styles.identity}>
                {w.characterOnly ? (
                  <span lang="zh">{text}</span>
                ) : (
                  <Link lang="zh" href={"/words/" + card.id}>
                    {text}
                  </Link>
                )}
                <div>
                  <strong>{card.pinyin}</strong>
                  {!w.characterOnly && <p>{card.meaningVi}</p>}
                </div>
              </div>
              <div className={styles.tools}>
                <AudioButton text={text} />
                {!w.characterOnly && <Save id={card.id} />}
              </div>
            </div>
            <div className={styles.row}>
              <div className={styles.history}>
                {w.wrong > 0 && <span>Sai chữ · {w.wrong}</span>}
                {w.toneErrors > 0 && <span>Sai thanh · {w.toneErrors}</span>}
                {w.skips > 0 && <b>Bỏ qua · {w.skips}</b>}
              </div>
              <span className={styles.keys}>
                <Keyboard size={17} /> Gõ{" "}
                <bdi>{typingKeys(card, w.needsTone)}</bdi>
              </span>
            </div>
          </article>
        );
      })}
    </>
  );
}
