import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  Animated,
  Easing,
  Modal,
  Pressable,
  ScrollView,
  View,
} from "react-native";
import Svg, { Circle, G, Path } from "react-native-svg";
import Icon from "@expo/vector-icons/Feather";
import {
  buildRoadmapModel,
  connectorCurvePath,
  continuousRoadPath,
  nodeActionCopy,
  type RoadmapChapterTone,
  type RoadmapNode,
} from "../../generated/roadmap-path";
import type { RoadmapStage, Stats } from "../types/model";
import { useApp } from "../state/app-context";
import { B, Card, Row, Sub, T, Tap } from "./ui";

const SWING = 0.2;
const ROW_HEIGHT = 118;
const PAD_TOP = 64;
const PAD_BOTTOM = 54;

function nodeY(index: number): number {
  return PAD_TOP + index * ROW_HEIGHT;
}

function toneColors(
  tone: RoadmapChapterTone,
  p: ReturnType<typeof useApp>["p"],
) {
  if (tone === "crimson") {
    return { bg: p.wash, accent: p.accent };
  }
  if (tone === "jade") {
    return { bg: p.mint, accent: p.jade };
  }
  if (tone === "amber") {
    return { bg: p.sand, accent: p.gold };
  }
  return {
    bg: p.dark ? "#22314A" : "#EBF1FF",
    accent: p.dark ? "#9EC0FF" : "#3755A1",
  };
}

function diskColors(
  status: RoadmapNode["status"],
  p: ReturnType<typeof useApp>["p"],
) {
  if (status === "current") {
    return {
      bg: p.dark ? "#FF8E73" : "#C93B27",
      edge: p.dark ? "#B64B3B" : "#8B281D",
      fg: p.dark ? "#2A120B" : "#FFFFFF",
      border: "transparent",
      jewelBg: p.paper,
      jewelFg: p.accent,
    };
  }
  if (status === "done") {
    return {
      bg: p.dark ? "#5CD5AF" : "#158064",
      edge: p.dark ? "#1D765A" : "#0B503E",
      fg: p.dark ? "#0A231C" : "#FFFFFF",
      border: "transparent",
      jewelBg: p.mint,
      jewelFg: p.jade,
    };
  }
  if (status === "advanced") {
    return {
      bg: p.dark ? "#F2BA4E" : "#B66B0F",
      edge: p.dark ? "#9C6A13" : "#784305",
      fg: p.dark ? "#251703" : "#FFFFFF",
      border: "transparent",
      jewelBg: p.sand,
      jewelFg: p.gold,
    };
  }
  return {
    bg: p.dark ? "#25353D" : "#EFECE4",
    edge: p.dark ? "#111B20" : "#C6C2B5",
    fg: p.dark ? "#DDE6EC" : "#333C45",
    border: p.line,
    jewelBg: p.paper,
    jewelFg: p.muted,
  };
}

function StageNodeRow({
  node,
  cx,
  cy,
  stageWidth,
  onPress,
  onQuickLaunch,
  bob,
  pulse,
}: {
  node: RoadmapNode;
  cx: number;
  cy: number;
  stageWidth: number;
  onPress: () => void;
  onQuickLaunch: () => void;
  bob: Animated.Value;
  pulse: Animated.Value;
}) {
  const { p } = useApp();
  const [press] = useState(() => new Animated.Value(0));
  const copy = nodeActionCopy(node);
  const colors = diskColors(node.status, p);
  const isCurrent = node.status === "current";
  const diskSize = isCurrent ? 78 : 70;
  const lipOffset = 7;
  const sampleHanzi = node.previewWords
    .slice(0, 3)
    .map((w) => w.hanzi)
    .join(" · ");

  function animatePress(toValue: number) {
    Animated.timing(press, {
      toValue,
      duration: 85,
      useNativeDriver: true,
    }).start();
  }

  return (
    <View
      style={{
        position: "absolute",
        top: cy - ROW_HEIGHT / 2,
        left: 0,
        right: 0,
        height: ROW_HEIGHT,
      }}
    >
      {copy.floatingTag && (
        <Animated.View
          pointerEvents="none"
          style={{
            position: "absolute",
            left: cx - 58,
            width: 116,
            bottom: ROW_HEIGHT / 2 + diskSize / 2 + 8,
            alignItems: "center",
            zIndex: 6,
            transform: [
              {
                translateY: bob.interpolate({
                  inputRange: [0, 1],
                  outputRange: [0, -5],
                }),
              },
            ],
          }}
        >
          <Row
            style={{
              backgroundColor: p.paper,
              borderColor: p.accent,
              borderWidth: 2,
              borderRadius: 12,
              paddingHorizontal: 10,
              paddingVertical: 4,
              gap: 4,
            }}
          >
            <Icon name="zap" size={11} color={p.accent} />
            <T bold size={10} color={p.accent} style={{ letterSpacing: 0.8 }}>
              {copy.floatingTag}
            </T>
          </Row>
          <View
            style={{
              width: 10,
              height: 10,
              backgroundColor: p.paper,
              borderRightWidth: 2,
              borderBottomWidth: 2,
              borderColor: p.accent,
              transform: [{ rotate: "45deg" }],
              marginTop: -6,
            }}
          />
        </Animated.View>
      )}

      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Chặng ${node.stageNumber}, ${node.title}, ${copy.badge}`}
        onPress={onPress}
        onPressIn={() => animatePress(1)}
        onPressOut={() => animatePress(0)}
        style={{ flex: 1 }}
      >
        <View
          style={{
            position: "absolute",
            left: cx - (diskSize + 16) / 2,
            top: (ROW_HEIGHT - (diskSize + lipOffset + 8)) / 2,
            width: diskSize + 16,
            height: diskSize + lipOffset + 8,
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          {isCurrent && (
            <Animated.View
              pointerEvents="none"
              style={{
                position: "absolute",
                width: diskSize + 16,
                height: diskSize + 16,
                borderRadius: (diskSize + 16) / 2,
                borderWidth: 3,
                borderColor: p.accent,
                opacity: pulse.interpolate({
                  inputRange: [0, 1],
                  outputRange: [0.46, 0.12],
                }),
                transform: [
                  {
                    scale: pulse.interpolate({
                      inputRange: [0, 1],
                      outputRange: [1, 1.11],
                    }),
                  },
                ],
              }}
            />
          )}

          <View
            style={{
              width: diskSize,
              height: diskSize + lipOffset,
              position: "relative",
            }}
          >
            <View
              style={{
                position: "absolute",
                top: lipOffset,
                left: 0,
                width: diskSize,
                height: diskSize,
                borderRadius: diskSize / 2,
                backgroundColor: colors.edge,
              }}
            />
            <Animated.View
              style={{
                position: "absolute",
                top: 0,
                left: 0,
                width: diskSize,
                height: diskSize,
                borderRadius: diskSize / 2,
                backgroundColor: colors.bg,
                borderWidth: node.status === "upcoming" ? 1.5 : 0,
                borderColor: colors.border,
                borderTopWidth: node.status === "upcoming" ? 1.5 : 2.5,
                borderTopColor:
                  node.status === "upcoming" ? colors.border : "#FFFFFF45",
                alignItems: "center",
                justifyContent: "center",
                transform: [
                  {
                    translateY: press.interpolate({
                      inputRange: [0, 1],
                      outputRange: [0, 5],
                    }),
                  },
                ],
              }}
            >
              <View
                pointerEvents="none"
                style={{
                  position: "absolute",
                  top: 5,
                  left: 5,
                  right: 5,
                  bottom: 5,
                  borderRadius: (diskSize - 10) / 2,
                  borderWidth: 1.3,
                  borderColor:
                    node.status === "upcoming"
                      ? "rgba(128,128,128,0.18)"
                      : "rgba(255,255,255,0.25)",
                }}
              />

              <T bold size={isCurrent ? 28 : 24} color={colors.fg}>
                {node.emblem}
              </T>

              {node.endsStage && node.stageComplete && !isCurrent && (
                <View
                  style={{
                    position: "absolute",
                    top: -4,
                    right: -4,
                    width: 24,
                    height: 24,
                    borderRadius: 12,
                    backgroundColor: p.sand,
                    borderWidth: 2,
                    borderColor: p.paper,
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  <Icon name="award" size={12} color={p.gold} />
                </View>
              )}

              <View
                style={{
                  position: "absolute",
                  bottom: -4,
                  right: -4,
                  minWidth: 24,
                  height: 24,
                  paddingHorizontal: 5,
                  borderRadius: 12,
                  backgroundColor: colors.jewelBg,
                  borderWidth: 2,
                  borderColor: p.paper,
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                {node.status === "current" ? (
                  <Icon name="play" size={11} color={colors.jewelFg} />
                ) : node.status === "done" ? (
                  <Icon name="check" size={12} color={colors.jewelFg} />
                ) : node.status === "advanced" ? (
                  <Icon name="fast-forward" size={11} color={colors.jewelFg} />
                ) : (
                  <T bold size={10} color={colors.jewelFg}>
                    {String(node.stepNumber).padStart(2, "0")}
                  </T>
                )}
              </View>
            </Animated.View>
          </View>
        </View>

        <View
          style={[
            {
              position: "absolute",
              top: 16,
              bottom: 16,
              justifyContent: "center",
            },
            node.labelSide === "right"
              ? {
                  left: cx + diskSize / 2 + 10,
                  right: 2,
                  alignItems: "flex-start",
                }
              : {
                  left: 2,
                  right: stageWidth - cx + diskSize / 2 + 10,
                  alignItems: "flex-end",
                },
          ]}
        >
          <View
            style={[
              {
                maxWidth: "100%",
                backgroundColor: isCurrent ? p.wash : p.paper,
                borderColor: isCurrent
                  ? p.accent
                  : node.status === "done"
                    ? p.jade
                    : p.line,
                borderWidth: 1,
                borderRadius: 14,
                paddingVertical: 7,
                paddingHorizontal: 10,
                gap: 1,
              },
              node.labelSide === "right"
                ? { paddingRight: 40 }
                : { paddingLeft: 40 },
            ]}
          >
            <T
              bold
              size={10}
              lines={1}
              color={
                isCurrent
                  ? p.accent
                  : node.status === "done"
                    ? p.jade
                    : node.status === "advanced"
                      ? p.gold
                      : p.muted
              }
            >
              CHẶNG {node.stageNumber} · {node.stageShortLabel.toUpperCase()}
            </T>
            <T
              bold={node.status !== "upcoming"}
              size={13}
              lines={2}
              color={node.status === "upcoming" ? p.muted : p.ink}
              style={{
                textAlign: node.labelSide === "left" ? "right" : "left",
              }}
            >
              {node.title}
            </T>
            {node.isOpenAttempt && typeof node.openCursor === "number" ? (
              <T size={11} color={p.accent} bold lines={1}>
                Đang dừng câu {node.openCursor + 1}
              </T>
            ) : stageWidth >= 330 && sampleHanzi ? (
              <T size={11} color={p.muted} lines={1}>
                {sampleHanzi}
              </T>
            ) : null}
          </View>
        </View>
      </Pressable>

      <Pressable
        accessibilityRole="button"
        accessibilityLabel={
          (node.status === "done"
            ? "Học lại ngay "
            : node.status === "advanced"
              ? "Ôn lại ngay "
              : "Vào học ngay ") + node.title
        }
        onPress={onQuickLaunch}
        style={[
          {
            position: "absolute",
            top: ROW_HEIGHT / 2 - 16,
            width: 32,
            height: 32,
            borderRadius: 16,
            alignItems: "center",
            justifyContent: "center",
            backgroundColor: isCurrent
              ? p.accent
              : node.status === "done"
                ? p.mint
                : node.status === "advanced"
                  ? p.sand
                  : p.wash,
            borderWidth: 1,
            borderColor: isCurrent
              ? p.accent
              : node.status === "done"
                ? p.jade
                : p.line,
          },
          node.labelSide === "right" ? { right: 8 } : { left: 8 },
        ]}
      >
        <Icon
          name={
            node.status === "done" || node.status === "advanced"
              ? "rotate-ccw"
              : "play"
          }
          size={13}
          color={
            isCurrent
              ? p.bg
              : node.status === "done"
                ? p.jade
                : node.status === "advanced"
                  ? p.gold
                  : p.accent
          }
        />
      </Pressable>
    </View>
  );
}

export function MobileRoadmapMap({
  stages,
  stats,
  offline,
  focusSlug,
  onOpenLesson,
  onResumeAttempt,
  onAdvance,
  onScrollToY,
}: {
  stages: RoadmapStage[];
  stats?: Stats;
  offline: boolean;
  focusSlug?: string | null;
  onOpenLesson: (slug: string) => void;
  onResumeAttempt?: (attemptId: string) => void;
  onAdvance: (slug: string) => void;
  onScrollToY?: (y: number) => void;
}) {
  const { p } = useApp();
  const [view, setView] = useState<"map" | "list">("map");
  const [selectedSlug, setSelectedSlug] = useState<string | null>(
    () => focusSlug ?? null,
  );
  const [stageWidth, setStageWidth] = useState(336);
  const [bob] = useState(() => new Animated.Value(0));
  const [pulse] = useState(() => new Animated.Value(0));
  const chapterY = useRef<Record<string, number>>({});
  const trailInnerY = useRef<Record<string, number>>({});
  const trailTopY = useRef(0);
  const didAutoFocus = useRef(false);

  useEffect(() => {
    const bobAnim = Animated.loop(
      Animated.sequence([
        Animated.timing(bob, {
          toValue: 1,
          duration: 1000,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
        Animated.timing(bob, {
          toValue: 0,
          duration: 1000,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
      ]),
    );
    const pulseAnim = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, {
          toValue: 1,
          duration: 1100,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
        Animated.timing(pulse, {
          toValue: 0,
          duration: 1100,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
      ]),
    );
    bobAnim.start();
    pulseAnim.start();
    return () => {
      bobAnim.stop();
      pulseAnim.stop();
    };
  }, [bob, pulse]);

  const model = useMemo(
    () =>
      buildRoadmapModel(
        stages.map((st) => ({
          key: st.key,
          title: st.title,
          phase: st.phase,
          track: st.track,
          canAdvance: st.canAdvance,
          items: st.items.map((l) => ({
            slug: l.slug,
            title: l.title,
            objective: l.objective,
            wordCount: l.words.length,
            previewWords: l.words.slice(0, 4).map((w) => ({
              hanzi: w.simplified,
              pinyin: w.pinyin,
              meaningVi: w.meaningVi,
            })),
          })),
        })),
        {
          doneSlugs: stats?.done ?? [],
          advancedSlugs: stats?.advanced ?? [],
          openAttempt: stats?.open
            ? {
                slug: stats.open.lesson.lessonId,
                id: stats.open.id,
                cursor: stats.open.cursor,
              }
            : null,
        },
      ),
    [stages, stats],
  );

  const current = model.currentNode;
  const percent = Math.round(
    (100 * model.doneCount) / Math.max(1, model.totalCount),
  );
  const ringR = 20;
  const ringC = 2 * Math.PI * ringR;
  const ringOffset = ringC * (1 - percent / 100);

  const roadCurb = p.dark ? "#19262C" : "#DEDCD3";
  const roadBed = p.dark ? "#24353C" : "#ECEAE2";
  const roadDash = p.dark ? "#47606A" : "#B6B2A4";

  function jumpToCurrent() {
    if (!current || !onScrollToY) return;
    setView("map");
    const chapter = model.chapters.find((c) => c.hasCurrent);
    if (!chapter) return;
    const y =
      (chapterY.current[chapter.id] ?? 0) +
      (trailInnerY.current[chapter.id] ?? 0) +
      nodeY(current.indexInChapter) -
      ROW_HEIGHT / 2;
    onScrollToY(trailTopY.current + y);
  }

  function jumpToChapter(id: string) {
    if (!onScrollToY) return;
    const y = chapterY.current[id];
    if (typeof y === "number") {
      onScrollToY(trailTopY.current + y);
    }
  }

  const selected = useMemo(
    () =>
      selectedSlug
        ? (model.allNodes.find((n) => n.slug === selectedSlug) ?? null)
        : null,
    [model.allNodes, selectedSlug],
  );
  const selectedCopy = selected ? nodeActionCopy(selected) : null;

  function tryAutoFocus(completedChapterId: string) {
    if (!focusSlug || didAutoFocus.current || !onScrollToY) return;
    const ch = model.chapters.find((c) =>
      c.nodes.some((n) => n.slug === focusSlug),
    );
    if (!ch || ch.id !== completedChapterId) return;
    const targetNode = ch.nodes.find((n) => n.slug === focusSlug);
    const chTop = chapterY.current[ch.id];
    const trTop = trailInnerY.current[ch.id];
    if (!targetNode || typeof chTop !== "number" || typeof trTop !== "number") {
      return;
    }
    didAutoFocus.current = true;
    onScrollToY(
      trailTopY.current +
        chTop +
        trTop +
        nodeY(targetNode.indexInChapter) -
        ROW_HEIGHT / 2,
    );
  }

  return (
    <View style={{ gap: 14 }}>
      <Card
        style={{
          gap: 12,
          padding: 16,
          backgroundColor: p.paper,
          borderColor: p.line,
        }}
      >
        <Row style={{ justifyContent: "space-between", alignItems: "center" }}>
          <View style={{ flex: 1, gap: 4 }}>
            <T bold size={11} color={p.accent} style={{ letterSpacing: 1 }}>
              {current
                ? `CHẶNG ${current.stageNumber}/18 · ${current.stageTitle.toUpperCase()}`
                : "ĐÃ CHINH PHỤC TOÀN BỘ LỘ TRÌNH"}
            </T>
            {current ? (
              <Row style={{ gap: 9 }}>
                <View
                  style={{
                    width: 34,
                    height: 34,
                    borderRadius: 11,
                    backgroundColor: p.wash,
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  <T bold size={18} color={p.accent}>
                    {current.emblem}
                  </T>
                </View>
                <View style={{ flex: 1 }}>
                  <T bold size={16} lines={1}>
                    {current.title}
                  </T>
                  <T size={12} color={p.muted} lines={1}>
                    {current.isOpenAttempt &&
                    typeof current.openCursor === "number"
                      ? `Đang dừng ở câu ${current.openCursor + 1}`
                      : "Chạm huân chương bất kỳ để học / học lại"}
                  </T>
                </View>
              </Row>
            ) : (
              <Sub>Chạm bất kỳ huân chương chặng nào để học lại ngay.</Sub>
            )}
          </View>

          <View
            style={{
              width: 52,
              height: 52,
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <Svg width={52} height={52}>
              <G rotation="-90" origin="26, 26">
                <Circle
                  cx={26}
                  cy={26}
                  r={ringR}
                  stroke={p.line}
                  strokeWidth={4.5}
                  fill="none"
                />
                <Circle
                  cx={26}
                  cy={26}
                  r={ringR}
                  stroke={p.jade}
                  strokeWidth={4.5}
                  strokeLinecap="round"
                  strokeDasharray={`${ringC} ${ringC}`}
                  strokeDashoffset={ringOffset}
                  fill="none"
                />
              </G>
            </Svg>
            <T bold size={11} style={{ position: "absolute" }}>
              {percent}%
            </T>
          </View>
        </Row>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ gap: 8 }}
        >
          {model.chapters.map((ch) => {
            const chPct = Math.round(
              (100 * ch.doneCount) / Math.max(1, ch.totalCount),
            );
            return (
              <Tap key={ch.id} onPress={() => jumpToChapter(ch.id)}>
                <View
                  style={{
                    width: 112,
                    padding: 9,
                    borderRadius: 14,
                    borderWidth: 1,
                    backgroundColor: ch.hasCurrent
                      ? p.wash
                      : ch.complete
                        ? p.mint
                        : p.bg,
                    borderColor: ch.hasCurrent
                      ? p.accent
                      : ch.complete
                        ? p.jade
                        : p.line,
                    gap: 5,
                  }}
                >
                  <Row style={{ justifyContent: "space-between" }}>
                    <View
                      style={{
                        width: 22,
                        height: 22,
                        borderRadius: 7,
                        backgroundColor: ch.hasCurrent
                          ? p.accent
                          : ch.complete
                            ? p.jade
                            : p.paper,
                        alignItems: "center",
                        justifyContent: "center",
                      }}
                    >
                      <T
                        bold
                        size={11}
                        color={ch.hasCurrent || ch.complete ? p.bg : p.ink}
                      >
                        {ch.complete ? "✓" : ch.seal}
                      </T>
                    </View>
                    <T bold size={11} color={p.muted}>
                      {ch.doneCount}/{ch.totalCount}
                    </T>
                  </Row>
                  <T bold size={12} lines={1}>
                    {ch.shortTitle}
                  </T>
                  <View
                    style={{
                      height: 4,
                      borderRadius: 2,
                      backgroundColor: p.line,
                      overflow: "hidden",
                    }}
                  >
                    <View
                      style={{
                        height: 4,
                        borderRadius: 2,
                        width: `${chPct}%`,
                        backgroundColor: ch.hasCurrent ? p.accent : p.jade,
                      }}
                    />
                  </View>
                </View>
              </Tap>
            );
          })}
        </ScrollView>

        <Row wrap style={{ gap: 8 }}>
          {current && onScrollToY && (
            <Tap onPress={jumpToCurrent}>
              <Row
                style={{
                  backgroundColor: p.wash,
                  borderColor: p.accent,
                  borderWidth: 1,
                  borderRadius: 12,
                  paddingHorizontal: 12,
                  minHeight: 38,
                  gap: 6,
                }}
              >
                <Icon name="crosshair" size={14} color={p.accent} />
                <T bold size={12} color={p.accent}>
                  Về vị trí đang học
                </T>
              </Row>
            </Tap>
          )}
          <Row
            style={{
              backgroundColor: p.bg,
              borderColor: p.line,
              borderWidth: 1,
              borderRadius: 12,
              padding: 3,
              gap: 3,
              marginLeft: "auto",
            }}
          >
            <Tap onPress={() => setView("map")}>
              <Row
                style={{
                  backgroundColor: view === "map" ? p.paper : "transparent",
                  borderRadius: 9,
                  paddingHorizontal: 10,
                  minHeight: 32,
                  gap: 5,
                }}
              >
                <Icon
                  name="map"
                  size={13}
                  color={view === "map" ? p.ink : p.muted}
                />
                <T bold size={12} color={view === "map" ? p.ink : p.muted}>
                  Bản đồ
                </T>
              </Row>
            </Tap>
            <Tap onPress={() => setView("list")}>
              <Row
                style={{
                  backgroundColor: view === "list" ? p.paper : "transparent",
                  borderRadius: 9,
                  paddingHorizontal: 10,
                  minHeight: 32,
                  gap: 5,
                }}
              >
                <Icon
                  name="list"
                  size={13}
                  color={view === "list" ? p.ink : p.muted}
                />
                <T bold size={12} color={view === "list" ? p.ink : p.muted}>
                  Danh sách
                </T>
              </Row>
            </Tap>
          </Row>
        </Row>
      </Card>

      <View
        onLayout={(e) => {
          trailTopY.current = e.nativeEvent.layout.y;
          const w = Math.round(e.nativeEvent.layout.width);
          const next = Math.min(Math.max(w, 276), 440);
          if (Math.abs(next - stageWidth) > 4) setStageWidth(next);
        }}
        style={{ gap: 26 }}
      >
        {view === "map"
          ? model.chapters.map((chapter) => {
              const colors = toneColors(chapter.tone, p);
              const count = chapter.nodes.length;
              const stageHeight =
                PAD_TOP + PAD_BOTTOM + Math.max(0, count - 1) * ROW_HEIGHT;
              const points = chapter.nodes.map((n, i) => ({
                x: stageWidth * (0.5 + n.offset * SWING),
                y: nodeY(i),
              }));
              const fullRoad = continuousRoadPath(points);
              const chPct = Math.round(
                (100 * chapter.doneCount) / Math.max(1, chapter.totalCount),
              );

              return (
                <View
                  key={chapter.id}
                  onLayout={(e) => {
                    chapterY.current[chapter.id] = e.nativeEvent.layout.y;
                    tryAutoFocus(chapter.id);
                  }}
                  style={{ gap: 10 }}
                >
                  <View
                    style={{
                      overflow: "hidden",
                      backgroundColor: colors.bg,
                      borderColor: p.line,
                      borderWidth: 1,
                      borderLeftWidth: 6,
                      borderLeftColor: colors.accent,
                      borderRadius: 22,
                      padding: 16,
                      gap: 9,
                    }}
                  >
                    <T
                      bold
                      size={66}
                      color={colors.accent}
                      style={{
                        position: "absolute",
                        right: 10,
                        bottom: -16,
                        opacity: 0.11,
                      }}
                    >
                      {chapter.seal}
                    </T>

                    <Row style={{ justifyContent: "space-between" }}>
                      <View style={{ flex: 1, gap: 2 }}>
                        <T
                          bold
                          size={11}
                          color={colors.accent}
                          style={{ letterSpacing: 1 }}
                        >
                          PHẦN {chapter.number} · {chapter.phase.toUpperCase()}
                          {chapter.hasCurrent ? " · ĐANG HỌC" : ""}
                        </T>
                        <T bold size={18}>
                          {chapter.title}
                        </T>
                      </View>
                      <View
                        style={{
                          backgroundColor: p.paper,
                          borderColor: p.line,
                          borderWidth: 1,
                          borderRadius: 99,
                          paddingHorizontal: 10,
                          paddingVertical: 4,
                        }}
                      >
                        <T
                          bold
                          size={12}
                          color={chapter.complete ? p.jade : p.ink}
                        >
                          {chapter.complete ? "✓ " : ""}
                          {chapter.doneCount}/{chapter.totalCount} bài
                        </T>
                      </View>
                    </Row>

                    <Sub>{chapter.subtitle}</Sub>

                    <View
                      style={{
                        height: 6,
                        borderRadius: 3,
                        backgroundColor: p.paper,
                        overflow: "hidden",
                      }}
                    >
                      <View
                        style={{
                          height: 6,
                          borderRadius: 3,
                          width: `${chPct}%`,
                          backgroundColor: colors.accent,
                        }}
                      />
                    </View>

                    {!offline && chapter.advanceStage && (
                      <Tap
                        onPress={() => onAdvance(chapter.advanceStage!.slug)}
                        style={{ alignSelf: "flex-start" }}
                      >
                        <Row
                          style={{
                            backgroundColor: p.paper,
                            borderColor: p.line,
                            borderWidth: 1,
                            borderRadius: 11,
                            paddingHorizontal: 11,
                            minHeight: 36,
                            gap: 6,
                          }}
                        >
                          <Icon
                            name="fast-forward"
                            size={14}
                            color={p.accent}
                          />
                          <T bold size={12} color={p.accent}>
                            Học vượt · {chapter.advanceStage.stageTitle}
                          </T>
                        </Row>
                      </Tap>
                    )}
                  </View>

                  <View
                    onLayout={(e) => {
                      trailInnerY.current[chapter.id] = e.nativeEvent.layout.y;
                      tryAutoFocus(chapter.id);
                    }}
                    style={{
                      width: stageWidth,
                      height: stageHeight,
                      alignSelf: "center",
                      position: "relative",
                    }}
                  >
                    <Svg
                      width={stageWidth}
                      height={stageHeight}
                      style={{ position: "absolute", top: 0, left: 0 }}
                    >
                      {points.map((pt, idx) => {
                        if (idx % 2 !== 0) return null;
                        const ambX =
                          pt.x < stageWidth / 2 ? stageWidth - 36 : 36;
                        return (
                          <G key={"amb-" + idx} opacity={0.25}>
                            <Circle
                              cx={ambX}
                              cy={pt.y - 14}
                              r={2.5}
                              fill={p.muted}
                            />
                            <Path
                              d={`M ${ambX - 14} ${pt.y + 8} Q ${ambX} ${pt.y + 2} ${ambX + 14} ${pt.y + 8}`}
                              stroke={p.line}
                              strokeWidth={2}
                              strokeLinecap="round"
                              fill="none"
                            />
                          </G>
                        );
                      })}

                      {fullRoad ? (
                        <>
                          <Path
                            d={fullRoad}
                            fill="none"
                            stroke={roadCurb}
                            strokeWidth={20}
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          />
                          <Path
                            d={fullRoad}
                            fill="none"
                            stroke={roadBed}
                            strokeWidth={14}
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          />
                        </>
                      ) : null}

                      {chapter.nodes.map((node, idx) => {
                        const next = points[idx + 1];
                        if (!next) return null;
                        const cur = points[idx];
                        const seg = connectorCurvePath(
                          cur.x,
                          cur.y,
                          next.x,
                          next.y,
                        );
                        const segDone =
                          node.previouslyDone ||
                          node.status === "done" ||
                          node.status === "advanced";
                        return segDone ? (
                          <G key={"seg-" + node.slug}>
                            <Path
                              d={seg}
                              fill="none"
                              stroke={p.jade}
                              strokeWidth={8.5}
                              strokeLinecap="round"
                            />
                            <Path
                              d={seg}
                              fill="none"
                              stroke="#FFFFFF"
                              strokeOpacity={0.34}
                              strokeWidth={2.2}
                              strokeLinecap="round"
                            />
                          </G>
                        ) : (
                          <Path
                            key={"seg-" + node.slug}
                            d={seg}
                            fill="none"
                            stroke={roadDash}
                            strokeWidth={2.8}
                            strokeLinecap="round"
                            strokeDasharray="6,9"
                          />
                        );
                      })}
                    </Svg>

                    {chapter.nodes.map((node, idx) => (
                      <StageNodeRow
                        key={node.slug}
                        node={node}
                        cx={points[idx].x}
                        cy={points[idx].y}
                        stageWidth={stageWidth}
                        bob={bob}
                        pulse={pulse}
                        onPress={() => setSelectedSlug(node.slug)}
                        onQuickLaunch={() => {
                          if (
                            node.isOpenAttempt &&
                            node.openAttemptId &&
                            onResumeAttempt
                          ) {
                            onResumeAttempt(node.openAttemptId);
                          } else {
                            onOpenLesson(node.slug);
                          }
                        }}
                      />
                    ))}
                  </View>

                  <Row
                    style={{
                      alignSelf: "center",
                      backgroundColor: chapter.complete ? p.mint : p.paper,
                      borderColor: chapter.complete ? p.jade : p.line,
                      borderWidth: 1,
                      borderRadius: 99,
                      paddingHorizontal: 15,
                      paddingVertical: 6,
                      gap: 6,
                    }}
                  >
                    <Icon
                      name={chapter.complete ? "award" : "flag"}
                      size={13}
                      color={chapter.complete ? p.jade : p.muted}
                    />
                    <T
                      bold
                      size={12}
                      color={chapter.complete ? p.jade : p.muted}
                    >
                      {chapter.complete
                        ? `Đã chinh phục Phần ${chapter.number} · ${chapter.shortTitle}`
                        : `Đích Phần ${chapter.number} · Còn ${chapter.totalCount - chapter.doneCount} bài`}
                    </T>
                  </Row>
                </View>
              );
            })
          : model.chapters.map((chapter) => (
              <Card key={chapter.id} style={{ gap: 10, padding: 15 }}>
                <Row style={{ justifyContent: "space-between" }}>
                  <View style={{ flex: 1 }}>
                    <T bold size={11} color={p.muted}>
                      PHẦN {chapter.number} · {chapter.phase.toUpperCase()}
                    </T>
                    <T bold size={17}>
                      {chapter.title}
                    </T>
                  </View>
                  <T bold color={chapter.complete ? p.jade : p.muted}>
                    {chapter.doneCount}/{chapter.totalCount}
                  </T>
                </Row>
                {chapter.nodes.map((node) => {
                  const dc = diskColors(node.status, p);
                  return (
                    <Tap
                      key={node.slug}
                      onPress={() => setSelectedSlug(node.slug)}
                    >
                      <Row
                        style={{
                          padding: 11,
                          borderRadius: 14,
                          backgroundColor: node.isCurrent ? p.wash : p.bg,
                          borderColor: node.isCurrent ? p.accent : p.line,
                          borderWidth: 1,
                        }}
                      >
                        <View
                          style={{
                            width: 38,
                            height: 38,
                            borderRadius: 12,
                            backgroundColor: dc.bg,
                            alignItems: "center",
                            justifyContent: "center",
                          }}
                        >
                          <T bold size={17} color={dc.fg}>
                            {node.emblem}
                          </T>
                        </View>
                        <View style={{ flex: 1 }}>
                          <T bold size={15}>
                            {node.title}
                          </T>
                          <Sub>
                            Chặng {node.stageNumber} · {node.stageTitle} ·{" "}
                            {node.wordCount} từ
                          </Sub>
                        </View>
                        <T bold size={12} color={p.accent}>
                          {node.status === "done"
                            ? "Học lại"
                            : node.status === "advanced"
                              ? "Ôn lại"
                              : node.isCurrent
                                ? "Đang học"
                                : "Mở"}
                        </T>
                      </Row>
                    </Tap>
                  );
                })}
              </Card>
            ))}
      </View>

      <Modal
        visible={!!selected}
        transparent
        animationType="fade"
        onRequestClose={() => setSelectedSlug(null)}
      >
        <Pressable
          onPress={() => setSelectedSlug(null)}
          style={{
            flex: 1,
            backgroundColor: "rgba(0,0,0,0.52)",
            justifyContent: "flex-end",
          }}
        >
          <Pressable
            onPress={(e) => e.stopPropagation()}
            style={{
              backgroundColor: p.paper,
              borderTopLeftRadius: 28,
              borderTopRightRadius: 28,
              borderTopWidth: 1,
              borderColor: p.line,
              padding: 20,
              paddingBottom: 28,
              gap: 14,
            }}
          >
            <View
              style={{
                width: 40,
                height: 4,
                borderRadius: 2,
                backgroundColor: p.line,
                alignSelf: "center",
              }}
            />
            {selected && selectedCopy && (
              <>
                <Row style={{ justifyContent: "space-between" }}>
                  <View style={{ flex: 1, gap: 4 }}>
                    <T
                      bold
                      size={11}
                      color={p.muted}
                      style={{ letterSpacing: 1 }}
                    >
                      CHẶNG {selected.stageNumber} ·{" "}
                      {selected.stageTitle.toUpperCase()}
                    </T>
                    <View
                      style={{
                        alignSelf: "flex-start",
                        paddingHorizontal: 10,
                        paddingVertical: 4,
                        borderRadius: 99,
                        backgroundColor:
                          selected.status === "done"
                            ? p.mint
                            : selected.status === "advanced"
                              ? p.sand
                              : selected.status === "current"
                                ? p.wash
                                : p.bg,
                      }}
                    >
                      <T
                        bold
                        size={12}
                        color={
                          selected.status === "done"
                            ? p.jade
                            : selected.status === "advanced"
                              ? p.gold
                              : selected.status === "current"
                                ? p.accent
                                : p.muted
                        }
                      >
                        {selectedCopy.badge}
                      </T>
                    </View>
                  </View>
                  <Tap
                    onPress={() => setSelectedSlug(null)}
                    label="Đóng thẻ chặng"
                  >
                    <View
                      style={{
                        width: 40,
                        height: 40,
                        borderRadius: 12,
                        backgroundColor: p.bg,
                        borderWidth: 1,
                        borderColor: p.line,
                        alignItems: "center",
                        justifyContent: "center",
                      }}
                    >
                      <Icon name="x" size={18} color={p.muted} />
                    </View>
                  </Tap>
                </Row>

                <Row style={{ gap: 12, alignItems: "center" }}>
                  <View
                    style={{
                      width: 52,
                      height: 52,
                      borderRadius: 16,
                      backgroundColor:
                        selected.status === "done"
                          ? p.mint
                          : selected.status === "advanced"
                            ? p.sand
                            : p.wash,
                      alignItems: "center",
                      justifyContent: "center",
                    }}
                  >
                    <T
                      bold
                      size={26}
                      color={
                        selected.status === "done"
                          ? p.jade
                          : selected.status === "advanced"
                            ? p.gold
                            : p.accent
                      }
                    >
                      {selected.emblem}
                    </T>
                  </View>
                  <View style={{ flex: 1, gap: 2 }}>
                    <T bold size={20}>
                      {selected.title}
                    </T>
                    {selected.objective ? (
                      <Sub>{selected.objective}</Sub>
                    ) : null}
                    <T size={12} color={p.jade} bold>
                      {selected.wordCount} từ mới · Bài {selected.stepNumber}/
                      {model.totalCount}
                    </T>
                  </View>
                </Row>

                {selected.previewWords.length > 0 && (
                  <Row wrap style={{ gap: 7 }}>
                    {selected.previewWords.map((w) => (
                      <View
                        key={w.hanzi}
                        style={{
                          flexDirection: "row",
                          alignItems: "center",
                          gap: 5,
                          paddingHorizontal: 10,
                          paddingVertical: 5,
                          borderRadius: 11,
                          backgroundColor: p.bg,
                          borderWidth: 1,
                          borderColor: p.line,
                        }}
                      >
                        <T bold size={14}>
                          {w.hanzi}
                        </T>
                        {w.meaningVi ? (
                          <T size={12} color={p.muted}>
                            · {w.meaningVi}
                          </T>
                        ) : null}
                      </View>
                    ))}
                  </Row>
                )}

                <View style={{ gap: 10 }}>
                  {selected.isOpenAttempt &&
                  selected.openAttemptId &&
                  onResumeAttempt ? (
                    <>
                      <B
                        title={selectedCopy.primaryLabel}
                        icon="play"
                        on={() => {
                          const id = selected.openAttemptId!;
                          setSelectedSlug(null);
                          onResumeAttempt(id);
                        }}
                      />
                      <B
                        kind="outline"
                        title="Xem lại bài học"
                        icon="book-open"
                        on={() => {
                          const slug = selected.slug;
                          setSelectedSlug(null);
                          onOpenLesson(slug);
                        }}
                      />
                    </>
                  ) : (
                    <B
                      title={selectedCopy.primaryLabel}
                      icon={
                        selected.status === "done" ||
                        selected.status === "advanced"
                          ? "rotate-ccw"
                          : "play"
                      }
                      on={() => {
                        const slug = selected.slug;
                        setSelectedSlug(null);
                        onOpenLesson(slug);
                      }}
                    />
                  )}
                  {!offline &&
                    selected.canAdvanceStage &&
                    selected.advanceSlug && (
                      <B
                        kind="soft"
                        title={`Học vượt · ${selected.stageShortLabel}`}
                        icon="fast-forward"
                        on={() => {
                          const slug = selected.advanceSlug!;
                          setSelectedSlug(null);
                          onAdvance(slug);
                        }}
                      />
                    )}
                </View>
              </>
            )}
          </Pressable>
        </Pressable>
      </Modal>
    </View>
  );
}
