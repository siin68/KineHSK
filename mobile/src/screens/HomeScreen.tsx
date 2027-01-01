import greatWallImg from "../../generated/great-wall.webp";
import React, { useMemo, useRef } from "react";
import { ImageBackground, ScrollView, View } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import Icon from "@expo/vector-icons/Feather";
import {
  catalog,
  nextLesson,
  tracks,
  unifiedStages,
  unlocked,
} from "../types/model";
import { api } from "../services/api";
import { useApp } from "../state/app-context";
import { MobileRoadmapMap } from "../components/roadmap-map";
import {
  B,
  Bar,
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
} from "../components/ui";

const ALL_LABEL = "Bản đồ lộ trình";

export function HomeScreen() {
  const {
    p,
    stats: s,
    user,
    offline,
    settings,
    go,
    run,
    roadTrack,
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

  const scrollRef = useRef<ScrollView>(null);
  const mapTopRef = useRef(0);
  const filter = roadTrack || "all";
  const stages = useMemo(() => unifiedStages(), []);

  const chipItems = [ALL_LABEL, ...Object.values(tracks)];
  const activeChip = filter === "all" ? ALL_LABEL : tracks[filter] || ALL_LABEL;
  const doneCount = catalog.filter((l) => unlocked(s, l.slug)).length;
  const weakCount = (s?.weak?.speech || 0) + (s?.weak?.typing || 0);

  return (
    <Page scrollRef={scrollRef} refresh={!offline}>
      <Row style={{ justifyContent: "space-between" }}>
        <View style={{ flex: 1 }}>
          <T bold size={23} lines={1}>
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
              ? `${catalog.length} bài & âm thanh sẵn trên máy`
              : `${progress}/${goal} phút mục tiêu hôm nay`}
          </Sub>
        </View>
        {s && (
          <Tap onPress={() => go({ page: "profile" }, true)}>
            <Row
              style={{
                backgroundColor: p.sand,
                paddingHorizontal: 12,
                paddingVertical: 9,
                borderRadius: 21,
                gap: 5,
              }}
            >
              <Icon size={16} name="zap" color={p.gold} />
              <T color={p.gold} bold size={13}>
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
            padding: 20,
            gap: 8,
            minHeight: 192,
            justifyContent: "center",
          }}
        >
          <T size={12} color="#FFDF9E" bold style={{ letterSpacing: 1.8 }}>
            {current ? "ĐANG HỌC" : "BÀI TIẾP THEO"}
          </T>
          <T size={23} color="white" bold style={{ width: "86%" }}>
            {current?.lesson.title || next.title}
          </T>
          <T color="#FFF7ED" size={14} style={{ width: "84%" }}>
            {current
              ? "Quay lại đúng câu bạn vừa dừng."
              : (!settings?.track || settings.track === "all"
                  ? "1 lộ trình trọn bộ · "
                  : "") +
                tracks[next.track] +
                " · " +
                next.words.length +
                " từ mới"}
          </T>
          <Row wrap style={{ marginTop: 6, gap: 8 }}>
            <B
              title={current ? "Tiếp tục học" : "Vào bài học"}
              icon="play"
              on={() =>
                go(
                  current
                    ? { page: "quiz", id: current.id }
                    : { page: "lesson", id: next.slug },
                )
              }
            />
            {current && !offline && (
              <B
                kind="outline"
                title="Bỏ lượt dở"
                icon="x"
                on={() =>
                  void run(async () => {
                    await api(
                      "attempts/" + encodeURIComponent(current.id) + "/abandon",
                      {},
                    );
                    await refresh();
                  })
                }
              />
            )}
          </Row>
        </LinearGradient>
      </ImageBackground>

      {!s && !offline && <Wait error={error || undefined} reload={refresh} />}

      {!offline && s && (s.due > 0 || weakCount > 0) && (
        <Item
          icon={s.due > 0 ? "layers" : "mic"}
          kind={0}
          title={
            s.due > 0
              ? `Ôn ${s.due} thẻ đến hạn hôm nay`
              : `Vá ${weakCount} lỗi nhanh (1 phút)`
          }
          sub={
            s.due > 0 && weakCount > 0
              ? `Còn ${weakCount} từ cần sửa âm / gõ lại`
              : s.due > 0
                ? "Nhắc đúng lúc sắp quên theo lịch FSRS"
                : "Ôn nhanh từ vừa đọc sai thanh hoặc gõ nhầm"
          }
          on={() =>
            go(
              s.due > 0
                ? { page: "review" }
                : {
                    page: "books",
                    arg: (s.weak?.speech || 0) > 0 ? "Sai âm" : "Gõ sai",
                  },
            )
          }
        />
      )}

      {!offline && settings && settings.onboarding < 4 && (
        <Item
          icon="compass"
          title="Cá nhân hóa lộ trình"
          sub="Mục tiêu, thời gian và đánh giá đầu vào"
          on={() => go({ page: "goals" })}
          kind={1}
        />
      )}

      <Head
        extra={
          <T bold size={14} color={p.jade}>
            {doneCount}/{catalog.length} bài
          </T>
        }
      >
        Lộ trình của bạn
      </Head>
      <Bar value={doneCount / Math.max(1, catalog.length)} />

      <Chips
        active={activeChip}
        items={chipItems}
        on={(label) => {
          const chosen =
            label === ALL_LABEL
              ? "all"
              : Object.keys(tracks).find((k) => tracks[k] === label);
          if (!chosen) return;
          selectRoadTrack(chosen);
          if (user && !offline && settings?.track !== chosen) {
            void api("me/settings", { track: chosen }, "PATCH")
              .then(() => refresh())
              .catch(() => {});
          }
        }}
      />

      {filter === "all" ? (
        <View
          onLayout={(e) => {
            mapTopRef.current = e.nativeEvent.layout.y;
          }}
        >
          <MobileRoadmapMap
            stages={stages}
            stats={s}
            offline={offline}
            onOpenLesson={(slug) => {
              if (user && !offline && settings?.track !== "all") {
                void api("me/settings", { track: "all" }, "PATCH")
                  .then(() => refresh())
                  .catch(() => {});
              }
              go({ page: "lesson", id: slug });
            }}
            onResumeAttempt={(id) => go({ page: "quiz", id })}
            onAdvance={(slug) => go({ page: "advance", id: slug })}
            onScrollToY={(y) =>
              scrollRef.current?.scrollTo({
                y: Math.max(0, mapTopRef.current + y - 90),
                animated: true,
              })
            }
          />
        </View>
      ) : (
        <>
          {catalog
            .filter((x) => x.track === filter)
            .map((l, i) => {
              const done = unlocked(s, l.slug);
              return (
                <Tap
                  key={l.slug}
                  onPress={() => go({ page: "lesson", id: l.slug })}
                >
                  <Card style={{ gap: 8, padding: 14 }}>
                    <Row>
                      <View
                        style={{
                          backgroundColor: done ? p.mint : p.wash,
                          borderRadius: 20,
                          height: 38,
                          width: 38,
                          justifyContent: "center",
                        }}
                      >
                        <T bold center color={done ? p.jade : p.accent}>
                          {done ? "✓" : String(i + 1).padStart(2, "0")}
                        </T>
                      </View>
                      <View style={{ flex: 1 }}>
                        <T size={12} color={p.jade} bold>
                          {l.level ? "HSK " + l.level : tracks[filter]} ·{" "}
                          {l.words.length} từ{done ? " · Đã học" : ""}
                        </T>
                        <T bold size={17}>
                          {l.title}
                        </T>
                      </View>
                      <Icon name="chevron-right" size={19} color={p.muted} />
                    </Row>
                    <Sub>{l.objective}</Sub>
                  </Card>
                </Tap>
              );
            })}
        </>
      )}
    </Page>
  );
}
