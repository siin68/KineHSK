"use client";
import Link from "next/link";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { useQueryClient } from "@tanstack/react-query";
import { Heading, Empty } from "@/components/common";
import { LookupTabs } from "@/components/section-tabs";
import { api, download, notify } from "@/lib/client";
import { csv } from "@/lib/normalization";
import { WordLine } from "./words";
import type { saved, books } from "@/server/services/personal";
import { CheckCheck, Heart, AudioLines, Layers, Keyboard } from "lucide-react";
import { Recall } from "@/features/lesson/recall";
import { requiredMatches } from "@/features/pronunciation/progress";
import { SpeechList, type Item } from "./speech-list";
import { GamePicker } from "./game-picker";
import { TypingList, type TypingItem } from "./typing-list";
import type { PickedWord } from "@/features/pinyin/rules";
import styles from "./notebook.module.css";
export function Notebook({
  words,
  sets,
  tab,
  speech,
  typing,
  showPinyin,
  game,
}: {
  words: Awaited<ReturnType<typeof saved>>;
  sets: Awaited<ReturnType<typeof books>>;
  tab: "favorites" | "speech" | "fixed" | "typing";
  typing: TypingItem[];
  speech: Item[];
  showPinyin: boolean;
  game: { selected: PickedWord[] } | null;
}) {
  const router = useRouter();
  const client = useQueryClient();
  const [study, practice] = useState(false);
  const pending = speech.filter((w) => w.streak < requiredMatches).length;
  const [active, select] = useState(""),
    [filter, setFilter] = useState("");
  const book = sets.find((s) => s.id === active);
  const rows = (book?.items ?? words)
    .map((s) => ({
      sense: s.sense,
      entry: words.find((w) => w.senseId === s.senseId),
    }))
    .filter(({ sense, entry }) =>
      [
        sense.word.simplified,
        sense.meaningVi,
        sense.pinyin,
        entry?.note,
        entry?.tag,
      ]
        .join(" ")
        .toLowerCase()
        .includes(filter.trim().toLowerCase()),
    );
  async function edit(action: string, bookId?: string, ids?: string[]) {
    const title = ["rename", "create"].includes(action)
      ? prompt("Tên bộ từ", action === "rename" ? book?.title : "")?.trim()
      : undefined;
    if (
      (["rename", "create"].includes(action) && !title) ||
      (action === "delete" &&
        !confirm("Xóa bộ này? Các thẻ đã lên lịch vẫn được giữ."))
    )
      return;
    try {
      await api("me/notebooks", { action, title, bookId, ids });
      toast.success("Đã cập nhật bộ từ");
      if (action === "delete") select("");
      router.refresh();
    } catch (e) {
      notify(e);
    }
  }
  return (
    <>
      <Heading title="Sổ tay" sub="Từ yêu thích, luyện phát âm và gõ Pinyin.">
        <GamePicker
          words={words}
          speech={speech}
          typing={typing}
          initialSource={
            tab === "speech" || tab === "typing" ? tab : "favorite"
          }
          game={game}
        />
      </Heading>
      <LookupTabs active="notebook" />
      <div className="stack">
        <nav className={styles.tabs} aria-label="Các mục trong Sổ tay">
          <Link
            href="/notebook"
            aria-current={tab === "favorites" ? "page" : undefined}
          >
            <Heart size={19} />
            <span>Yêu thích</span>
            <b>{words.length}</b>
          </Link>
          <Link
            href="/notebook?tab=speech"
            aria-current={tab === "speech" ? "page" : undefined}
          >
            <AudioLines size={19} />
            <span>Cần sửa</span>
            <b>{pending}</b>
          </Link>
          <Link
            href="/notebook?tab=typing"
            aria-current={tab === "typing" ? "page" : undefined}
          >
            <Keyboard size={19} />
            <span>Gõ lại</span>
            <b>{typing.length}</b>
          </Link>
          <Link
            href="/notebook?tab=fixed"
            aria-current={tab === "fixed" ? "page" : undefined}
          >
            <CheckCheck size={19} />
            <span>Đã sửa</span>
            <b>{speech.length - pending}</b>
          </Link>
        </nav>
        {tab === "typing" ? (
          <TypingList items={typing} />
        ) : tab !== "favorites" ? (
          <SpeechList items={speech} fixed={tab === "fixed"} />
        ) : (
          <>
            {!!sets.length && (
              <div className="rail">
                <button
                  className={!book ? "active" : ""}
                  onClick={() => select("")}
                >
                  Tất cả từ thích · {words.length}
                </button>
                {sets.map((s) => (
                  <button
                    key={s.id}
                    className={active === s.id ? "active" : ""}
                    onClick={() => select(s.id)}
                  >
                    {s.title} · {s.items.length}
                  </button>
                ))}
              </div>
            )}
            {!study && !book && words.length > 0 && (
              <div className={styles.banner}>
                <div>
                  <h2>Từ yêu thích</h2>
                  <p>Ôn bằng thẻ lật. Chọn “Cần ôn” để học lại các từ khó.</p>
                </div>
                <button className="btn" onClick={() => practice(true)}>
                  <Layers size={18} />
                  Học từ yêu thích
                </button>
              </div>
            )}
            {study && !book && words.length > 0 ? (
              <Recall
                key={words.map((w) => w.senseId).join("/")}
                title="Từ yêu thích"
                onList={() => practice(false)}
                showPinyin={showPinyin}
                cards={words.map((w) => w.sense)}
              />
            ) : (
              <>
                {book && (
                  <div className="row">
                    <Link className="btn" href={"/review?book=" + active}>
                      Ôn bộ
                    </Link>
                    <button
                      className="textlink"
                      onClick={() => edit("rename", active)}
                    >
                      Đổi tên
                    </button>
                    <button
                      className="textlink danger"
                      onClick={() => edit("delete", active)}
                    >
                      Xóa bộ
                    </button>
                  </div>
                )}
                <div className="row">
                  <input
                    className="grow"
                    placeholder="Lọc theo từ, thẻ hoặc ghi chú"
                    aria-label="Lọc sổ tay"
                    value={filter}
                    onChange={(e) => setFilter(e.target.value)}
                  />
                  <button
                    className="btn outline"
                    onClick={() => edit("create")}
                  >
                    Tạo bộ từ
                  </button>
                  {!!rows.length && (
                    <button
                      className="btn outline"
                      onClick={() =>
                        download(
                          "kinehsk.csv",
                          csv([
                            ["Từ", "Pinyin", "Nghĩa", "Ghi chú", "Thẻ"],
                            ...rows.map(({ sense: s, entry: e }) => [
                              s.word.simplified,
                              s.pinyin,
                              s.meaningVi,
                              e?.note,
                              e?.tag,
                            ]),
                          ]),
                        )
                      }
                    >
                      Xuất CSV
                    </button>
                  )}
                </div>
                {!rows.length ? (
                  <Empty
                    text="Chưa có từ phù hợp. Nhấn trái tim cạnh một từ trong bài học hoặc từ điển để lưu vào đây."
                    href="/vocabulary"
                    action="Chọn từ"
                  />
                ) : (
                  rows.map(({ sense: s, entry }) => (
                    <section className="panel" key={s.id}>
                      <WordLine sense={s} saved={!!entry} />
                      <form
                        className="filters"
                        onSubmit={async (e) => {
                          e.preventDefault();
                          try {
                            await api(
                              "me/saved-words/" + s.id,
                              Object.fromEntries(new FormData(e.currentTarget)),
                            );
                            toast.success("Đã lưu ghi chú");
                            void client.invalidateQueries({
                              queryKey: ["me", "favorites"],
                            });
                            router.refresh();
                          } catch (e) {
                            notify(e);
                          }
                        }}
                      >
                        <input
                          name="note"
                          maxLength={800}
                          defaultValue={entry?.note}
                          placeholder="Ghi chú"
                          aria-label="Ghi chú"
                        />
                        <input
                          name="tag"
                          maxLength={50}
                          defaultValue={entry?.tag}
                          placeholder="Thẻ"
                          aria-label="Thẻ"
                        />
                        <button className="btn alt">Lưu ghi chú</button>
                      </form>
                      <div className="row mt-3">
                        {sets.length > 0 && (
                          <select
                            aria-label="Thêm vào bộ"
                            value=""
                            onChange={(e) =>
                              edit("add", e.target.value, [s.id])
                            }
                          >
                            <option value="">Thêm vào bộ…</option>
                            {sets.map((b) => (
                              <option value={b.id} key={b.id}>
                                {b.title}
                              </option>
                            ))}
                          </select>
                        )}
                        {book && (
                          <button
                            className="textlink danger"
                            onClick={() => edit("remove", book.id, [s.id])}
                          >
                            Bỏ khỏi bộ
                          </button>
                        )}
                      </div>
                    </section>
                  ))
                )}
              </>
            )}
          </>
        )}
      </div>
    </>
  );
}
