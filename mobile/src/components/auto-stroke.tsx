import strokesRaw from "../../generated/strokes.json";
import React, { useEffect, useMemo, useRef, useState } from "react";
import { Animated, Easing, Text, View } from "react-native";
import Svg, { ClipPath, Defs, G, Line, Path } from "react-native-svg";
import {
  extractHanzi,
  medianPath,
  strokeDurationMs,
  type StrokeData,
} from "../../generated/stroke-order";
import { useApp } from "../state/app-context";

const STROKES = strokesRaw as Record<string, StrokeData>;
const AnimatedPath = Animated.createAnimatedComponent(Path);

export function AutoStroke({
  word,
  size = 152,
  onCharChange,
}: {
  word: string;
  size?: number;
  onCharChange?: (charIndex: number) => void;
}) {
  const { p } = useApp();
  const chars = useMemo(() => extractHanzi(word), [word]);
  const [step, setStep] = useState({ charIndex: 0, strokeIndex: 0 });
  const dashProgress = useRef(new Animated.Value(0)).current;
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
    let anim: Animated.CompositeAnimation | null = null;

    const wait = (ms: number) =>
      new Promise<void>((resolve) => {
        timer = setTimeout(resolve, ms);
      });

    const playStroke = (duration: number) =>
      new Promise<void>((resolve) => {
        dashProgress.setValue(0);
        anim = Animated.timing(dashProgress, {
          toValue: 1,
          duration,
          easing: Easing.out(Easing.quad),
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
          setStep({ charIndex: cIdx, strokeIndex: 0 });
          await wait(200);
          if (!alive) return;

          for (let s = 0; s < data.strokes.length; s++) {
            if (!alive) return;
            setStep({ charIndex: cIdx, strokeIndex: s });
            const dur = strokeDurationMs(medians[s]?.length ?? 300);
            await playStroke(dur);
            if (!alive) return;
            await wait(110);
          }

          setStep({ charIndex: cIdx, strokeIndex: data.strokes.length });
          await wait(validIndices.length > 1 ? 650 : 950);
        }
      }
    }

    void loop();
    return () => {
      alive = false;
      if (timer) clearTimeout(timer);
      anim?.stop();
    };
  }, [chars, dashProgress]);

  const activeChar = chars[step.charIndex] ?? chars[0];
  const data = activeChar ? STROKES[activeChar] : undefined;
  const medians = useMemo(
    () => (data ? data.medians.map((pts) => medianPath(pts)) : []),
    [data],
  );

  if (!data) return null;

  const sIdx = step.strokeIndex;
  const activeMedian = medians[sIdx];
  const dashTotal = activeMedian ? activeMedian.length + 260 : 1;
  const dashOffset = dashProgress.interpolate({
    inputRange: [0, 1],
    outputRange: [dashTotal, 0],
  });
  const strokeOpacity = dashProgress.interpolate({
    inputRange: [0, 0.02, 1],
    outputRange: [0, 1, 1],
  });
  const clipId = `ms-${step.charIndex}-${sIdx}`;

  return (
    <View
      pointerEvents="none"
      style={{
        width: size,
        height: size,
        borderRadius: 16,
        borderWidth: 1,
        borderColor: p.line,
        backgroundColor: p.bg,
        alignItems: "center",
        justifyContent: "center",
        overflow: "hidden",
      }}
    >
      <Svg width={size} height={size} viewBox="-64 -64 1152 1152">
        {sIdx < data.strokes.length && activeMedian ? (
          <Defs>
            <ClipPath id={clipId}>
              <G transform="translate(0, 900) scale(1, -1)">
                <Path d={data.strokes[sIdx]} />
              </G>
            </ClipPath>
          </Defs>
        ) : null}

        <G
          stroke={p.line}
          strokeWidth={12}
          strokeDasharray="36,28"
          fill="none"
          opacity={0.85}
        >
          <Line x1={512} y1={-40} x2={512} y2={1064} />
          <Line x1={-40} y1={512} x2={1064} y2={512} />
          <Line x1={-40} y1={-40} x2={1064} y2={1064} opacity={0.45} />
          <Line x1={1064} y1={-40} x2={-40} y2={1064} opacity={0.45} />
        </G>

        <G transform="translate(0, 900) scale(1, -1)">
          {data.strokes.map((d, idx) => (
            <Path key={`bg-${idx}`} d={d} fill={p.line} opacity={0.62} />
          ))}

          {data.strokes.slice(0, sIdx).map((d, idx) => (
            <Path key={`done-${idx}`} d={d} fill={p.ink} />
          ))}
        </G>

        {sIdx < data.strokes.length && activeMedian ? (
          <G clipPath={`url(#${clipId})`}>
            <G transform="translate(0, 900) scale(1, -1)">
              <AnimatedPath
                d={activeMedian.d}
                fill="none"
                stroke={p.accent}
                strokeOpacity={strokeOpacity}
                strokeWidth={230}
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeDasharray={`${dashTotal},${dashTotal}`}
                strokeDashoffset={dashOffset}
              />
            </G>
          </G>
        ) : null}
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
