import greatWallImg from "../../generated/great-wall.webp";
import React from "react";
import { ImageBackground, View } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import Icon from "@expo/vector-icons/Feather";
import { catalog, nextLesson, tracks } from "../types/model";
import { useApp } from "../state/app-context";
import { GameBanner } from "../components/game-banner";
import {
  B,
  Bar,
  Bubble,
  Card,
  Head,
  Item,
  Page,
  Row,
  Sub,
  T,
  Tap,
  Wait,
  type Glyph,
} from "../components/ui";

function Shortcut({
  icon,
  label,
  action,
  kind,
}: {
  icon: Glyph;
  label: string;
  kind: number;
  action: () => void;
}) {
  return (
    <Tap style={{ flex: 1 }} onPress={action}>
      <View style={{ gap: 6, alignItems: "center" }}>
        <Bubble kind={kind} icon={icon} />
        <T bold center size={13}>
          {label}
        </T>
      </View>
    </Tap>
  );
}

export function HomeScreen() {
  const {
    p,
    stats: s,
    user,
    offline,
    settings,
    go,
    selectRoadTrack,
    refresh,
    error,
  } = useApp();
  const next = nextLesson(s, settings);
  const current = s?.open;
  const now = new Date();
  const localDate =
    now.getFullYear() +
    "-" +
    String(now.getMonth() + 1).padStart(2, "0") +
    "-" +
    String(now.getDate()).padStart(2, "0");
  const today =
    s?.calendar.find((d) => d.date === localDate) ??
    s?.calendar[s.calendar.length - 1];
  const goal = Math.max(1, settings?.dailyGoalMinutes || 15);
  const progress = today ? Math.round(today.seconds / 60) : 0;

  return (
    <Page refresh={!offline}>
      <Row style={{ justifyContent: "space-between" }}>
        <View style={{ flex: 1 }}>
          <T bold size={25} lines={1}>
            {offline
              ? "Học mọi lúc"
              : "Chào " +
                (user?.email && user.name
                  ? user.name.trim().split(" ").pop()
                  : "bạn") +
                "!"}
          </T>
          <Sub>
            {offline
              ? "Bài học và âm thanh đã sẵn sàng."
              : "Hôm nay mình học gì nhỉ?"}
          </Sub>
        </View>
        {s && (
          <Tap onPress={() => go({ page: "progress" })}>
            <Row
              style={{
                backgroundColor: p.sand,
                padding: 11,
                borderRadius: 21,
                gap: 5,
              }}
            >
              <Icon size={17} name="zap" color={p.gold} />
              <T color={p.gold} bold size={14}>
                {s.streak} ngày
              </T>
            </Row>
          </Tap>
        )}
      </Row>
      <ImageBackground
        source={greatWallImg}
        imageStyle={{ borderRadius: 25 }}
        style={{ overflow: "hidden", borderRadius: 25 }}
      >
        <LinearGradient
          colors={["#142E30F5", "#153737CC", "#173A3610"]}
          start={{ x: 0, y: 0.55 }}
          end={{ x: 1, y: 0.16 }}
          style={{
            padding: 21,
            gap: 9,
            minHeight: 204,
            justifyContent: "center",
          }}
        >
          <T size={12} color="#FFDF9E" bold style={{ letterSpacing: 1.8 }}>
            {current ? "ĐANG HỌC" : "GỢI Ý HÔM NAY"}
          </T>
          <T size={24} color="white" bold style={{ width: "85%" }}>
            {current?.lesson.title || next.title}
          </T>
          <T color="#FFF7ED" size={14} style={{ width: "83%" }}>
            {current
              ? "Quay lại đúng câu bạn vừa dừng."
              : tracks[next.track] + "  ·  " + next.words.length + " từ mới"}
          </T>
          <View style={{ alignSelf: "flex-start", marginTop: 7 }}>
            <B
              title={current ? "Học tiếp" : "Vào bài học"}
              icon="play"
              on={() =>
                go(
                  current
                    ? { page: "quiz", id: current.id }
                    : { page: "lesson", id: next.slug },
                )
              }
            />
          </View>
        </LinearGradient>
      </ImageBackground>
      {s ? (
        <Tap onPress={() => go({ page: "progress" })}>
          <Card style={{ gap: 10, paddingVertical: 15 }}>
            <Row>
              <Icon name="target" color={p.jade} size={19} />
              <T bold style={{ flex: 1 }}>
                Mục tiêu hôm nay
              </T>
              <T color={p.jade} bold>
                {progress} / {goal} phút
              </T>
            </Row>
            <Bar value={progress / goal} />
          </Card>
        </Tap>
      ) : (
        !offline && <Wait error={error || undefined} reload={refresh} />
      )}
      {offline ? (
        <Card>
          <T bold>Bộ bài có sẵn</T>
          <Sub>
            Bạn có thể xem từ, lật thẻ và nghe mẫu trong {catalog.length} bài.
            Lượt học ngoại tuyến không tính điểm.
          </Sub>
          <B title="Chọn bài học" on={() => go({ page: "road" }, true)} />
          <B
            kind="jade"
            icon="headphones"
            title="Luyện phân biệt âm & thanh"
            on={() => go({ page: "contrast" })}
          />
          <B
            kind="outline"
            icon="radio"
            title="Nghe rảnh tay & Nhại theo"
            on={() => go({ page: "shadowing" })}
          />
          <B
            kind="soft"
            icon="zap"
            title="Phản xạ giao tiếp 5 giây"
            on={() => go({ page: "reflex" })}
          />
        </Card>
      ) : (
        <>
          <Row style={{ gap: 3 }}>
            <Shortcut
              icon="layers"
              kind={0}
              label={s?.due ? "Ôn " + s.due + " thẻ" : "Ôn tập"}
              action={() => go({ page: "review" })}
            />
            <Shortcut
              icon="mic"
              kind={1}
              label="Luyện nói"
              action={() =>
                go({ page: "web", id: "/practice/speaking", arg: "Luyện nói" })
              }
            />
            <Shortcut
              icon="edit-3"
              kind={2}
              label="Luyện viết"
              action={() =>
                go({ page: "web", id: "/practice/writing", arg: "Luyện viết" })
              }
            />
            <Shortcut
              icon="heart"
              kind={0}
              label="Sổ tay"
              action={() => go({ page: "books" })}
            />
          </Row>
          <Row>
            <Tap style={{ flex: 1 }} onPress={() => go({ page: "reflex" })}>
              <Card style={{ padding: 13, gap: 6 }}>
                <Row style={{ gap: 8 }}>
                  <Icon name="zap" size={18} color={p.gold} />
                  <T bold size={14}>
                    Phản xạ 5 giây
                  </T>
                </Row>
                <Sub>Nghe hiểu nhanh</Sub>
              </Card>
            </Tap>
            <Tap style={{ flex: 1 }} onPress={() => go({ page: "reader" })}>
              <Card style={{ padding: 13, gap: 6 }}>
                <Row style={{ gap: 8 }}>
                  <Icon name="book-open" size={18} color={p.jade} />
                  <T bold size={14}>
                    Phòng Đọc
                  </T>
                </Row>
                <Sub>Dán tin nhắn 122k từ</Sub>
              </Card>
            </Tap>
          </Row>
          <GameBanner />
          {s?.weak && s.weak.speech + s.weak.typing > 0 && (
            <Item
              icon="mic"
              kind={0}
              title="Vá lỗi nhanh (1 phút)"
              sub={[
                s.weak.speech > 0 ? s.weak.speech + " từ cần sửa âm" : "",
                s.weak.typing > 0 ? s.weak.typing + " từ hay gõ nhầm" : "",
              ]
                .filter(Boolean)
                .join(" · ")}
              on={() =>
                go({
                  page: "books",
                  arg: s.weak!.speech > 0 ? "Sai âm" : "Gõ sai",
                })
              }
            />
          )}
          {settings && settings.onboarding < 4 && (
            <Item
              icon="compass"
              title="Cá nhân hóa lộ trình"
              sub="Mục tiêu, thời gian và đầu vào"
              on={() => go({ page: "goals" })}
              kind={1}
            />
          )}
        </>
      )}
      <Head
        extra={
          <Tap
            onPress={() => {
              selectRoadTrack("all");
              go({ page: "road" }, true);
            }}
          >
            <T bold size={14} color={p.accent}>
              1 lộ trình →
            </T>
          </Tap>
        }
      >
        Khám phá chủ đề
      </Head>
      <Row wrap>
        {Object.entries(tracks)
          .slice(0, 4)
          .map(([key, label], i) => (
            <Tap
              key={key}
              style={{ width: "48%" }}
              onPress={() => {
                selectRoadTrack(key);
                go({ page: "road" }, true);
              }}
            >
              <Card style={{ padding: 13 }}>
                <Row>
                  <Icon
                    name={
                      (
                        [
                          "message-circle",
                          "award",
                          "briefcase",
                          "tool",
                        ] as Glyph[]
                      )[i]
                    }
                    color={i % 2 ? p.jade : p.accent}
                    size={19}
                  />
                  <T bold size={14}>
                    {label}
                  </T>
                </Row>
              </Card>
            </Tap>
          ))}
      </Row>
    </Page>
  );
}
