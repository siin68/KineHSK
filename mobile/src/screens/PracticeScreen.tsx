import React from "react";
import { catalog, type Route } from "../types/model";
import { useApp } from "../state/app-context";
import { GameBanner } from "../components/game-banner";
import { Head, Item, Page, Sub, type Glyph } from "../components/ui";

export function PracticeScreen() {
  const { go, offline } = useApp();
  if (offline)
    return (
      <Page>
        <Head>Luyện nghe và phân biệt âm</Head>
        <Item
          icon="headphones"
          kind={1}
          title="Phân biệt âm và thanh dễ nhầm"
          sub="Thanh điệu, bật hơi, uốn lưỡi · dùng ngay khi ngoại tuyến"
          on={() => go({ page: "contrast" })}
        />
        <Sub>
          Chọn bài để luyện bằng học liệu trên máy. Đăng nhập để chấm điểm và
          chơi Pinyin.
        </Sub>
        {catalog.map((x) => (
          <Item
            key={x.slug}
            icon="volume-2"
            title={x.title}
            on={() => go({ page: "lesson", id: x.slug })}
          />
        ))}
      </Page>
    );

  const links: [string, Glyph, Route][] = [
    ["Phân biệt âm và thanh dễ nhầm", "volume-2", { page: "contrast" }],
    ["Ôn theo lịch", "layers", { page: "review" }],
    ["Luyện nghe", "headphones", { page: "web", id: "/practice/listening" }],
    [
      "Luyện nói và chấm phát âm",
      "mic",
      { page: "web", id: "/practice/speaking" },
    ],
    ["Luyện viết", "edit-3", { page: "web", id: "/practice/writing" }],
    ["Đọc hiểu", "book-open", { page: "web", id: "/practice/reading" }],
    ["Hội thoại", "message-circle", { page: "web", id: "/dialogues" }],
    ["Thi thử", "award", { page: "exams" }],
    ["Thư viện chữ Hán", "grid", { page: "web", id: "/hanzi" }],
    ["Từ vựng theo cấp", "book", { page: "web", id: "/vocabulary" }],
  ];

  return (
    <Page>
      <GameBanner />
      <Head>Rèn kỹ năng</Head>
      {links.map(([title, icon, route], i) => (
        <Item
          key={title}
          icon={icon}
          title={title}
          kind={i % 3}
          on={() => go({ ...route, arg: title })}
        />
      ))}
    </Page>
  );
}
