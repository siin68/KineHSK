"use client";
import { signIn, signOut } from "next-auth/react";
import { useRouter } from "next/navigation";
import { useState, useSyncExternalStore } from "react";
import { api, message, notify } from "@/lib/client";
import { ArrowRight, Bookmark, Check, LogOut, Play, Plus } from "lucide-react";
import { toast } from "sonner";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { purge } from "./local";
const noSubscription = () => () => {};

export function Trial({
  next,
  children,
  primary = false,
  card = false,
  link = false,
}: {
  next: string;
  children: React.ReactNode;
  primary?: boolean;
  card?: boolean;
  link?: boolean;
}) {
  // The server-rendered button cannot open a guest session until signIn is ready.
  const ready = useSyncExternalStore(
    noSubscription,
    () => true,
    () => false,
  );
  const [pending, set] = useState(false),
    [error, err] = useState("");
  async function go() {
    set(true);
    try {
      const result = await signIn("credentials", {
        guest: "true",
        redirectTo: next,
        redirect: false,
      });
      if (!result?.ok || result.error) throw Error();
      location.assign(next);
    } catch {
      err("Chưa mở được phiên học. Vui lòng thử lại.");
      set(false);
    }
  }
  return (
    <div>
      <button
        className={
          link ? "textlink" : card ? "topic" : primary ? "btn" : "btn outline"
        }
        disabled={!ready || pending}
        onClick={go}
      >
        {!primary && !link && !card && <Play size={17} fill="currentColor" />}
        {pending ? "Đang mở…" : children}
        {primary && <ArrowRight size={19} />}
      </button>
      {error && <p role="alert">{error}</p>}
    </div>
  );
}
export function Logout() {
  const client = useQueryClient();
  return (
    <button
      className="navlink"
      onClick={async () => {
        if (!confirm("Đăng xuất và xóa bản lưu ngoại tuyến trên thiết bị này?"))
          return;
        client.clear();
        await purge().catch(() => {});
        await signOut({ redirectTo: "/" });
      }}
    >
      <LogOut />
      Đăng xuất
    </button>
  );
}
export function Begin({
  lessonId,
  examId,
  mode,
  previous,
  label = "Bắt đầu học",
  secondary = false,
}: {
  lessonId?: string;
  examId?: string;
  mode?: string;
  previous?: string;
  label?: string;
  secondary?: boolean;
}) {
  const router = useRouter();
  const m = useMutation({
    mutationFn: () =>
      api<{ id: string }>("attempts", { lessonId, examId, mode, previous }),
    onSuccess: (r) => router.push("/session/" + r.id),
  });
  return (
    <div>
      <button
        className={secondary ? "btn alt" : "btn"}
        disabled={m.isPending}
        onClick={() => m.mutate()}
      >
        {m.isPending ? "Đang mở…" : label}
        <ArrowRight size={18} />
      </button>
      {m.error && <p role="alert">{message(m.error)} Nhấn lại để thử.</p>}
    </div>
  );
}
export function Save({
  id,
  initial = false,
}: {
  id: string;
  initial?: boolean;
}) {
  const [saved, set] = useState(initial),
    router = useRouter();
  const m = useMutation({
    mutationFn: () =>
      api("me/saved-words/" + id, {}, saved ? "DELETE" : "POST"),
    onSuccess: () => {
      set(!saved);
      router.refresh();
      toast.success(saved ? "Đã bỏ lưu" : "Đã lưu vào sổ tay");
    },
    onError: notify,
  });
  return (
    <button
      type="button"
      disabled={m.isPending}
      onClick={() => m.mutate()}
      className="icon"
      aria-pressed={saved}
      aria-label={saved ? "Bỏ lưu" : "Lưu từ"}
    >
      <Bookmark fill={saved ? "currentColor" : "none"} />
    </button>
  );
}
export function Enroll({
  ids,
  compact = false,
}: {
  ids: string[];
  compact?: boolean;
}) {
  const [direction, set] = useState("READ");
  const m = useMutation({
    mutationFn: () => api("me/notebooks", { action: "enroll", ids, direction }),
    onSuccess: () => toast.success("Đã thêm vào lịch ôn"),
    onError: notify,
  });
  return (
    <div className="row">
      {!compact && (
        <select
          aria-label="Chiều ôn"
          value={direction}
          onChange={(e) => {
            set(e.target.value);
            m.reset();
          }}
        >
          <option value="READ">Chữ → Nghĩa</option>
          <option value="RECALL">Nghĩa → Chữ</option>
          <option value="LISTEN">Nghe → Nghĩa</option>
        </select>
      )}
      <button
        className="btn alt"
        onClick={() => m.mutate()}
        disabled={m.isPending || m.isSuccess}
      >
        {m.isSuccess ? <Check /> : <Plus />}
        {m.isSuccess ? "Đã thêm" : "Thêm vào ôn tập"}
      </button>
    </div>
  );
}
