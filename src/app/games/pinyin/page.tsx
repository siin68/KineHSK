import type { Metadata, Viewport } from "next";
import Image from "next/image";
import { learner } from "@/server/auth";
import { gameLobby } from "@/server/services/pinyin";
import { LanternGame } from "@/features/pinyin/game";
import "./night.css";

export const metadata: Metadata = { title: "Thắp đèn Pinyin" };
export const viewport: Viewport = { interactiveWidget: "resizes-content" };
export default async function PinyinPage({
  searchParams,
}: {
  searchParams: Promise<{ set?: string }>;
}) {
  const user = await learner("/games/pinyin");
  const { set } = await searchParams;
  const initial = await gameLobby(user.id, set);
  return (
    <main className="festival">
      <Image
        fill
        sizes="100vw"
        preload
        className="festival-art"
        src="/lantern-night.png"
        alt=""
      />
      <LanternGame
        key={user.id + ":" + (set ?? "")}
        initial={initial}
        media={{
          voice: user.settings.voice,
          audioRate: user.settings.audioRate,
          showPinyin: user.settings.showPinyin,
        }}
      />
    </main>
  );
}
