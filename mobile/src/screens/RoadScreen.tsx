import React, { useMemo, useRef, useState } from "react";
import { ScrollView, View } from "react-native";
import Icon from "@expo/vector-icons/Feather";
import { catalog, tracks, unifiedStages, unlocked } from "../types/model";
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
} from "../components/ui";

const ALL_LABEL = "Bản đồ lộ trình";

export function RoadScreen() {
  const {
    go,
    route,
    user,
    settings,
    refresh,
    roadTrack,
    selectRoadTrack,
    stats: s,
    p,
    offline,
  } = useApp();
  const scrollRef = useRef<ScrollView>(null);
  const mapTopRef = useRef(0);
  const filter = route.id ? "all" : roadTrack || "all";
  const stages = useMemo(() => unifiedStages(), []);
  const [showTools, setShowTools] = useState(false);

  const chipItems = [ALL_LABEL, ...Object.values(tracks)];
  const activeChip = filter === "all" ? ALL_LABEL : tracks[filter] || ALL_LABEL;

  const doneCount = catalog.filter((l) => unlocked(s, l.slug)).length;

  return (
    <Page scrollRef={scrollRef} refresh={!offline}>
      <Head>Lộ trình học</Head>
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
        <>
          <Card style={{ backgroundColor: p.mint, borderColor: p.jade }}>
            <Row style={{ justifyContent: "space-between" }}>
              <T bold color={p.jade}>
                Bản đồ 1 lộ trình trọn bộ
              </T>
              <T bold color={p.jade}>
                {doneCount}/{catalog.length} bài
              </T>
            </Row>
            <Bar value={doneCount / Math.max(1, catalog.length)} />
          </Card>

          <View
            onLayout={(e) => {
              mapTopRef.current = e.nativeEvent.layout.y;
            }}
          >
            <MobileRoadmapMap
              stages={stages}
              stats={s}
              offline={offline}
              focusSlug={route.id ?? null}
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
        </>
      ) : (
        <>
          <Sub>Nghe, đọc chữ và dùng từ trong câu ở từng bài.</Sub>
          {catalog
            .filter((x) => x.track === filter)
            .map((l, i) => {
              const done = unlocked(s, l.slug);
              return (
                <Tap
                  key={l.slug}
                  onPress={() => go({ page: "lesson", id: l.slug })}
                >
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
                          {l.level ? "HSK " + l.level : tracks[filter]} ·{" "}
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
        </>
      )}

      <B
        kind="ghost"
        icon={showTools ? "chevron-up" : "chevron-down"}
        title={showTools ? "Ẩn công cụ bổ trợ" : "Công cụ bổ trợ lộ trình"}
        on={() => setShowTools(!showTools)}
      />
      {showTools && (
        <>
          <Item
            icon="git-branch"
            kind={1}
            title="Họ chữ theo bộ thủ (Học 1 biết 5)"
            sub="Liên kết các từ chung bộ thủ trong toàn bộ 27 bài"
            on={() => go({ page: "families" })}
          />
          {!offline && (
            <>
              <Item
                icon="award"
                title="Xác định điểm bắt đầu"
                sub="Kiểm tra 12 câu đầu vào"
                on={() => go({ page: "exams" })}
              />
              <B
                kind="outline"
                title="Lộ trình đầy đủ trên web (HSK 2.0 & 3.0)"
                on={() =>
                  go({ page: "web", id: "/learn", arg: "Lộ trình đầy đủ" })
                }
              />
            </>
          )}
        </>
      )}
    </Page>
  );
}
