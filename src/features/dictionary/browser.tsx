"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, useRef, useTransition } from "react";
import { LoaderCircle, Search } from "lucide-react";
import { InkInput } from "./ink-input";
import { CopyWord, ReferenceResults } from "./reference";
import type { ReferencePage } from "@/server/services/cvdict";
import { WordLine, type Entry } from "./words";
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
  result: {
    items: Entry[];
    next: string | null;
    reference: ReferencePage | null;
  };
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
  const [pending, navigate] = useTransition();
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  const vocabulary = path === "/vocabulary";
  const { reference } = result;
  const local = result.items.length > 0;
  const queryText = filters.q?.trim() ?? "";
  const restricted = !!(
    filters.level ||
    filters.tag ||
    filters.pos ||
    (filters.source && filters.source !== "cvdict")
  );
  const openFirst =
    !local ||
    !!(
      reference?.exact &&
      !result.items.some((item) => item.word.simplified === queryText) &&
      result.items.length >= 5
    );
  const extended = reference && (
    <ReferenceResults
      key={queryText}
      data={reference}
      show={show}
      path={path}
      filters={filters}
    />
  );
  function submit(text: string) {
    if (!form.current) return;
    clearTimeout(timer.current);
    const query = new URLSearchParams();
    new FormData(form.current).forEach((v, k) => {
      const value = k === "q" ? text : String(v);
      if (value) query.set(k, value);
    });
    const url = path + (query.size ? "?" + query.toString() : "");
    navigate(() => router.replace(url, { scroll: false }));
  }
  const next = new URLSearchParams(filters);
  next.delete("refPage");
  if (result.next) next.set("cursor", result.next);
  return (
    <div className="stack">
      <form
        ref={form}
        className="filters sticky top-0 z-10 bg-background py-2"
        onSubmit={(e) => {
          e.preventDefault();
          submit(q);
        }}
      >
        <div className="lookup">
          <input
            name="q"
            type="search"
            maxLength={100}
            value={q}
            onChange={(e) => {
              input(e.target.value);
              clearTimeout(timer.current);
              timer.current = setTimeout(
                () => form.current?.requestSubmit(),
                350,
              );
            }}
            aria-label="Tra từ"
            placeholder="Chữ Hán, Pinyin, nghĩa Việt…"
          />
          <InkInput
            onSearch={(word) => {
              input(word);
              submit(word);
            }}
          />
          <button
            className="btn"
            aria-label="Tìm"
            type="submit"
            aria-busy={pending}
          >
            {pending ? <LoaderCircle /> : <Search />}
          </button>
        </div>
        <select
          name="level"
          key={"level" + filters.level}
          disabled={filters.source === "cvdict"}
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
          key={"tag" + filters.tag}
          disabled={filters.source === "cvdict"}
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
            key={"pos" + filters.pos}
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
            key={"source" + filters.source}
            aria-label="Nguồn"
            defaultValue={filters.source}
            onChange={(event) => {
              if (event.target.value === "cvdict") {
                clearTimeout(timer.current);
                const params = new URLSearchParams({ source: "cvdict" });
                if (q) params.set("q", q);
                router.replace(path + "?" + params, { scroll: false });
              } else form.current?.requestSubmit();
            }}
          >
            <option value="">Nguồn</option>
            <option value="cvdict">CVDICT</option>
            {sources.map((s) => (
              <option key={s.id} value={s.id}>
                {s.attribution.split(" · ")[0]} · {s.revision}
              </option>
            ))}
          </select>
        )}
      </form>
      {queryText && restricted && (
        <p className="sub">
          Bạn đang lọc học liệu.{" "}
          <Link
            className="textlink"
            href={
              "/dictionary?" +
              new URLSearchParams({ q: queryText, source: "cvdict" })
            }
          >
            Tra thêm trong CVDICT
          </Link>
        </p>
      )}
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
      {openFirst && extended}
      {local ? (
        <div className="panel">
          {queryText && <h2 className="text-lg">Trong bài học</h2>}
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
                <CopyWord text={w.word.simplified} />
              )}
            </WordLine>
          ))}
        </div>
      ) : reference?.items.length || reference?.unavailable ? null : (
        <div className="panel empty stack">
          <p role="status">
            {!queryText && filters.source === "cvdict"
              ? "Nhập từ hoặc chọn Viết tay để tra trong CVDICT."
              : "Chưa tìm thấy. Thử viết từng chữ, gõ Pinyin không dấu hoặc bỏ bớt bộ lọc."}
          </p>
          <button
            type="button"
            className="btn alt"
            onClick={() => {
              clearTimeout(timer.current);
              input("");
              navigate(() => router.replace(path, { scroll: false }));
            }}
          >
            Xóa bộ lọc
          </button>
        </div>
      )}
      {(filters.cursor || result.next) && (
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
      )}
      {!openFirst && extended}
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
