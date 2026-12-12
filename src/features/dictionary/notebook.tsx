"use client";
import Link from "next/link";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Heading, Empty } from "@/components/common";
import { api, download, notify } from "@/lib/client";
import { csv } from "@/lib/normalization";
import { WordLine } from "./words";
import type { saved, books } from "@/server/services/personal";
export function Notebook({
  words,
  sets,
}: {
  words: Awaited<ReturnType<typeof saved>>;
  sets: Awaited<ReturnType<typeof books>>;
}) {
  const router = useRouter();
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
      <Heading
        title="Sổ tay"
        sub="Gom từ theo tình huống và ghi lại điều bạn muốn nhớ."
      >
        <button className="btn" onClick={() => edit("create")}>
          Tạo bộ từ
        </button>
      </Heading>
      <div className="stack">
        <div className="rail">
          <button className={!book ? "active" : ""} onClick={() => select("")}>
            Đã lưu · {words.length}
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
        {book && (
          <div className="row">
            <Link className="btn" href={"/review?book=" + active}>
              Ôn bộ
            </Link>
            <button className="textlink" onClick={() => edit("rename", active)}>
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
            text="Chưa có từ phù hợp. Dùng biểu tượng đánh dấu ở trang từ vựng để lưu từ."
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
                    onChange={(e) => edit("add", e.target.value, [s.id])}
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
      </div>
    </>
  );
}
