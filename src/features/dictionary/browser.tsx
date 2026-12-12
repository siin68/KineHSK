"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, useRef } from "react";
import { Copy, Search } from "lucide-react";
import { WordLine, type Entry } from "./words";
import { Empty } from "@/components/common";
import { tracks } from "@/lib/validation";
import { toast } from "sonner";
import { api, notify } from "@/lib/client";
import { Enroll } from "@/features/lesson/actions";
export function WordBrowser({
  result,
  filters,
  path,
  parts,
  sources,
  saved,
  show,
}: {
  result: { items: Entry[]; next: string | null };
  filters: Record<string, string>;
  path: string;
  parts: string[];
  sources: { id: string; attribution: string; revision: string }[];
  saved: string[];
  show: boolean;
}) {
  const router = useRouter(),
    form = useRef<HTMLFormElement>(null);
  const [q, input] = useState(filters.q ?? ""),
    [selected, pick] = useState<string[]>([]);
  const [name, set] = useState("");
  const vocabulary = path === "/vocabulary";
  useEffect(() => {
    if (q === (filters.q ?? "")) return;
    const timer = setTimeout(() => form.current?.requestSubmit(), 350);
    return () => clearTimeout(timer);
  }, [q, filters]);
  const next = new URLSearchParams(filters);
  if (result.next) next.set("cursor", result.next);
  return (
    <div className="stack">
      <form
        ref={form}
        className="filters sticky top-0 z-10 bg-background py-2"
        onSubmit={(e) => {
          e.preventDefault();
          const query = new URLSearchParams();
          new FormData(e.currentTarget).forEach((v, k) => {
            if (v) query.set(k, String(v));
          });
          router.replace(path + "?" + query.toString(), { scroll: false });
        }}
      >
        <input
          name="q"
          type="search"
          value={q}
          onChange={(e) => input(e.target.value)}
          aria-label="Tra từ"
          placeholder="Nhập 工作, gōngzuò, gongzuo, làm việc…"
        />
        <select
          name="level"
          aria-label="Cấp HSK"
          defaultValue={filters.level}
          onChange={() => form.current?.requestSubmit()}
        >
          <option value="">HSK 3.0</option>
          {[1, 2, 3, 4, 5, 6, "7–9"].map((l) => (
            <option key={l} value={l}>
              HSK {l}
            </option>
          ))}
        </select>
        <select
          name="tag"
          aria-label="Chủ đề"
          defaultValue={filters.tag}
          onChange={() => form.current?.requestSubmit()}
        >
          <option value="">Chủ đề</option>
          {Object.entries(tracks).map(([id, t]) => (
            <option key={id} value={id}>
              {t}
            </option>
          ))}
        </select>
        {vocabulary ? (
          <select
            name="pos"
            aria-label="Từ loại"
            defaultValue={filters.pos}
            onChange={() => form.current?.requestSubmit()}
          >
            <option value="">Từ loại</option>
            {parts.map((p) => (
              <option key={p}>{p}</option>
            ))}
          </select>
        ) : (
          <select
            name="source"
            aria-label="Nguồn"
            defaultValue={filters.source}
            onChange={() => form.current?.requestSubmit()}
          >
            <option value="">Nguồn</option>
            {sources.map((s) => (
              <option key={s.id} value={s.id}>
                {s.attribution.split(" · ")[0]} · {s.revision}
              </option>
            ))}
          </select>
        )}
        <button className="btn" aria-label="Tìm">
          <Search />
        </button>
      </form>
      {vocabulary && selected.length > 0 && (
        <div className="panel stack">
          <h3>Đã chọn {selected.length} từ</h3>
          <div className="row">
            <input
              value={name}
              onChange={(e) => set(e.target.value)}
              placeholder="Tên bộ từ mới"
              aria-label="Tên bộ"
            />
            <button
              className="btn"
              disabled={!name.trim()}
              onClick={async () => {
                try {
                  await api("me/notebooks", {
                    action: "create",
                    ids: selected,
                    title: name,
                  });
                  router.push("/notebook");
                } catch (e) {
                  notify(e);
                }
              }}
            >
              Tạo bộ từ
            </button>
            <Enroll ids={selected} compact />
          </div>
        </div>
      )}
      {result.items.length ? (
        <div className="panel">
          {result.items.map((w) => (
            <WordLine
              sense={w}
              key={w.id}
              show={show}
              saved={saved.includes(w.id)}
            >
              {vocabulary ? (
                <input
                  aria-label={"Chọn " + w.word.simplified}
                  type="checkbox"
                  checked={selected.includes(w.id)}
                  onChange={(e) =>
                    pick(
                      e.target.checked
                        ? [...selected, w.id]
                        : selected.filter((x) => x !== w.id),
                    )
                  }
                />
              ) : (
                <button
                  className="icon"
                  aria-label="Sao chép"
                  onClick={() =>
                    navigator.clipboard
                      .writeText(w.word.simplified)
                      .then(() => toast.success("Đã sao chép"))
                      .catch(() => toast.error("Trình duyệt chặn sao chép."))
                  }
                >
                  <Copy />
                </button>
              )}
            </WordLine>
          ))}
        </div>
      ) : (
        <Empty
          text="Chưa tìm thấy. Thử gõ Pinyin không dấu hoặc bỏ bớt bộ lọc."
          href={path}
          action="Xóa bộ lọc"
        />
      )}
      <div className="between">
        {filters.cursor && (
          <Link
            className="btn outline"
            href={
              path +
              "?" +
              new URLSearchParams({ ...filters, cursor: "" })
                .toString()
                .replace(/&?cursor=/, "")
            }
          >
            Trang đầu
          </Link>
        )}
        {result.next && (
          <Link href={path + "?" + next.toString()} className="btn">
            Trang sau
          </Link>
        )}
      </div>
    </div>
  );
}
export function Report({ id }: { id: string }) {
  const [text, set] = useState("");
  return (
    <details>
      <summary>Báo lỗi nội dung</summary>
      <form
        className="stack pb-4"
        onSubmit={async (e) => {
          e.preventDefault();
          try {
            await api("me/events", {
              type: "report",
              subject: id,
              detail: text,
              requestId: crypto.randomUUID(),
            });
            set("");
            toast.success("Đã gửi báo lỗi đến quản trị viên");
          } catch (e) {
            notify(e);
          }
        }}
      >
        <textarea
          aria-label="Mô tả lỗi"
          required
          maxLength={800}
          value={text}
          onChange={(e) => set(e.target.value)}
        />
        <button className="btn">Gửi báo lỗi</button>
      </form>
    </details>
  );
}
