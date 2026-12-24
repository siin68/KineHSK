import React from "react";
import { View } from "react-native";
import { catalog, type Route } from "../types/model";
import { useApp } from "../state/app-context";
import { GameBanner } from "../components/game-banner";
import {
  Bubble,
  Card,
  Head,
  Item,
  Page,
  Row,
  Sub,
  T,
  Tap,
  type Glyph,
} from "../components/ui";

function Tile({
  title,
  sub,
  icon,
  kind,
  on,
}: {
  title: string;
  sub: string;
  icon: Glyph;
  kind: number;
  on: () => void;
}) {
  return (
    <Tap style={{ width: "48%" }} onPress={on}>
      <Card style={{ padding: 14, gap: 8 }}>
        <Bubble icon={icon} kind={kind} />
        <View style={{ gap: 2 }}>
          <T bold size={15}>
            {title}
          </T>
          <Sub>{sub}</Sub>
        </View>
      </Card>
    </Tap>
  );
}

export function PracticeScreen() {
  const { go, offline, stats } = useApp();

  if (offline)
    return (
      <Page>
        <Head>Luyện tập ngoại tuyến</Head>
        <Sub>
          4 công cụ dưới đây chạy hoàn toàn trên máy bằng 496 tệp âm thanh đóng
          gói sẵn.
        </Sub>
        <Row wrap>
          <Tile
            icon="zap"
            kind={0}
            title="Phản xạ 5 giây"
            sub="Nghe ẩn chữ"
            on={() => go({ page: "reflex" })}
          />
          <Tile
            icon="radio"
            kind={1}
            title="Nghe rảnh tay"
            sub="Shadowing"
            on={() => go({ page: "shadowing" })}
          />
          <Tile
            icon="volume-2"
            kind={2}
            title="Phân biệt âm"
            sub="Thanh & bật hơi"
            on={() => go({ page: "contrast" })}
          />
          <Tile
            icon="git-branch"
            kind={1}
            title="Họ chữ bộ thủ"
            sub="Học 1 biết 5"
            on={() => go({ page: "families" })}
          />
        </Row>
        <Head>Đọc & nghe theo bài</Head>
        {catalog.map((x) => (
          <Item
            key={x.slug}
            icon="book-open"
            title={x.title}
            sub={x.words.length + " từ mới"}
            on={() => go({ page: "lesson", id: x.slug })}
          />
        ))}
      </Page>
    );

  const deepSkills: [string, string, Glyph, Route][] = [
    [
      "Thi thử & Đánh giá",
      "Đề 20 câu và đánh giá đầu vào",
      "award",
      { page: "exams" },
    ],
    [
      "Luyện nói & chấm phát âm",
      "Nhận dạng giọng nói trên thiết bị",
      "mic",
      { page: "web", id: "/practice/speaking", arg: "Luyện nói" },
    ],
    [
      "Luyện viết nét chữ Hán",
      "Tô đúng thứ tự nét",
      "edit-3",
      { page: "web", id: "/practice/writing", arg: "Luyện viết" },
    ],
    [
      "Hội thoại đóng vai",
      "Luyện nói theo tình huống",
      "message-circle",
      { page: "web", id: "/dialogues", arg: "Hội thoại" },
    ],
  ];

  return (
    <Page>
      <Head>Luyện thông minh mỗi ngày</Head>
      <Row wrap>
        <Tile
          icon="layers"
          kind={0}
          title={stats?.due ? `Ôn ${stats.due} thẻ` : "Ôn theo lịch"}
          sub="Nhớ lâu FSRS"
          on={() => go({ page: "review" })}
        />
        <Tile
          icon="zap"
          kind={2}
          title="Phản xạ 5 giây"
          sub="Nghe hiểu nhanh"
          on={() => go({ page: "reflex" })}
        />
        <Tile
          icon="radio"
          kind={1}
          title="Nghe rảnh tay"
          sub="Shadowing"
          on={() => go({ page: "shadowing" })}
        />
        <Tile
          icon="volume-2"
          kind={0}
          title="Phân biệt âm"
          sub="Thanh & bật hơi"
          on={() => go({ page: "contrast" })}
        />
      </Row>

      <GameBanner />

      <Head>Đọc & Mở rộng vốn từ</Head>
      <Item
        icon="book-open"
        kind={1}
        title="Phòng Đọc Thông Minh"
        sub="Dán tin nhắn hoặc văn bản tiếng Trung · tách 122k từ"
        on={() => go({ page: "reader" })}
      />
      <Item
        icon="git-branch"
        kind={2}
        title="Họ chữ cùng bộ thủ"
        sub="Liên kết các từ chung họ để học 1 nhớ 5"
        on={() => go({ page: "families" })}
      />
      <Item
        icon="book"
        kind={0}
        title="Từ vựng theo cấp & Thư viện chữ"
        sub="Tra theo cấp HSK 2.0 và 3.0"
        on={() => go({ page: "web", id: "/vocabulary", arg: "Từ vựng" })}
      />

      <Head>Kỹ năng chuyên sâu & Thi</Head>
      {deepSkills.map(([title, sub, icon, route], i) => (
        <Item
          key={title}
          icon={icon}
          title={title}
          sub={sub}
          kind={i % 3}
          on={() => go(route)}
        />
      ))}
    </Page>
  );
}
