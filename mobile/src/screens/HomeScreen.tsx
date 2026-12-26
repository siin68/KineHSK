import greatWallImg from "../../generated/great-wall.webp";
import React, { useEffect, useMemo, useState } from "react";
import { ImageBackground, View } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import Icon from "@expo/vector-icons/Feather";
import {
  catalog,
  nextLesson,
  tracks,
  unifiedStages,
  unlocked,
} from "../types/model";
import { useApp } from "../state/app-context";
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

const ALL_LABEL = "1 lộ trình";

export function HomeScreen() {
  const {
    p,
    stats: s,
    user,
    offline,
    settings,
    go,
    roadTrack,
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

  const [filter, setFilter] = useState<string>(roadTrack || "all");
  const stages = useMemo(() => unifiedStages(), []);
  const defaultStageKey = useMemo(() => {
    const firstOpen = stages.find((st) =>
      st.items.some((l) => !unlocked(s, l.slug)),
    );
    return (firstOpen ?? stages[0])?.key ?? "";
  }, [stages, s]);
  const [expandedKey, setExpandedKey] = useState<string>("");

  useEffect(() => {
    if (roadTrack) setFilter(roadTrack);
  }, [roadTrack]);

  const chipItems = [ALL_LABEL, ...Object.values(tracks)];
  const activeChip = filter === "all" ? ALL_LABEL : tracks[filter] || ALL_LABEL;
  const activeKey = expandedKey || defaultStageKey;
  const doneCount = catalog.filter((l) => unlocked(s, l.slug)).length;
  const weakCount = (s?.weak?.speech || 0) + (s?.weak?.typing || 0);

  return (
    <Page refresh={!offline}>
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
              : tracks[next.track] + " · " + next.words.length + " từ mới"}
          </T>
          <View style={{ alignSelf: "flex-start", marginTop: 6 }}>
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
          </View>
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
          if (label === ALL_LABEL) {
            setFilter("all");
            return;
          }
          const found = Object.keys(tracks).find((k) => tracks[k] === label);
          if (found) setFilter(found);
        }}
      />

      {filter === "all" ? (
        stages.map((stage, idx) => {
          const completedInStage = stage.items.filter((l) =>
            unlocked(s, l.slug),
          ).length;
          const stageDone = completedInStage === stage.items.length;
          const isOpen = activeKey === stage.key;
          const nextInStage =
            stage.items.find((l) => !unlocked(s, l.slug)) ?? stage.items[0];
          return (
            <Card
              key={stage.key}
              style={{
                gap: isOpen ? 10 : 0,
                borderColor: isOpen ? p.jade : p.line,
              }}
            >
              <Tap
                onPress={() => setExpandedKey(isOpen ? "__none__" : stage.key)}
              >
                <Row style={{ justifyContent: "space-between" }}>
                  <View style={{ flex: 1 }}>
                    <T size={12} bold color={stageDone ? p.jade : p.muted}>
                      CHẶNG {idx + 1} · {stage.phase.toUpperCase()}
                    </T>
                    <T bold size={17}>
                      {stage.title}
                    </T>
                  </View>
                  <Row style={{ gap: 6 }}>
                    <T bold color={stageDone ? p.jade : p.muted}>
                      {completedInStage}/{stage.items.length}
                    </T>
                    <Icon
                      name={isOpen ? "chevron-up" : "chevron-down"}
                      size={18}
                      color={p.muted}
                    />
                  </Row>
                </Row>
              </Tap>

              {isOpen && (
                <>
                  {stage.items.map((l) => {
                    const isDone = !!s?.done.includes(l.slug);
                    const isAdv = !isDone && !!s?.advanced.includes(l.slug);
                    return (
                      <Tap
                        key={l.slug}
                        onPress={() => go({ page: "lesson", id: l.slug })}
                      >
                        <Row
                          style={{
                            padding: 11,
                            borderRadius: 14,
                            backgroundColor: p.bg,
                            borderColor: p.line,
                            borderWidth: 1,
                          }}
                        >
                          <View
                            style={{
                              width: 30,
                              height: 30,
                              borderRadius: 15,
                              backgroundColor:
                                isDone || isAdv ? p.mint : p.wash,
                              alignItems: "center",
                              justifyContent: "center",
                            }}
                          >
                            <T
                              bold
                              size={13}
                              color={isDone || isAdv ? p.jade : p.accent}
                            >
                              {isDone ? "✓" : isAdv ? "»" : "•"}
                            </T>
                          </View>
                          <View style={{ flex: 1 }}>
                            <T bold size={15}>
                              {l.title}
                            </T>
                            <Sub>
                              {l.words.length} từ
                              {isDone
                                ? " · Hoàn thành"
                                : isAdv
                                  ? " · Đã vượt"
                                  : ""}
                            </Sub>
                          </View>
                          <Icon
                            name="chevron-right"
                            size={18}
                            color={p.muted}
                          />
                        </Row>
                      </Tap>
                    );
                  })}

                  <Row>
                    <B
                      flex={1}
                      kind="jade"
                      title={
                        stageDone ? "Ôn lại chặng" : "Mở · " + nextInStage.title
                      }
                      icon="play"
                      on={() => go({ page: "lesson", id: nextInStage.slug })}
                    />
                    {!offline && !stageDone && stage.canAdvance && (
                      <B
                        kind="outline"
                        icon="fast-forward"
                        title="Học vượt"
                        on={() => go({ page: "advance", id: nextInStage.slug })}
                      />
                    )}
                  </Row>
                </>
              )}
            </Card>
          );
        })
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
