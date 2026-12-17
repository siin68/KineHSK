import great_wall_png from "../generated/great-wall.png";
import lantern_night_png from "../generated/lantern-night.png";
import React, { useState } from "react";
import { ImageBackground, View } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import Icon from "@expo/vector-icons/Feather";
import {
  catalog,
  labels,
  nextLesson,
  tracks,
  unlocked,
  type Route,
  type Stats,
} from "./model";
import {
  B,
  Bar,
  Bubble,
  Card,
  Chips,
  Head,
  Item,
  Page,
  Row,
  Sub,
  T,
  Tap,
  Wait,
  useApp,
  useLoad,
  type Glyph,
} from "./ui";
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
export function Home() {
  const { p, stats: s, user, offline, settings, go, refresh, error } = useApp();
  const next = nextLesson(s, settings);
  const current = s?.open;
  const today = s?.calendar[s.calendar.length - 1],
    goal = settings?.dailyGoalMinutes || 15;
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
        source={great_wall_png}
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
          <GameBanner />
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
      <Head>Khám phá chủ đề</Head>
      <Row wrap>
        {Object.entries(tracks)
          .slice(0, 4)
          .map(([key, label], i) => (
            <Tap
              key={key}
              style={{ width: "48%" }}
              onPress={() => go({ page: "road", id: key })}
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
function GameBanner() {
  const { go } = useApp();
  return (
    <Tap onPress={() => go({ page: "game" })}>
      <ImageBackground
        source={lantern_night_png}
        imageStyle={{ borderRadius: 22 }}
        style={{ borderRadius: 22, overflow: "hidden" }}
      >
        <LinearGradient
          colors={["#0C2045F5", "#0B234E25"]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 0 }}
          style={{
            padding: 19,
            gap: 4,
            minHeight: 115,
            justifyContent: "center",
          }}
        >
          <T color="#FFE0A2" bold size={12} style={{ letterSpacing: 1.5 }}>
            TRÒ CHƠI
          </T>
          <T bold size={21} color="white">
            Thắp đèn Pinyin
          </T>
          <T color="#F9EEE2" size={14}>
            Gõ nhanh, nhớ lâu →
          </T>
        </LinearGradient>
      </ImageBackground>
    </Tap>
  );
}
export function Road() {
  const { go, route, settings, stats: s, p, offline } = useApp();
  const [track, set] = useState(route.id || settings?.track || "daily");
  const lessons = catalog.filter((x) => x.track === track);
  return (
    <Page refresh={!offline}>
      <Head>Chọn lộ trình</Head>
      <Chips
        active={tracks[track]}
        items={Object.values(tracks)}
        on={(s) => set(Object.keys(tracks).find((k) => tracks[k] === s)!)}
      />
      <Sub>Nghe, đọc chữ và dùng từ trong câu ở từng bài.</Sub>
      {lessons.map((l, i) => {
        const done = unlocked(s, l.slug);
        return (
          <Tap key={l.slug} onPress={() => go({ page: "lesson", id: l.slug })}>
            <Card style={{ gap: 10 }}>
              <Row>
                <View
                  style={{
                    backgroundColor: done ? p.mint : p.wash,
                    borderRadius: 20,
                    height: 40,
                    width: 40,
                    justifyContent: "center",
                  }}
                >
                  <T bold center color={done ? p.jade : p.accent}>
                    {done ? "✓" : String(i + 1).padStart(2, "0")}
                  </T>
                </View>
                <View style={{ flex: 1 }}>
                  <T size={13} color={p.jade} bold>
                    {l.level ? "HSK " + l.level : tracks[track]} ·{" "}
                    {l.words.length} từ{done ? "  ·  Đã học" : ""}
                  </T>
                  <T bold size={18}>
                    {l.title}
                  </T>
                </View>
                <Icon name="chevron-right" size={21} color={p.muted} />
              </Row>
              <Sub>{l.objective}</Sub>
            </Card>
          </Tap>
        );
      })}
      {!offline && (
        <>
          <Item
            icon="award"
            title="Xác định điểm bắt đầu"
            sub="Kiểm tra 12 câu"
            on={() => go({ page: "exams" })}
          />
          <B
            kind="outline"
            title="Toàn bộ cấp độ và học vượt"
            on={() => go({ page: "web", id: "/learn", arg: "Lộ trình đầy đủ" })}
          />
        </>
      )}
    </Page>
  );
}
export function Practice() {
  const { go, offline } = useApp();
  if (offline)
    return (
      <Page>
        <Head>Luyện nghe và đọc</Head>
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
export function Progress() {
  const { p, go } = useApp();
  const [days, set] = useState("7 ngày");
  const result = useLoad<Stats>("me/progress?days=" + parseInt(days));
  const s = result.data;
  const max = Math.max(1, ...(s?.calendar.map((d) => d.count) || []));
  return (
    <Page>
      <Chips items={["7 ngày", "30 ngày", "90 ngày"]} active={days} on={set} />
      {!s ? (
        <Wait {...result} />
      ) : (
        <>
          <Card>
            <Head>Nhịp học</Head>
            <Row
              style={{
                height: 110,
                alignItems: "flex-end",
                gap: days === "7 ngày" ? 8 : 1,
              }}
            >
              {s.calendar.map((d) => (
                <View
                  accessibilityLabel={d.date + " · " + d.count + " lượt"}
                  key={d.date}
                  style={{ flex: 1, alignItems: "center", gap: 4 }}
                >
                  {days === "7 ngày" && <Sub>{d.count}</Sub>}
                  <View
                    style={{
                      backgroundColor: d.count ? p.jade : p.line,
                      width: "100%",
                      height: Math.max(4, (60 * d.count) / max),
                      borderRadius: 5,
                    }}
                  />
                  {days === "7 ngày" && <Sub>{d.date.slice(-2)}</Sub>}
                </View>
              ))}
            </Row>
            <Sub>
              {s.calendar.reduce((a, x) => a + x.count, 0)} hoạt động trong{" "}
              {days} gần nhất
            </Sub>
          </Card>
          <Row wrap>
            {[
              [s.streak, "Ngày liên tiếp"],
              [s.done.length, "Bài hoàn thành"],
              [s.encountered, "Từ đã gặp"],
              [s.mastered, "Từ nhớ vững"],
            ].map(([n, l]) => (
              <Card key={l} style={{ width: "48%", gap: 1 }}>
                <T bold size={25} color={p.jade}>
                  {n}
                </T>
                <Sub>{l}</Sub>
              </Card>
            ))}
          </Row>
          {Object.entries(s.skills).length > 0 && (
            <Card>
              <Head>Đúng ngay lần đầu</Head>
              {Object.entries(s.skills).map(([key, x]) => (
                <View key={key} style={{ gap: 5 }}>
                  <Row style={{ justifyContent: "space-between" }}>
                    <T>{labels[key] || key}</T>
                    <T bold>
                      {x.correct}/{x.total}
                    </T>
                  </Row>
                  <Bar value={x.correct / x.total} />
                </View>
              ))}
            </Card>
          )}
          <Head>Kết quả gần đây</Head>
          {!s.history.length && (
            <Sub>Hoàn thành bài đầu tiên để xem kết quả ở đây.</Sub>
          )}
          {s.history.map((h) => (
            <Item
              key={h.id}
              icon="check-circle"
              kind={1}
              title={h.lesson?.title || h.exam?.title || "Bài học"}
              sub={
                new Date(h.submittedAt).toLocaleDateString("vi-VN") +
                " · " +
                (h.score ?? "—") +
                " điểm"
              }
              on={() => go({ page: "quiz", id: h.id })}
            />
          ))}
          <B
            title="Báo cáo đầy đủ"
            kind="outline"
            on={() => go({ page: "web", id: "/progress", arg: "Báo cáo" })}
          />
        </>
      )}
    </Page>
  );
}
