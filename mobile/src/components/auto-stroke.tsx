import strokesRaw from "../../generated/strokes.json";
import React, { useEffect, useMemo, useRef, useState } from "react";
import { Animated, Easing, Text, View } from "react-native";
import Svg, { Circle, ClipPath, Defs, G, Line, Path } from "react-native-svg";
import {
  extractHanzi,
  medianPath,
  medianWaypoints,
  strokeDurationMs,
  type StrokeData,
} from "../../generated/stroke-order";
import { useApp } from "../state/app-context";

const STROKES = strokesRaw as Record<string, StrokeData>;
const AnimatedPath = Animated.createAnimatedComponent(Path);
const AnimatedCircle = Animated.createAnimatedComponent(Circle);

export function AutoStroke({
  word,
  size = 228,
  onCharChange,
}: {
  word: string;
  size?: number;
  onCharChange?: (charIndex: number) => void;
}) {
  const { p } = useApp();
  const chars = useMemo(() => extractHanzi(word), [word]);
  const [step, setStep] = useState({ charIndex: 0, strokeIndex: -1 });
  const [dashProgress] = useState(() => new Animated.Value(0));
  const onCharRef = useRef(onCharChange);

  useEffect(() => {
    onCharRef.current = onCharChange;
  }, [onCharChange]);

  useEffect(() => {
    const validIndices = chars
      .map((c, idx) => (STROKES[c] ? idx : -1))
      .filter((idx) => idx >= 0);
    if (!validIndices.length) return;

    let alive = true;
    let timer: ReturnType<typeof setTimeout> | null = null;
    let raf = 0;
    let anim: Animated.CompositeAnimation | null = null;

    const wait = (ms: number) =>
      new Promise<void>((resolve) => {
        timer = setTimeout(resolve, ms);
      });

    const nextFrame = () =>
      new Promise<void>((resolve) => {
        raf = requestAnimationFrame(() => resolve());
      });

    const playStroke = (duration: number) =>
      new Promise<void>((resolve) => {
        dashProgress.setValue(0);
        anim = Animated.timing(dashProgress, {
          toValue: 1,
          duration,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: false,
        });
        anim.start(() => resolve());
      });

    async function loop() {
      while (alive) {
        for (const cIdx of validIndices) {
          if (!alive) return;
          const data = STROKES[chars[cIdx]];
          if (!data) continue;
          const medians = data.medians.map((pts) => medianPath(pts));
          onCharRef.current?.(cIdx);
          dashProgress.setValue(0);
          setStep({ charIndex: cIdx, strokeIndex: -1 });
          await wait(260);
          if (!alive) return;

          for (let s = 0; s < data.strokes.length; s++) {
            if (!alive) return;
            dashProgress.setValue(0);
            setStep({ charIndex: cIdx, strokeIndex: s });
            await nextFrame();
            if (!alive) return;
            const dur = strokeDurationMs(medians[s]?.length ?? 360);
            await playStroke(dur);
            if (!alive) return;
            dashProgress.setValue(0);
            setStep({ charIndex: cIdx, strokeIndex: s + 1 });
            await wait(160);
          }

          setStep({ charIndex: cIdx, strokeIndex: data.strokes.length });
          await wait(validIndices.length > 1 ? 780 : 1080);
        }
      }
    }

    void loop();
    return () => {
      alive = false;
      if (timer) clearTimeout(timer);
      if (raf) cancelAnimationFrame(raf);
      anim?.stop();
    };
  }, [chars, dashProgress]);

  const activeChar = chars[step.charIndex] ?? chars[0];
  const data = activeChar ? STROKES[activeChar] : undefined;
  const medians = useMemo(
    () => (data ? data.medians.map((pts) => medianPath(pts)) : []),
    [data],
  );
  const waypoints = useMemo(
    () => (data ? data.medians.map((pts) => medianWaypoints(pts)) : []),
    [data],
  );

  if (!data) return null;

  const charCode = activeChar.codePointAt(0) ?? 0;
  const sIdx = step.strokeIndex;
  const isDrawing = sIdx >= 0 && sIdx < data.strokes.length;
  const activeMedian = isDrawing ? medians[sIdx] : undefined;
  const activeWaypoints = isDrawing ? waypoints[sIdx] : undefined;
  const dashTotal = activeMedian ? activeMedian.length : 1;
  const dashOffset = dashProgress.interpolate({
    inputRange: [0, 1],
    outputRange: [dashTotal, 0],
  });
  const strokeOpacity = dashProgress.interpolate({
    inputRange: [0, 0.015, 1],
    outputRange: [0, 1, 1],
  });
  const tipX = activeWaypoints
    ? dashProgress.interpolate({
        inputRange: activeWaypoints.inputRange,
        outputRange: activeWaypoints.xs,
      })
    : 512;
  const tipY = activeWaypoints
    ? dashProgress.interpolate({
        inputRange: activeWaypoints.inputRange,
        outputRange: activeWaypoints.ys,
      })
    : 450;
  const tipOpacity = dashProgress.interpolate({
    inputRange: [0, 0.06, 0.9, 1],
    outputRange: [0, 1, 1, 0],
  });
  const clipId = `ms-${charCode}-${sIdx}`;
  const doneCount = sIdx < 0 ? 0 : sIdx;

  return (
    <View
      pointerEvents="none"
      style={{
        width: size,
        height: size,
        borderRadius: 18,
        borderWidth: 1,
        borderColor: p.line,
        backgroundColor: p.bg,
        alignItems: "center",
        justifyContent: "center",
        overflow: "hidden",
      }}
    >
      <Svg width={size} height={size} viewBox="-16 -16 1056 1056">
        <Defs>
          {data.strokes.map((d, idx) => (
            <ClipPath
              key={`cp-${charCode}-${idx}`}
              id={`ms-${charCode}-${idx}`}
            >
              <Path d={d} />
            </ClipPath>
          ))}
        </Defs>

        <G
          stroke={p.line}
          strokeWidth={10}
          strokeDasharray="34,26"
          fill="none"
          opacity={0.82}
        >
          <Line x1={512} y1={-16} x2={512} y2={1040} />
          <Line x1={-16} y1={512} x2={1040} y2={512} />
          <Line x1={-16} y1={-16} x2={1040} y2={1040} opacity={0.42} />
          <Line x1={1040} y1={-16} x2={-16} y2={1040} opacity={0.42} />
        </G>

        <G transform="translate(0, 900) scale(1, -1)">
          {data.strokes.map((d, idx) => (
            <Path key={`bg-${idx}`} d={d} fill={p.line} opacity={0.55} />
          ))}

          {data.strokes.slice(0, doneCount).map((d, idx) => (
            <Path key={`done-${idx}`} d={d} fill={p.ink} />
          ))}

          {isDrawing && activeMedian ? (
            <AnimatedPath
              key={`draw-${charCode}-${sIdx}`}
              clipPath={`url(#${clipId})`}
              d={activeMedian.d}
              fill="none"
              stroke={p.ink}
              strokeOpacity={strokeOpacity}
              strokeWidth={200}
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeDasharray={[dashTotal, dashTotal]}
              strokeDashoffset={dashOffset}
            />
          ) : null}

          {isDrawing && activeWaypoints ? (
            <AnimatedCircle
              key={`tip-${charCode}-${sIdx}`}
              cx={tipX}
              cy={tipY}
              r={34}
              fill={p.accent}
              stroke={p.bg}
              strokeWidth={14}
              opacity={tipOpacity}
            />
          ) : null}
        </G>
      </Svg>
      {chars.length > 1 && (
        <Text
          style={{
            position: "absolute",
            right: 7,
            bottom: 4,
            fontSize: 11,
            fontWeight: "700",
            color: p.muted,
          }}
        >
          {step.charIndex + 1}/{chars.length}
        </Text>
      )}
    </View>
  );
}
