import React from "react";
import { View } from "react-native";
import { useApp } from "../state/app-context";
import { GameBanner } from "../components/game-banner";
import {
  B,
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
  const { go, offline, stats, p } = useApp();

  if (offline)
    return (
      <Page>
        <Head>Ôn & Luyện ngoại tuyến</Head>
        <Sub>
          Chạy hoàn toàn trên máy bằng 496 tệp âm thanh đã đóng gói sẵn.
        </Sub>
        <Row wrap>
          <Tile
            icon="message-circle"
            kind={0}
            title="Luyện giao tiếp"
            sub="Đóng vai & 81 tình huống"
            on={() => go({ page: "dialogue" })}
          />
          <Tile
            icon="zap"
            kind={2}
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
        </Row>
      </Page>
    );

  const due = stats?.due || 0;
  const weakSpeech = stats?.weak?.speech || 0;
  const weakTyping = stats?.weak?.typing || 0;
  const weakTotal = weakSpeech + weakTyping;

  return (
    <Page refresh>
      <Head>Cần làm hôm nay</Head>
      <Card
        style={{
          backgroundColor: due > 0 ? p.wash : p.mint,
          borderColor: due > 0 ? p.accent : p.jade,
        }}
      >
        <Row>
          <Bubble icon="layers" kind={due > 0 ? 0 : 1} />
          <View style={{ flex: 1 }}>
            <T bold size={17} color={due > 0 ? p.accent : p.jade}>
              {due > 0 ? `Ôn ${due} thẻ đến hạn` : "Ôn thẻ nhớ lâu FSRS"}
            </T>
            <Sub>
              {due > 0
                ? "Nhắc đúng thời điểm sắp quên để giữ trí nhớ dài hạn."
                : "Hôm nay sạch thẻ đến hạn. Bạn có thể ôn lại hoặc luyện phản xạ."}
            </Sub>
          </View>
        </Row>
        <B
          kind={due > 0 ? "main" : "jade"}
          icon="layers"
          title={due > 0 ? "Ôn ngay" : "Mở phòng ôn tập"}
          on={() => go({ page: "review" })}
        />
      </Card>

      {weakTotal > 0 && (
        <Item
          icon="mic"
          kind={0}
          title="Vá lỗi nhanh (1 phút)"
          sub={[
            weakSpeech > 0 ? `${weakSpeech} từ cần sửa âm` : "",
            weakTyping > 0 ? `${weakTyping} từ hay gõ nhầm` : "",
          ]
            .filter(Boolean)
            .join(" · ")}
          on={() =>
            go({
              page: "books",
              arg: weakSpeech > 0 ? "Sai âm" : "Gõ sai",
            })
          }
        />
      )}

      <Head>Giao tiếp · Tai & Miệng</Head>
      <Item
        icon="message-circle"
        kind={1}
        title="Luyện giao tiếp (Đóng vai & 81 tình huống)"
        sub="Hội thoại 2 chiều, tự nói hoặc chọn câu đáp — chạy cả ngoại tuyến"
        on={() => go({ page: "dialogue" })}
      />
      <Row wrap>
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
        <Tile
          icon="mic"
          kind={1}
          title="Chấm phát âm AI"
          sub="Thu âm kiểm tra thanh điệu"
          on={() =>
            go({ page: "web", id: "/practice/speaking", arg: "Luyện nói" })
          }
        />
      </Row>

      <Head>Đọc & Viết</Head>
      <Item
        icon="book-open"
        kind={1}
        title="Phòng Đọc 122k từ"
        sub="Dán tin nhắn hoặc văn bản tiếng Trung để tách cụm từ"
        on={() => go({ page: "reader" })}
      />
      <Item
        icon="edit-3"
        kind={2}
        title="Luyện viết nét chữ Hán"
        sub="Xem, tô theo và tự viết đúng thứ tự nét"
        on={() =>
          go({ page: "web", id: "/practice/writing", arg: "Luyện viết" })
        }
      />

      <Head>Game & Kiểm tra</Head>
      <GameBanner />
      <Item
        icon="award"
        kind={0}
        title="Thi thử & Đánh giá đầu vào"
        sub="Đề 20 câu tính giờ và đánh giá 12 câu"
        on={() => go({ page: "exams" })}
      />
    </Page>
  );
}
