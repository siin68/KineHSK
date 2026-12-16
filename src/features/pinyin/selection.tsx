"use client";

import { useRouter } from "next/navigation";
import { useRef, useState, useTransition } from "react";
import { Gamepad2 } from "lucide-react";
import { api, message } from "@/lib/client";
import type { GameCommand } from "@/server/services/pinyin";
import { maxPicks, type PickedWord } from "./rules";

export function usePinyinSelection() {
  const router = useRouter();
  const [busy, transition] = useTransition();
  const previous = useRef<{ key: string; id: string } | null>(null);
  const [error, fail] = useState("");
  const go = (picks: PickedWord[]) =>
    transition(async () => {
      fail("");
      const key = JSON.stringify(picks);
      if (previous.current?.key !== key)
        previous.current = { key, id: crypto.randomUUID() };
      try {
        const pack = await api<{ setId: string }>("me/pinyin", {
          action: "select",
          picks,
          requestId: previous.current.id,
        } satisfies GameCommand);
        router.push("/games/pinyin?set=" + pack.setId);
      } catch (e) {
        fail(message(e));
      }
    });
  return { busy, go, error, clear: () => fail("") };
}

export function RetryTyping({
  ids,
  disabled = false,
}: {
  ids: string[];
  disabled?: boolean;
}) {
  const { busy, go, error } = usePinyinSelection();
  const words = ids.slice(0, maxPicks);
  return (
    <div>
      <button
        className="btn"
        disabled={!words.length || busy || disabled}
        onClick={() => go(words.map((id) => ({ source: "typing", id })))}
      >
        <Gamepad2 size={19} />
        {busy ? "Đang mở…" : "Gõ lại " + words.length + " từ"}
      </button>
      {error && <p role="alert">{error}</p>}
    </div>
  );
}
