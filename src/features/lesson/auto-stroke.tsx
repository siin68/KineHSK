"use client";
import { useEffect, useId, useMemo, useRef, useState } from "react";
import {
  extractHanzi,
  medianPath,
  strokeDurationMs,
  type StrokeData,
} from "@/lib/stroke-order";

const cache = new Map<string, StrokeData>();

async function loadStroke(
  char: string,
  signal: AbortSignal,
): Promise<StrokeData | null> {
  const hit = cache.get(char);
  if (hit) return hit;
  try {
    const res = await fetch(
      "/strokes/2.0.1/" + encodeURIComponent(char) + ".json",
      { signal },
    );
    if (!res.ok) return null;
    const data = (await res.json()) as StrokeData;
    if (!Array.isArray(data?.strokes) || !Array.isArray(data?.medians)) {
      return null;
    }
    cache.set(char, data);
    return data;
  } catch {
    return null;
  }
}

type Frame = {
  charIndex: number;
  strokeIndex: number;
  progress: number;
  data: StrokeData | null;
};

export function AutoStroke({
  word,
  size = 228,
  className,
  onCharChange,
}: {
  word: string;
  size?: number;
  className?: string;
  onCharChange?: (charIndex: number) => void;
}) {
  const uid = useId().replace(/:/g, "");
  const chars = useMemo(() => extractHanzi(word), [word]);
  const [frame, setFrame] = useState<Frame>({
    charIndex: 0,
    strokeIndex: 0,
    progress: 0,
    data: null,
  });
  const onCharRef = useRef(onCharChange);

  useEffect(() => {
    onCharRef.current = onCharChange;
  }, [onCharChange]);

  useEffect(() => {
    if (!chars.length) return;
    const controller = new AbortController();
    let raf = 0;
    let timer = 0;
    let alive = true;

    const reduced =
      typeof window !== "undefined" &&
      typeof window.matchMedia === "function" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    async function runLoop() {
      const loaded = await Promise.all(
        chars.map((c) => loadStroke(c, controller.signal)),
      );
      if (!alive) return;

      const validIndices = loaded
        .map((d, idx) => (d ? idx : -1))
        .filter((idx) => idx >= 0);
      if (!validIndices.length) return;

      if (reduced) {
        const firstIdx = validIndices[0];
        const firstData = loaded[firstIdx]!;
        onCharRef.current?.(firstIdx);
        setFrame({
          charIndex: firstIdx,
          strokeIndex: firstData.strokes.length,
          progress: 1,
          data: firstData,
        });
        return;
      }

      const wait = (ms: number) =>
        new Promise<void>((resolve) => {
          timer = window.setTimeout(resolve, ms);
        });

      const animateStroke = (
        charIdx: number,
        strokeIdx: number,
        duration: number,
        data: StrokeData,
      ) =>
        new Promise<void>((resolve) => {
          const startedAt = performance.now();
          const tick = (now: number) => {
            if (!alive) return;
            const raw = Math.min(1, (now - startedAt) / duration);
            const eased = 1 - (1 - raw) * (1 - raw);
            setFrame({
              charIndex: charIdx,
              strokeIndex: strokeIdx,
              progress: eased,
              data,
            });
            if (raw < 1) {
              raf = window.requestAnimationFrame(tick);
            } else {
              resolve();
            }
          };
          raf = window.requestAnimationFrame(tick);
        });

      while (alive) {
        for (const cIdx of validIndices) {
          if (!alive) return;
          const data = loaded[cIdx]!;
          onCharRef.current?.(cIdx);
          const medians = data.medians.map((pts) => medianPath(pts));

          setFrame({ charIndex: cIdx, strokeIndex: 0, progress: 0, data });
          await wait(200);
          if (!alive) return;

          for (let s = 0; s < data.strokes.length; s++) {
            if (!alive) return;
            const dur = strokeDurationMs(medians[s]?.length ?? 300);
            await animateStroke(cIdx, s, dur, data);
            if (!alive) return;
            await wait(110);
          }

          setFrame({
            charIndex: cIdx,
            strokeIndex: data.strokes.length,
            progress: 1,
            data,
          });
          await wait(validIndices.length > 1 ? 650 : 950);
        }
      }
    }

    void runLoop();
    return () => {
      alive = false;
      controller.abort();
      if (raf) window.cancelAnimationFrame(raf);
      if (timer) window.clearTimeout(timer);
    };
  }, [chars]);

  const data = frame.data;
  const activeMedians = useMemo(
    () => (data ? data.medians.map((pts) => medianPath(pts)) : []),
    [data],
  );

  if (!chars.length) return null;

  const activeStrokeIdx = frame.strokeIndex;
  const activeMedian = activeMedians[activeStrokeIdx];
  const dashTotal = activeMedian ? activeMedian.length + 260 : 0;
  const dashOffset = dashTotal * (1 - frame.progress);
  const clipId = `as-${uid}-${frame.charIndex}-${activeStrokeIdx}`;

  return (
    <span
      aria-hidden="true"
      className={className}
      style={{
        display: "inline-grid",
        placeItems: "center",
        width: className ? undefined : size,
        height: className ? undefined : size,
        borderRadius: 18,
        border: "1px solid var(--border)",
        background: "var(--card)",
        position: "relative",
        pointerEvents: "none",
        flexShrink: 0,
      }}
    >
      <svg
        width={size}
        height={size}
        viewBox="-16 -16 1056 1056"
        style={{
          display: "block",
          width: "100%",
          height: "100%",
          flexShrink: 0,
        }}
      >
        {data &&
          activeStrokeIdx < data.strokes.length &&
          activeMedian &&
          frame.progress > 0.01 && (
            <defs>
              <clipPath id={clipId}>
                <g transform="translate(0, 900) scale(1, -1)">
                  <path d={data.strokes[activeStrokeIdx]} />
                </g>
              </clipPath>
            </defs>
          )}

        {/* Tianzige (田字格) writing guide grid */}
        <g
          stroke="var(--border)"
          strokeWidth="10"
          strokeDasharray="34 26"
          fill="none"
          opacity="0.82"
        >
          <line x1="512" y1="-16" x2="512" y2="1040" />
          <line x1="-16" y1="512" x2="1040" y2="512" />
          <line x1="-16" y1="-16" x2="1040" y2="1040" opacity="0.42" />
          <line x1="1040" y1="-16" x2="-16" y2="1040" opacity="0.42" />
        </g>

        {data ? (
          <>
            <g transform="translate(0, 900) scale(1, -1)">
              {data.strokes.map((d, idx) => (
                <path
                  key={"bg-" + idx}
                  d={d}
                  fill="var(--border)"
                  opacity="0.58"
                />
              ))}
              {data.strokes.slice(0, activeStrokeIdx).map((d, idx) => (
                <path key={"done-" + idx} d={d} fill="var(--foreground)" />
              ))}
            </g>
            {activeStrokeIdx < data.strokes.length &&
              activeMedian &&
              frame.progress > 0.01 && (
                <g clipPath={`url(#${clipId})`}>
                  <g transform="translate(0, 900) scale(1, -1)">
                    <path
                      d={activeMedian.d}
                      fill="none"
                      stroke="var(--primary)"
                      strokeWidth="230"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeDasharray={dashTotal}
                      strokeDashoffset={dashOffset}
                    />
                  </g>
                </g>
              )}
          </>
        ) : (
          <text
            x="512"
            y="690"
            textAnchor="middle"
            fontSize="680"
            fill="var(--border)"
          >
            {chars[0]}
          </text>
        )}
      </svg>
      {chars.length > 1 && (
        <span
          style={{
            position: "absolute",
            right: 7,
            bottom: 4,
            fontSize: 11,
            fontWeight: 700,
            color: "var(--muted-foreground)",
            fontVariantNumeric: "tabular-nums",
          }}
        >
          {frame.charIndex + 1}/{chars.length}
        </span>
      )}
    </span>
  );
}
