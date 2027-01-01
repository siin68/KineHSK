"use client";
import { useEffect, useState } from "react";
import { useTheme } from "next-themes";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import { signOut } from "next-auth/react";
import { toast } from "sonner";
import { api, download, message } from "@/lib/client";
import { GoogleButton } from "./google";
import { Heading } from "@/components/common";
import { MeTabs } from "@/components/section-tabs";
import { GoalPicker } from "@/components/goal-picker";
import { voices } from "@/features/lesson/mandarin";
import { Logout } from "@/features/lesson/actions";
import { purge } from "@/features/lesson/local";
import type { UserSettings } from "@/generated/prisma/client";
import { AndroidDownload } from "@/components/android-download";
import { tracks } from "@/lib/validation";
export function Settings({
  prefs,
  name,
  guest,
  google,
}: {
  google: "linked" | "available" | null;
  prefs: UserSettings;
  name: string;
  guest: boolean;
}) {
  const { setTheme, theme } = useTheme(),
    router = useRouter(),
    cache = useQueryClient();
  const [v, set] = useState(prefs),
    [list, update] = useState<string[]>([]),
    [error, err] = useState(""),
    [saving, wait] = useState(false);
  const dirty = JSON.stringify(v) !== JSON.stringify(prefs);
  useEffect(() => {
    const refresh = () => update(voices().map((v) => v.name));
    refresh();
    window.speechSynthesis?.addEventListener?.("voiceschanged", refresh);
    return () =>
      window.speechSynthesis?.removeEventListener?.("voiceschanged", refresh);
  }, []);
  useEffect(() => {
    const ask = (e: BeforeUnloadEvent) => {
      if (dirty) e.preventDefault();
    };
    window.addEventListener("beforeunload", ask);
    return () => window.removeEventListener("beforeunload", ask);
  }, [dirty]);
  async function run(f: () => Promise<void>) {
    wait(true);
    err("");
    try {
      await f();
    } catch (e) {
      err(message(e));
    } finally {
      wait(false);
    }
  }
  return (
    <div className="narrow">
      <Heading title="Hồ sơ và cài đặt" sub={name} />
      <MeTabs active="settings" />
      <div className="stack">
        <section className="panel">
          <h2>KineHSK Mobile</h2>
          <p>Học trên Android và tiếp tục bài đang làm với cùng tài khoản.</p>
          <AndroidDownload />
        </section>
        {guest && (
          <Link href="/register" className="btn">
            Tạo tài khoản
          </Link>
        )}
        {google && (
          <section className="panel between">
            <div className="grow">
              <h2>Đăng nhập Google</h2>
              <p>
                {google === "linked"
                  ? "Đã liên kết với tài khoản của bạn."
                  : "Chọn tài khoản Google có cùng email để liên kết."}
              </p>
            </div>
            {google === "available" && (
              <GoogleButton enabled next="/settings" />
            )}
          </section>
        )}
        <form
          className="panel stack"
          onSubmit={(e) => {
            e.preventDefault();
            if (!v.goals.length || saving) return;
            void run(async () => {
              const payload = Object.fromEntries(
                Object.entries(v).filter(([key]) => key !== "userId"),
              );
              await api("me/settings", payload, "PATCH");
              setTheme(v.theme);
              toast.success("Đã lưu cài đặt");
              router.refresh();
            });
          }}
        >
          <div id="goals">
            <h2>Kế hoạch học</h2>
            <p>Chọn một hoặc nhiều mục tiêu để nhận gợi ý bài học.</p>
          </div>
          <GoalPicker
            value={v.goals}
            compact
            disabled={saving}
            onChange={(goals) => set({ ...v, goals, goal: goals[0] ?? v.goal })}
          />
          {!v.goals.length && (
            <p role="alert">Chọn ít nhất một mục tiêu để lưu.</p>
          )}
          <div className="cols">
            <label>
              Lộ trình ưu tiên
              <select
                value={v.track}
                onChange={(e) => set({ ...v, track: e.target.value })}
              >
                <option value="all">
                  1 lộ trình trọn bộ (Từ gốc đến ứng dụng)
                </option>
                {Object.entries(tracks).map(([k, t]) => (
                  <option key={k} value={k}>
                    {t}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Phút mỗi ngày
              <select
                value={v.dailyGoalMinutes}
                onChange={(e) =>
                  set({ ...v, dailyGoalMinutes: +e.target.value })
                }
              >
                {[10, 15, 30, 45].map((n) => (
                  <option key={n}>{n}</option>
                ))}
              </select>
            </label>
            <label>
              Thẻ mới mỗi ngày
              <input
                type="number"
                min={5}
                max={20}
                value={v.newLimit}
                onChange={(e) => set({ ...v, newLimit: +e.target.value })}
              />
            </label>
            <label>
              Múi giờ
              <select
                value={v.timezone}
                onChange={(e) => set({ ...v, timezone: e.target.value })}
              >
                {[
                  ...new Set([
                    "Asia/Ho_Chi_Minh",
                    "Asia/Bangkok",
                    "Asia/Shanghai",
                    "UTC",
                    ...Intl.supportedValuesOf("timeZone"),
                  ]),
                ].map((t) => (
                  <option key={t}>{t}</option>
                ))}
              </select>
            </label>
          </div>
          <h2>Hiển thị và âm thanh</h2>
          <div className="cols">
            <label>
              Giao diện
              <select
                value={v.theme}
                onChange={(e) => set({ ...v, theme: e.target.value })}
              >
                <option value="system">Hệ thống</option>
                <option value="light">Sáng</option>
                <option value="dark">Tối</option>
              </select>
            </label>
            <label>
              Cỡ chữ Hán · {v.fontSize}px
              <input
                type="range"
                min={44}
                max={96}
                value={v.fontSize}
                onChange={(e) => set({ ...v, fontSize: +e.target.value })}
              />
            </label>
            <label>
              Giọng Quan thoại
              <select
                value={v.voice}
                onChange={(e) => set({ ...v, voice: e.target.value })}
              >
                <option value="">Ưu tiên giọng có sẵn của KineHSK</option>
                {list.map((t) => (
                  <option key={t}>{t}</option>
                ))}
              </select>
            </label>
            <label>
              Tốc độ · {v.audioRate}×
              <input
                type="range"
                step=".1"
                min=".7"
                max="1.2"
                value={v.audioRate}
                onChange={(e) => set({ ...v, audioRate: +e.target.value })}
              />
            </label>
          </div>
          <label className="row">
            <input
              type="checkbox"
              checked={v.showPinyin}
              onChange={(e) => set({ ...v, showPinyin: e.target.checked })}
            />
            Hiện Pinyin khi học
          </label>
          <div className="row">
            <button className="btn" disabled={saving || !v.goals.length}>
              Lưu cài đặt
            </button>
            <button
              type="button"
              className="btn outline"
              onClick={() =>
                set({
                  ...prefs,
                  dailyGoalMinutes: 15,
                  theme: "system",
                  newLimit: 10,
                  showPinyin: true,
                  fontSize: 56,
                  audioRate: 0.9,
                  voice: "",
                  timezone: "Asia/Ho_Chi_Minh",
                  track: "daily",
                  goal: "Giao tiếp",
                  goals: ["Giao tiếp"],
                })
              }
            >
              Đặt lại tùy chọn
            </button>
            {dirty && <small>Chưa lưu</small>}
          </div>
          {theme !== v.theme && (
            <small>
              Nút giao diện trên thanh điều hướng chỉ đổi trên thiết bị này.
            </small>
          )}
        </form>
        {error && <p role="alert">{error}</p>}
        <div className="panel stack">
          <h2>Dữ liệu và quyền riêng tư</h2>
          <p>
            Bản ghi micro chỉ nằm trong bộ nhớ của trang. Đăng xuất sẽ xóa bản
            tải ngoại tuyến. Khi xóa tài khoản, dữ liệu học và các phiên của bạn
            sẽ bị xóa.
          </p>
          <button
            className="btn alt"
            disabled={saving}
            onClick={() =>
              confirm("Xuất dữ liệu học tập cá nhân xuống thiết bị này?") &&
              run(async () =>
                download(
                  "kinehsk.json",
                  JSON.stringify(await api("me/export"), null, 2),
                ),
              )
            }
          >
            Xuất dữ liệu JSON
          </button>
          <label>
            Nhập tùy chọn, sổ tay và bộ từ từ bản sao KineHSK
            <input
              accept=".json"
              type="file"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (
                  f &&
                  confirm(
                    "Nhập bộ từ, sổ tay và thay tùy chọn? Điểm và lịch ôn được giữ nguyên.",
                  )
                )
                  void run(async () => {
                    await api("me/restore", JSON.parse(await f.text()));
                    location.reload();
                  });
              }}
            />
          </label>
          <Link href="/sources" className="textlink">
            Nguồn học liệu và giấy phép
          </Link>
          <Logout />
          <button
            className="textlink danger"
            disabled={saving}
            onClick={() => {
              if (
                prompt(
                  "Nhập XÓA để xóa tài khoản và toàn bộ tiến độ. Hành động này không thể hoàn tác.",
                ) === "XÓA"
              )
                void run(async () => {
                  await api("me/account", { confirm: "XÓA" }, "DELETE");
                  cache.clear();
                  await purge().catch(() => {});
                  await signOut({ redirectTo: "/" });
                });
            }}
          >
            Xóa tài khoản
          </button>
        </div>
      </div>
    </div>
  );
}
