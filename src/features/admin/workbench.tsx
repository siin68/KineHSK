"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import dynamic from "next/dynamic";
import Link from "next/link";
import {
  getCoreRowModel,
  createTable,
  flexRender,
  type ColumnDef,
} from "@tanstack/react-table";
import type { Revision, Role } from "@/generated/prisma/client";
import type { JSONContent } from "@tiptap/core";
import { api, message, download } from "@/lib/client";
import { Preview } from "./preview";
import { toast } from "sonner";
const Editor = dynamic(() => import("./editor"), { ssr: false });
const names: Record<string, string> = {
  lessons: "Bài học",
  units: "Chương",
  courses: "Khóa học",
  words: "Nghĩa từ",
  exercises: "Câu hỏi",
};
const statuses: Record<string, string> = {
  DRAFT: "Nháp",
  PENDING: "Chờ duyệt",
  APPROVED: "Đã duyệt",
  PUBLISHED: "Đã xuất bản",
  ARCHIVED: "Lưu trữ",
};
type Item = { id: string; title: string };
export function Workbench({
  rows,
  total,
  page,
  type,
  role,
  actor,
  published,
  sources,
}: {
  rows: Revision[];
  total: number;
  page: number;
  type: string;
  role: Role;
  actor: string;
  published: Item[];
  sources: { id: string; name: string }[];
}) {
  const router = useRouter();
  const [dirty, mark] = useState(false),
    [error, fail] = useState(""),
    [pending, wait] = useState(false);
  const [data, set] = useState(""),
    [note, write] = useState<JSONContent>(),
    [target, select] = useState(""),
    [revision, edit] = useState<Revision>(),
    [key, refresh] = useState(0);
  const canEdit = role !== "REVIEWER";
  const clean = () => !dirty || confirm("Bỏ các chỉnh sửa chưa lưu?");
  useEffect(() => {
    const before = (e: BeforeUnloadEvent) => {
      if (dirty) e.preventDefault();
    };
    const click = (e: MouseEvent) => {
      if (
        dirty &&
        (e.target as Element).closest("a") &&
        !confirm("Rời trang khi chưa lưu?")
      ) {
        e.preventDefault();
        e.stopPropagation();
      }
    };
    addEventListener("beforeunload", before);
    document.addEventListener("click", click, true);
    return () => {
      removeEventListener("beforeunload", before);
      document.removeEventListener("click", click, true);
    };
  }, [dirty]);
  const initial: Record<string, object> = {
    courses: {
      title: "",
      slug: "",
      track: "daily",
      standardVersion: "KineHSK 1",
      level: "",
    },
    units: { courseId: "", title: "", position: 1 },
    words: {
      sourceId: sources[0]?.id,
      simplified: "",
      traditional: "",
      meaningVi: "",
      pinyin: "",
      pos: "",
      tag: "daily",
      examples: [],
    },
    lessons: {
      slug: "",
      title: "",
      unitId: "",
      position: 1,
      baseVersion: 0,
      sourceId: sources[0]?.id,
      objectives: "",
      body: { grammar: "", examples: [] },
      senses: [],
      exercises: [],
    },
    exercises: {
      lessonId: "",
      position: 0,
      baseVersion: 1,
      promptJson: { type: "meaning", cue: "", question: "", options: [] },
      answerJson: { solutions: [], display: "" },
      explanation: "",
    },
  };
  function open(raw: unknown, id = "", rev?: Revision) {
    if (!clean()) return;
    const { note, ...content } = raw as { note?: JSONContent };
    set(JSON.stringify(content, null, 2));
    write(note);
    select(id);
    edit(rev);
    mark(false);
    refresh((k) => k + 1);
    fail("");
  }
  async function run(path: string, body: object, method = "POST") {
    wait(true);
    fail("");
    try {
      await api("admin/" + path, body, method);
      mark(false);
      set("");
      edit(undefined);
      router.refresh();
      toast.success("Đã lưu thay đổi");
    } catch (e) {
      fail(message(e));
    } finally {
      wait(false);
    }
  }
  function controls(row: Revision) {
    const change = (action: string) =>
      clean() &&
      run(
        row.entity + "/" + row.id + (action ? "/" + action : ""),
        { expectedVersion: row.version },
        action ? "POST" : "DELETE",
      );
    return (
      <div className="rail">
        <button
          disabled={pending}
          onClick={() => open(row.data, row.target ?? "", row)}
        >
          Xem{row.status === "DRAFT" && canEdit ? " và sửa" : ""}
        </button>
        {row.status === "DRAFT" && canEdit && (
          <>
            <button disabled={pending} onClick={() => change("review")}>
              Gửi duyệt
            </button>
            <button
              disabled={pending}
              onClick={() => confirm("Bỏ bản nháp này?") && change("")}
            >
              Bỏ nháp
            </button>
          </>
        )}
        {row.status === "PENDING" &&
          role !== "EDITOR" &&
          actor !== row.author && (
            <>
              <button disabled={pending} onClick={() => change("approve")}>
                Duyệt
              </button>
              <button disabled={pending} onClick={() => change("reject")}>
                Trả lại
              </button>
            </>
          )}
        {role === "ADMIN" && row.status === "APPROVED" && (
          <button disabled={pending} onClick={() => change("publish")}>
            Xuất bản
          </button>
        )}
        {role === "ADMIN" &&
          row.status === "PUBLISHED" &&
          row.entity !== "exercises" && (
            <button
              disabled={pending}
              onClick={() => confirm("Ẩn nội dung này?") && change("archive")}
            >
              Lưu trữ
            </button>
          )}
      </div>
    );
  }
  const columns: ColumnDef<Revision>[] = [
    {
      header: "Nội dung",
      cell: (c) => {
        const value = c.row.original.data as Record<string, unknown>;
        return String(
          value.title ??
            value.simplified ??
            value.lessonId ??
            value.courseId ??
            "",
        ).slice(0, 80);
      },
    },
    { header: "Loại", cell: (c) => names[c.row.original.entity] },
    { header: "Bản", accessorKey: "version" },
    { header: "Trạng thái", cell: (c) => statuses[c.row.original.status] },
    { header: "Thao tác", cell: (c) => controls(c.row.original) },
  ];
  // The server owns ordering and paging. Derive an immutable table from each result page.
  const table = createTable({
    state: {
      columnPinning: { left: [], right: [] },
      columnOrder: [],
      columnVisibility: {},
      grouping: [],
    },
    onStateChange: () => {},
    renderFallbackValue: null,
    data: rows,
    columns,
    getCoreRowModel: getCoreRowModel(),
    manualPagination: true,
    rowCount: total,
  });
  const base = "/admin?entity=" + type;
  const readonly = !canEdit || (!!revision && revision.status !== "DRAFT");
  return (
    <section className="panel stack">
      <div className="rail">
        {Object.entries(names).map(([k, t]) => (
          <Link
            key={k}
            href={"/admin?entity=" + k}
            className={type === k ? "active" : ""}
          >
            {t}
          </Link>
        ))}
      </div>
      <div className="filters">
        <select
          aria-label="Nội dung gốc"
          value={target}
          onChange={async (e) => {
            const id = e.target.value;
            if (!id) return open(initial[type]);
            try {
              open(await api("admin/" + type + "/" + id), id);
            } catch (e) {
              fail(message(e));
            }
          }}
        >
          <option value="">Chọn nội dung gốc</option>
          {published.map((p) => (
            <option value={p.id} key={p.id}>
              {p.title}
            </option>
          ))}
        </select>
        {canEdit && (
          <button className="btn" onClick={() => open(initial[type])}>
            Tạo bản nháp
          </button>
        )}
        <button
          className="btn outline"
          onClick={() => download("revisions.json", JSON.stringify(rows))}
        >
          Xuất trang JSON
        </button>
      </div>
      {data && (
        <div className="stack">
          <h3>
            {readonly ? "Xem trước" : "Biên tập"} ·{" "}
            {names[revision?.entity ?? type]} {dirty && " · Chưa lưu"}
          </h3>
          <small>
            Chỉnh các trường JSON theo lược đồ. Khi tạo bài từ bản có sẵn, thay
            slug, vị trí và đặt baseVersion bằng 0.
          </small>
          <details>
            <summary>Mã nguồn dữ liệu</summary>
            {sources.map((s) => (
              <p key={s.id}>
                {s.id} · {s.name}
              </p>
            ))}
          </details>
          <Preview data={data} notes={note} />
          <label>
            Nội dung
            <textarea
              className="font-mono text-sm"
              rows={14}
              readOnly={readonly}
              value={data}
              onChange={(e) => {
                set(e.target.value);
                mark(true);
              }}
            />
          </label>
          {!readonly && (
            <>
              <h3>Ghi chú biên tập</h3>
              <Editor
                key={key}
                value={note}
                change={(v) => {
                  mark(true);
                  write(v);
                }}
              />
              <div className="row">
                <button
                  className="btn"
                  disabled={pending}
                  onClick={() => {
                    try {
                      const parsed = JSON.parse(data);
                      void run(
                        revision ? revision.entity + "/" + revision.id : type,
                        {
                          expectedVersion: revision?.version,
                          target: target || null,
                          data: parsed,
                          note,
                        },
                        revision ? "PATCH" : "POST",
                      );
                    } catch {
                      fail("Hãy sửa cú pháp JSON.");
                    }
                  }}
                >
                  Lưu nháp
                </button>
                {target && !revision && (
                  <button
                    className="textlink"
                    onClick={() => {
                      select("");
                      mark(true);
                    }}
                  >
                    Tách thành bản mới
                  </button>
                )}
              </div>
            </>
          )}
          <button
            className="textlink"
            onClick={() => {
              if (clean()) {
                set("");
                mark(false);
              }
            }}
          >
            Đóng
          </button>
        </div>
      )}
      {error && <p role="alert">{error}</p>}
      <div className="between">
        <h3>Phiên bản · {total}</h3>
        <Link className="textlink" href={base + "&sort=type"}>
          Sắp xếp theo loại
        </Link>
      </div>
      {rows.length ? (
        <div className="scroll">
          <table>
            <thead>
              {table.getHeaderGroups().map((g) => (
                <tr key={g.id}>
                  {g.headers.map((h) => (
                    <th key={h.id}>
                      {flexRender(h.column.columnDef.header, h.getContext())}
                    </th>
                  ))}
                </tr>
              ))}
            </thead>
            <tbody>
              {table.getRowModel().rows.map((r) => (
                <tr key={r.id}>
                  {r.getVisibleCells().map((c) => (
                    <td key={c.id}>
                      {flexRender(c.column.columnDef.cell, c.getContext())}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <p>Chưa có bản biên tập. Chọn nội dung gốc để xem hoặc tạo bản nháp.</p>
      )}
      <nav className="row">
        {page > 1 && (
          <Link className="textlink" href={base + "&page=" + (page - 1)}>
            Trang trước
          </Link>
        )}
        {page * 12 < total && (
          <Link className="textlink" href={base + "&page=" + (page + 1)}>
            Trang tiếp
          </Link>
        )}
      </nav>
    </section>
  );
}
