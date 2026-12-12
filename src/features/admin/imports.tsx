"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import type {
  ImportBatch,
  ImportRowError,
  ContentSource,
  Role,
} from "@/generated/prisma/client";
import { api, message } from "@/lib/client";
import type { stage } from "@/server/services/imports";
export function Imports({
  batches,
  role,
}: {
  batches: (ImportBatch & {
    source: ContentSource;
    errors: ImportRowError[];
  })[];
  role: Role;
}) {
  const [result, show] = useState<Awaited<ReturnType<typeof stage>>>(),
    [error, fail] = useState(""),
    [pending, wait] = useState(false);
  const router = useRouter();
  async function run(task: () => Promise<void>) {
    wait(true);
    fail("");
    try {
      await task();
      router.refresh();
    } catch (e) {
      fail(
        e instanceof SyntaxError ? "Kiểm tra cú pháp ánh xạ JSON." : message(e),
      );
    } finally {
      wait(false);
    }
  }
  return (
    <div className="stack">
      {role !== "REVIEWER" && (
        <form
          className="panel stack"
          onSubmit={(e) => {
            e.preventDefault();
            const f = new FormData(e.currentTarget),
              file = f.get("file") as File;
            if (
              !/\.(json|csv)$/i.test(file.name) ||
              file.size > 1500000 ||
              ![
                "text/csv",
                "application/json",
                "application/vnd.ms-excel",
                "",
              ].includes(file.type)
            )
              return fail("Chọn CSV hoặc JSON, tối đa 1,5 MB.");
            void run(async () => {
              show(
                await api("admin/imports/dry-run", {
                  file: await file.text(),
                  mime: file.name.toLowerCase().endsWith(".json")
                    ? "application/json"
                    : "text/csv",
                  source: {
                    url: f.get("url"),
                    license: f.get("license"),
                    revision: f.get("revision"),
                    attribution: f.get("attribution"),
                  },
                  mapping: JSON.parse(String(f.get("mapping")) || "{}"),
                }),
              );
            });
          }}
        >
          <h2>Kiểm tra trước khi nhập</h2>
          <p>
            Các cột bắt buộc gồm simplified, pinyin, meaningVi, pos và tag. Có
            thể bổ sung traditional. Dữ liệu nhập được giữ ở trạng thái nháp.
          </p>
          <label>
            CSV hoặc JSON
            <input type="file" name="file" required accept=".csv,.json" />
          </label>
          <div className="cols">
            <label>
              URL nguồn (HTTPS)
              <input type="url" name="url" required pattern="https://.*" />
            </label>
            <label>
              Phiên bản
              <input name="revision" required />
            </label>
            <label>
              Ghi công
              <input name="attribution" required />
            </label>
            <label>
              Giấy phép
              <select required name="license">
                <option value="">Chọn quyền sử dụng</option>
                <option>CC0-1.0</option>
                <option>CC-BY-4.0</option>
                <option>KineHSK</option>
              </select>
            </label>
          </div>
          <label>
            Ánh xạ cột tùy chọn
            <input name="mapping" placeholder={'{"simplified":"hanzi"}'} />
          </label>
          <button className="btn" disabled={pending}>
            Kiểm tra tệp
          </button>
        </form>
      )}
      {error && <p role="alert">{error}</p>}
      {result && (
        <section className="panel stack">
          <h3>Kết quả kiểm tra</h3>
          <p>
            {result.inserted} mới · {result.skipped} bỏ qua · {result.rejected}{" "}
            lỗi
          </p>
          {result.preview.map((w, i) => (
            <p key={i}>
              {w.simplified} · {w.pinyin} · {w.meaningVi}
            </p>
          ))}
        </section>
      )}
      <h2>Lịch sử nhập</h2>
      {!batches.length && <p>Chưa có đợt nhập nào.</p>}
      {batches.map((b) => (
        <div className="panel stack" key={b.id}>
          <h3>
            {b.source.attribution} · {b.status}
          </h3>
          <small>SHA256 {b.checksum}</small>
          {b.errors.map((e) => (
            <p key={e.id}>
              Dòng {e.row} · {e.message}
            </p>
          ))}
          {role === "ADMIN" &&
            b.status !== "ROLLED_BACK" &&
            !b.errors.length && (
              <button
                className="btn outline"
                disabled={pending}
                onClick={() => {
                  if (confirm("Xác nhận thay đổi đợt nhập này?"))
                    void run(async () => {
                      await api(
                        "admin/imports/" +
                          b.id +
                          "/" +
                          (b.status === "STAGED" ? "commit" : "rollback"),
                        {},
                      );
                      toast.success("Đã cập nhật đợt nhập");
                    });
                }}
              >
                {b.status === "STAGED"
                  ? "Nhập vào bản nháp"
                  : "Hoàn tác đợt nhập"}
              </button>
            )}
        </div>
      ))}
    </div>
  );
}
