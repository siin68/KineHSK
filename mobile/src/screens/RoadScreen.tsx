import React, { useEffect, useMemo, useState } from "react";
import { View } from "react-native";
import Icon from "@expo/vector-icons/Feather";
import { catalog, tracks, unifiedStages, unlocked } from "../types/model";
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
} from "../components/ui";

const ALL_LABEL = "1 lộ trình";

export function RoadScreen() {
  const { go, roadTrack, stats: s, p, offline } = useApp();
  const [filter, setFilter] = useState<string>(roadTrack || "all");
  const stages = useMemo(() => unifiedStages(), []);
  const defaultStageKey = useMemo(() => {
    const firstOpen = stages.find((st) =>
      st.items.some((l) => !unlocked(s, l.slug)),
    );
    return (firstOpen ?? stages[0])?.key ?? "";
  }, [stages, s]);
  const [expandedKey, setExpandedKey] = useState<string>("");
  const [showTools, setShowTools] = useState(false);

  useEffect(() => {
    if (roadTrack) {
      setFilter(roadTrack);
    }
  }, [roadTrack]);

  const chipItems = [ALL_LABEL, ...Object.values(tracks)];
  const activeChip = filter === "all" ? ALL_LABEL : tracks[filter] || ALL_LABEL;
  const activeKey = expandedKey || defaultStageKey;

  const doneCount = catalog.filter((l) => unlocked(s, l.slug)).length;

  return (
    <Page refresh={!offline}>
      <Head>Lộ trình học</Head>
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
        <>
          <Card style={{ backgroundColor: p.mint, borderColor: p.jade }}>
            <Row style={{ justifyContent: "space-between" }}>
              <T bold color={p.jade}>
                1 lộ trình từ gốc đến ứng dụng
              </T>
              <T bold color={p.jade}>
                {doneCount}/{catalog.length} bài
              </T>
            </Row>
            <Bar value={doneCount / Math.max(1, catalog.length)} />
            <Sub>
              Chạm vào từng chặng để mở bài học hoặc kiểm tra Học vượt (tối đa 2
              lỗi).
            </Sub>
          </Card>

          {stages.map((stage, idx) => {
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
                  onPress={() =>
                    setExpandedKey(isOpen ? "__none__" : stage.key)
                  }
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
                        title={
                          stageDone
                            ? "Ôn lại chặng"
                            : "Học · " + nextInStage.title
                        }
                        icon="play"
                        on={() => go({ page: "lesson", id: nextInStage.slug })}
                      />
                      {!offline && !stageDone && stage.canAdvance && (
                        <B
                          kind="outline"
                          icon="fast-forward"
                          title="Học vượt"
                          on={() =>
                            go({ page: "advance", id: nextInStage.slug })
                          }
                        />
                      )}
                    </Row>
                  </>
                )}
              </Card>
            );
          })}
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
