"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import {
  ArrowRight,
  AudioLines,
  Gamepad2,
  Heart,
  Keyboard,
  Search,
  X,
} from "lucide-react";
import { usePinyinSelection } from "@/features/pinyin/selection";
import { searchable } from "@/lib/normalization";
import { requiredMatches } from "@/features/pronunciation/progress";
import { maxPicks, type PickedWord } from "@/features/pinyin/rules";
import type { TypingItem } from "./typing-list";
import type { saved } from "@/server/services/personal";
import type { Item } from "./speech-list";
import styles from "./game-picker.module.css";

type Props = {
  words: Awaited<ReturnType<typeof saved>>;
  speech: Item[];
  typing: TypingItem[];
  initialSource: PickedWord["source"];
  game: { selected: PickedWord[] } | null;
};
type Option = {
  key: string;
  ref: PickedWord;
  hanzi: string;
  pinyin: string;
  meaning: string;
  misses?: number;
  needsTone?: boolean;
};

export function GamePicker(props: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [open, set] = useState(!!props.game);
  useEffect(() => {
    if (open) dialog.current?.showModal();
  }, [open]);
  return (
    <>
      <button className="btn" onClick={() => set(true)}>
        <Gamepad2 size={20} /> Chơi Pinyin
      </button>
      <dialog
        ref={dialog}
        aria-labelledby="pick-title"
        className={styles.dialog}
        onClose={() => set(false)}
      >
        {open && <Picker {...props} close={() => dialog.current?.close()} />}
      </dialog>
    </>
  );
}

function Picker({
  words,
  speech,
  typing,
  initialSource,
  game,
  close,
}: Props & { close: () => void }) {
  const { busy, go, error, clear } = usePinyinSelection();
  const favorites: Option[] = words.map(({ sense: s }) => ({
    key: s.id,
    ref: { source: "favorite", id: s.id },
    hanzi: s.word.simplified,
    pinyin: s.pinyin,
    meaning: s.meaningVi,
  }));
  const mistakes: Option[] = speech
    .filter((w) => w.streak < requiredMatches)
    .map((w) => ({
      key: w.sense?.id ?? "speech:" + w.id,
      ref: { source: "speech", id: w.id },
      hanzi: w.hanzi,
      pinyin: w.pinyin,
      meaning: w.sense?.meaningVi ?? "Nhìn chữ, gõ Pinyin",
      misses: w.misses,
    }));
  const retype: Option[] = typing.map((w) => ({
    key: w.characterOnly ? "speech:" + w.card.id : w.card.id,
    ref: { source: "typing", id: w.card.id },
    hanzi: w.card.word.simplified,
    pinyin: w.card.pinyin,
    meaning: w.characterOnly ? "Nhìn chữ, gõ Pinyin" : w.card.meaningVi,
    misses: w.misses,
    needsTone: w.needsTone,
  }));
  const groups = { favorite: favorites, speech: mistakes, typing: retype };
  const options = [...favorites, ...mistakes, ...retype];
  const [selected, select] = useState(() => {
    const refs = new Set(game?.selected.map((w) => w.source + ":" + w.id));
    return new Map(
      options
        .filter((w) => refs.has(w.ref.source + ":" + w.ref.id))
        .map((w) => [w.key, w.ref]),
    );
  });
  const preferred = game?.selected[0]?.source ?? initialSource;
  const [source, switchTo] = useState<PickedWord["source"]>(
    groups[preferred].length
      ? preferred
      : (options[0]?.ref.source ?? preferred),
  );
  const [filter, search] = useState("");
  const list = useRef<HTMLDivElement>(null);
  const items = groups[source];
  const query = searchable(filter);
  const visible = items.filter((w) =>
    [w.hanzi, w.pinyin, w.meaning].some((v) => searchable(v).includes(query)),
  );
  const checked =
    visible.length > 0 && visible.every((w) => selected.has(w.key));
  const change = (rows: Option[], add: boolean) => {
    const next = new Map(selected);
    for (const w of rows) {
      if (add) next.set(w.key, w.ref);
      else next.delete(w.key);
    }
    clear();
    select(next);
  };
  return (
    <>
      <header className={styles.top}>
        <div className={styles.mark}>
          <Gamepad2 size={25} />
        </div>
        <div>
          <h2 id="pick-title">Chọn từ chơi Pinyin</h2>
          <p>Chọn từ ở một hoặc nhiều mục.</p>
        </div>
        <button className="icon" aria-label="Đóng" onClick={close}>
          <X size={21} />
        </button>
      </header>
      <div className={styles.tools}>
        <div className={styles.tabs} role="group" aria-label="Nguồn từ">
          {(["favorite", "speech", "typing"] as const).map((key) => (
            <button
              key={key}
              aria-pressed={source === key}
              onClick={() => {
                switchTo(key);
                search("");
                list.current?.scrollTo(0, 0);
              }}
            >
              {key === "favorite" ? (
                <Heart size={17} />
              ) : key === "typing" ? (
                <Keyboard size={17} />
              ) : (
                <AudioLines size={17} />
              )}
              {key === "favorite"
                ? "Yêu thích"
                : key === "speech"
                  ? "Cần sửa"
                  : "Gõ lại"}
              <b>{groups[key].length}</b>
            </button>
          ))}
        </div>
        <label className={styles.search}>
          <Search size={18} />
          <input
            type="search"
            aria-label="Tìm từ để chơi"
            placeholder="Chữ Hán, Pinyin, nghĩa…"
            value={filter}
            onChange={(e) => {
              search(e.target.value);
              list.current?.scrollTo(0, 0);
            }}
          />
        </label>
        <div className={styles.options}>
          <button
            className="textlink"
            disabled={busy || !visible.length}
            onClick={() => change(visible, !checked)}
          >
            {checked ? "Bỏ chọn" : "Chọn tất cả"} ({visible.length})
          </button>
          {selected.size > 0 && (
            <button
              className="textlink"
              disabled={busy}
              onClick={() => change(options, false)}
            >
              Bỏ chọn hết
            </button>
          )}
        </div>
      </div>
      <div className={styles.list} ref={list}>
        {visible.map((w) => (
          <label
            key={w.key}
            className={styles.word}
            data-picked={selected.has(w.key)}
          >
            <input
              type="checkbox"
              disabled={busy}
              checked={selected.has(w.key)}
              aria-label={"Chọn " + w.hanzi}
              onChange={(e) => change([w], e.target.checked)}
            />
            <b lang="zh">{w.hanzi}</b>
            <span>
              <strong>{w.pinyin}</strong>
              <small>{w.meaning}</small>
            </span>
            {w.misses && (
              <span className={styles.badge}>
                {source === "typing"
                  ? w.needsTone
                    ? "Số thanh"
                    : w.misses + " lượt"
                  : "Sai " + w.misses + " lần"}
              </span>
            )}
          </label>
        ))}
        {!visible.length && (
          <div className={styles.empty}>
            {items.length ? (
              "Không tìm thấy từ phù hợp."
            ) : source === "favorite" ? (
              <>
                <p>Nhấn trái tim cạnh từ bạn muốn chơi.</p>
                <Link href="/vocabulary" className="textlink">
                  Mở từ vựng
                </Link>
              </>
            ) : source === "typing" ? (
              <>
                <p>Chưa có từ gõ sai hoặc bỏ qua.</p>
                <Link className="textlink" href="/games/pinyin">
                  Mở trò chơi
                </Link>
              </>
            ) : (
              <>
                <p>Bạn chưa có từ cần sửa phát âm.</p>
                <Link href="/practice/speaking" className="textlink">
                  Đi luyện nói
                </Link>
              </>
            )}
          </div>
        )}
      </div>
      <footer className={styles.bottom}>
        {(error || selected.size > maxPicks) && (
          <p role="alert">
            {error || "Chọn tối đa " + maxPicks + " từ mỗi ván."}
          </p>
        )}
        <span aria-live="polite">
          Đã chọn <b>{selected.size} từ</b>
        </span>
        <button
          className="btn"
          disabled={busy || !selected.size || selected.size > maxPicks}
          onClick={() => go([...selected.values()])}
        >
          {busy ? "Đang mở…" : "Vào trò chơi"}
          <ArrowRight size={18} />
        </button>
      </footer>
    </>
  );
}
