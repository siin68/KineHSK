"use client";
import { signIn, signOut } from "next-auth/react";
import { useRouter } from "next/navigation";
import { useState, useSyncExternalStore } from "react";
import { api, ApiError, message, notify } from "@/lib/client";
import {
  ArrowRight,
  Heart,
  Check,
  LoaderCircle,
  LogOut,
  Play,
  Plus,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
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
        aria-busy={pending}
        onClick={go}
      >
        {pending ? (
          <LoaderCircle />
        ) : (
          !primary && !link && !card && <Play size={17} fill="currentColor" />
        )}
        {pending ? "Đang mở…" : children}
        {primary && !pending && <ArrowRight size={19} />}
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
        aria-busy={m.isPending}
        disabled={m.isPending}
        onClick={() => m.mutate()}
      >
        {m.isPending ? "Đang mở…" : label}
        {m.isPending ? <LoaderCircle /> : <ArrowRight size={18} />}
      </button>
      {m.error && <p role="alert">{message(m.error)} Nhấn lại để thử.</p>}
    </div>
  );
}
export function AbandonAttempt({
  id,
  label = "Bỏ lượt đang dở",
}: {
  id: string;
  label?: string;
}) {
  const router = useRouter();
  const m = useMutation({
    mutationFn: () =>
      api("attempts/" + encodeURIComponent(id) + "/abandon", {}),
    onSuccess: () => {
      toast.success("Đã bỏ lượt làm dở, quay về đúng lộ trình của bạn");
      router.refresh();
    },
    onError: notify,
  });
  return (
    <button
      type="button"
      className="btn outline"
      disabled={m.isPending}
      aria-busy={m.isPending}
      onClick={() => m.mutate()}
    >
      {m.isPending ? <LoaderCircle /> : <X size={16} />}
      {label}
    </button>
  );
}
export function Save({
  id,
  initial = false,
}: {
  id: string;
  initial?: boolean;
}) {
  const client = useQueryClient(),
    router = useRouter();
  const queryKey = ["me", "favorites"];
  const { data } = useQuery({
    queryKey,
    queryFn: () => api<string[]>("me/saved-words"),
    staleTime: 30000,
  });
  const saved = data?.includes(id) ?? initial;
  const m = useMutation({
    mutationFn: async (remove: boolean) => {
      const path = "me/saved-words/" + id;
      try {
        await api(path, {}, remove ? "DELETE" : "POST");
      } catch (error) {
        if (!remove || !(error instanceof ApiError) || error.status !== 409)
          throw error;
        if (!window.confirm(error.message)) return null;
        await api(path, { confirm: true }, "DELETE");
      }
      return remove;
    },
    onSuccess: async (remove) => {
      if (remove === null) return;
      await client.cancelQueries({ queryKey });
      client.setQueryData<string[]>(queryKey, (old) =>
        old
          ? remove
            ? old.filter((x) => x !== id)
            : [...new Set([...old, id])]
          : undefined,
      );
      void client.invalidateQueries({ queryKey });
      router.refresh();
      toast.success(remove ? "Đã bỏ thích" : "Đã thêm vào Từ yêu thích", {
        action: remove
          ? undefined
          : { label: "Mở Sổ tay", onClick: () => router.push("/notebook") },
      });
    },
    onError: notify,
  });
  return (
    <button
      type="button"
      disabled={m.isPending}
      onClick={() => m.mutate(saved)}
      className="icon save-word"
      aria-busy={m.isPending}
      aria-pressed={saved}
      title={saved ? "Bỏ thích" : "Thích từ này"}
      aria-label={saved ? "Bỏ lưu khỏi từ yêu thích" : "Lưu từ yêu thích"}
    >
      {m.isPending ? (
        <LoaderCircle />
      ) : (
        <Heart size={21} fill={saved ? "currentColor" : "none"} />
      )}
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
        aria-busy={m.isPending}
      >
        {m.isPending ? <LoaderCircle /> : m.isSuccess ? <Check /> : <Plus />}
        {m.isSuccess ? "Đã thêm" : "Thêm vào ôn tập"}
      </button>
    </div>
  );
}
