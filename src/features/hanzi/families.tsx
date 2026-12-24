"use client";

import { useState } from "react";
import Link from "next/link";
import { GitBranch } from "lucide-react";
import type { RadicalFamily } from "@/lib/families";
import { AudioButton } from "@/features/lesson/audio";
import { TonePinyin } from "@/features/lesson/tone-text";
import styles from "./families.module.css";

export function RadicalFamilies({ families }: { families: RadicalFamily[] }) {
  const [selected, setSelected] = useState(families[0]?.radical ?? "");
  const [showAll, setShowAll] = useState(false);

  if (!families.length) return null;
  const visible = showAll ? families : families.slice(0, 14);
  const current = families.find((f) => f.radical === selected) ?? families[0];

  return (
    <section className={"panel " + styles.wrap} aria-label="Họ chữ cùng bộ thủ">
      <div className="between">
        <div>
          <h2 className="row">
            <GitBranch size={20} /> Họ chữ cùng bộ thủ (Học 1 biết nhiều)
          </h2>
          <small>
            Chọn một bộ thủ để nhìn toàn bộ chữ và từ ghép chung họ trong giáo
            trình KineHSK.
          </small>
        </div>
        {families.length > 14 && (
          <button
            type="button"
            className="textlink"
            onClick={() => setShowAll(!showAll)}
          >
            {showAll ? "Thu gọn" : `Xem đủ ${families.length} bộ`}
          </button>
        )}
      </div>

      <div className={styles.pills} role="group" aria-label="Chọn bộ thủ">
        {visible.map((f) => (
          <button
            key={f.radical}
            type="button"
            className={styles.pill}
            data-active={current.radical === f.radical}
            onClick={() => setSelected(f.radical)}
          >
            <span className={styles.rad} lang="zh-Hans">
              {f.radical}
            </span>
            <span>
              {f.meaningVi || "bộ thủ"} ({f.words.length})
            </span>
          </button>
        ))}
      </div>

      <div className="stack">
        <div className="between">
          <strong>
            Bộ <span lang="zh-Hans">{current.radical}</span>
            {current.meaningVi ? ` (${current.meaningVi})` : ""} ·{" "}
            {current.chars.length} chữ · {current.words.length} từ
          </strong>
          <div className="row">
            {current.chars.slice(0, 10).map((ch) => (
              <Link
                key={ch}
                href={"/hanzi/" + encodeURIComponent(ch)}
                className="chip"
                lang="zh-Hans"
              >
                {ch}
              </Link>
            ))}
          </div>
        </div>

        <div className={styles.words}>
          {current.words.map((w) => (
            <div
              key={w.id || w.simplified + w.pinyin}
              className={styles.wordCard}
            >
              <div className={styles.wordMain}>
                {w.id ? (
                  <Link
                    href={"/words/" + encodeURIComponent(w.id)}
                    className={styles.zh}
                    lang="zh-Hans"
                  >
                    {w.simplified}
                  </Link>
                ) : (
                  <span className={styles.zh} lang="zh-Hans">
                    {w.simplified}
                  </span>
                )}
                <strong>
                  <TonePinyin pinyin={w.pinyin} />
                </strong>
                <small>{w.meaningVi}</small>
              </div>
              <AudioButton text={w.simplified} />
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
