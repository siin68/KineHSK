"use client";
import { useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { api, ApiError } from "@/lib/client";
import { local } from "@/features/lesson/local";

export function ReviewSync({ userId }: { userId: string }) {
  const cache = useQueryClient(),
    path = usePathname();
  const [notice, set] = useState(""),
    [conflict, pick] = useState("");
  useEffect(() => {
    let live = true,
      running = false,
      timer: ReturnType<typeof setTimeout>,
      delay = 1200;
    async function sync() {
      if (running || !live || !navigator.onLine) return;
      running = true;
      try {
        const pending = await local.reviews
          .where("userId")
          .equals(userId)
          .sortBy("created");
        for (const entry of pending) {
          if (!live) return;
          try {
            await api("reviews/" + encodeURIComponent(entry.cardId) + "/rate", {
              rating: entry.rating,
              expectedVersion: entry.expectedVersion,
              requestId: entry.requestId,
            });
            await local.reviews.delete(entry.cardId);
            await local.decks.delete(entry.cardId);
            if (live) {
              await cache.invalidateQueries({ queryKey: [userId, "due"] });
              window.dispatchEvent(new Event("kine-reviews-changed"));
            }
            delay = 1200;
          } catch (e) {
            if (!live) return;
            if (e instanceof ApiError && [400, 404, 409].includes(e.status)) {
              pick(entry.cardId);
              set(
                "Thẻ ôn đã thay đổi. Bản đánh giá ngoại tuyến chưa được ghi đè lên lịch mới.",
              );
              return;
            }
            set("Đang chờ kết nối để gửi lượt ôn trên thiết bị.");
            clearTimeout(timer);
            timer = setTimeout(sync, delay);
            delay = Math.min(delay * 2, 30000);
            return;
          }
        }
        if (live) {
          pick("");
          set("");
        }
      } catch {
        /* IndexedDB may be disabled. Online study still works. */
      } finally {
        running = false;
      }
    }
    void sync();
    window.addEventListener("online", sync);
    window.addEventListener("kine-sync", sync);
    return () => {
      live = false;
      clearTimeout(timer);
      window.removeEventListener("online", sync);
      window.removeEventListener("kine-sync", sync);
    };
  }, [cache, userId, path]);
  if (!notice) return null;
  return (
    <div className="panel row" role="status">
      {notice}
      {conflict && (
        <button
          className="btn alt"
          onClick={async () => {
            await local.reviews
              .where("userId")
              .equals(userId)
              .and((r) => r.cardId === conflict)
              .delete();
            await local.decks.delete(conflict);
            window.dispatchEvent(new Event("kine-reviews-changed"));
            void cache.invalidateQueries({ queryKey: [userId, "due"] });
            window.dispatchEvent(new Event("kine-sync"));
          }}
        >
          Giữ lịch máy chủ, bỏ lượt cục bộ
        </button>
      )}
    </div>
  );
}
