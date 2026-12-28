"use client";
import { useEffect, useId, useMemo, useRef, useState } from "react";
import {
  extractHanzi,
  medianPath,
  medianWaypoints,
  sampleMedian,
  strokeDurationMs,
  type MedianWaypoints,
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

type Stage = {
  charIndex: number;
  strokeIndex: number;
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
  const [stage, setStage] = useState<Stage>({
    charIndex: 0,
    strokeIndex: 0,
    data: null,
  });
  const activePathRef = useRef<SVGPathElement | null>(null);
  const tipRef = useRef<SVGCircleElement | null>(null);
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
        setStage({
          charIndex: firstIdx,
          strokeIndex: firstData.strokes.length,
          data: firstData,
        });
        return;
      }

      const wait = (ms: number) =>
        new Promise<void>((resolve) => {
          timer = window.setTimeout(resolve, ms);
        });

      const nextFrame = () =>
        new Promise<void>((resolve) => {
          raf = window.requestAnimationFrame(() => resolve());
        });

      // Mutate SVG strokeDashoffset + brush-tip circle directly in rAF -> 0 React re-renders per frame (60-120fps).
      const glideStroke = (
        totalLength: number,
        waypoints: MedianWaypoints,
        duration: number,
      ) =>
        new Promise<void>((resolve) => {
          const startedAt = performance.now();
          const tick = (now: number) => {
            if (!alive) return;
            const raw = Math.min(1, (now - startedAt) / duration);
            // Silky sine ease-in-out mimicking natural brush acceleration & deceleration.
            const eased = 0.5 - 0.5 * Math.cos(Math.PI * raw);
            const el = activePathRef.current;
            if (el) {
              el.style.strokeDashoffset = String(totalLength * (1 - eased));
              el.style.opacity = raw < 0.008 ? "0" : "1";
            }
            const tip = tipRef.current;
            if (tip) {
              const [tx, ty] = sampleMedian(waypoints, eased);
              tip.setAttribute("cx", String(tx));
              tip.setAttribute("cy", String(ty));
              const tipAlpha =
                raw < 0.06
                  ? raw / 0.06
                  : raw > 0.9
                    ? Math.max(0, (1 - raw) / 0.1)
                    : 1;
              tip.style.opacity = String(tipAlpha);
            }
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
          const waypoints = data.medians.map((pts) => medianWaypoints(pts));

          // Clean ghost preview before stroke 1 begins.
          setStage({ charIndex: cIdx, strokeIndex: -1, data });
          await wait(260);
          if (!alive) return;

          for (let s = 0; s < data.strokes.length; s++) {
            if (!alive) return;
            const totalLen = medians[s]?.length ?? 360;
            const wp = waypoints[s] ?? medianWaypoints([]);
            const dur = strokeDurationMs(totalLen);
            setStage({ charIndex: cIdx, strokeIndex: s, data });
            // Wait 1 paint frame so activePathRef mounts at full offset before gliding.
            await nextFrame();
            if (!alive) return;
            await glideStroke(totalLen, wp, dur);
            if (!alive) return;
            // Solidify stroke seamlessly before lifting brush for the next stroke.
            setStage({ charIndex: cIdx, strokeIndex: s + 1, data });
            await wait(160);
          }

          setStage({
            charIndex: cIdx,
            strokeIndex: data.strokes.length,
            data,
          });
          await wait(validIndices.length > 1 ? 780 : 1080);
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

  const data = stage.data;
  const activeMedians = useMemo(
    () => (data ? data.medians.map((pts) => medianPath(pts)) : []),
    [data],
  );
  const activeWaypointsList = useMemo(
    () => (data ? data.medians.map((pts) => medianWaypoints(pts)) : []),
    [data],
  );

  if (!chars.length) return null;

  const activeChar = chars[stage.charIndex] ?? chars[0];
  const charCode = activeChar.codePointAt(0) ?? 0;
  const sIdx = stage.strokeIndex;
  const isDrawing = data !== null && sIdx >= 0 && sIdx < data.strokes.length;
  const activeMedian = isDrawing ? activeMedians[sIdx] : undefined;
  const activeWaypoints = isDrawing ? activeWaypointsList[sIdx] : undefined;
  const dashTotal = activeMedian ? activeMedian.length : 0;
  const clipId = `as-${uid}-${charCode}-${sIdx}`;
  const doneCount = sIdx < 0 ? 0 : sIdx;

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
        {/* SVG spec requires direct geometry (<path>) inside <clipPath> (no <g> wrapper).
            Because clipPath is applied on the <path> inside the transformed <g>, both share raw glyph coords. */}
        {data && (
          <defs>
            {data.strokes.map((d, idx) => (
              <clipPath
                key={`cp-${charCode}-${idx}`}
                id={`as-${uid}-${charCode}-${idx}`}
              >
                <path d={d} />
              </clipPath>
            ))}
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
          <g transform="translate(0, 900) scale(1, -1)">
            {data.strokes.map((d, idx) => (
              <path
                key={"bg-" + idx}
                d={d}
                fill="var(--border)"
                opacity="0.55"
              />
            ))}
            {data.strokes.slice(0, doneCount).map((d, idx) => (
              <path key={"done-" + idx} d={d} fill="var(--foreground)" />
            ))}
            {isDrawing && activeMedian && (
              <path
                key={`draw-${charCode}-${sIdx}`}
                ref={activePathRef}
                d={activeMedian.d}
                clipPath={`url(#${clipId})`}
                fill="none"
                stroke="var(--foreground)"
                strokeWidth="200"
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeDasharray={`${dashTotal} ${dashTotal}`}
                style={{
                  strokeDashoffset: dashTotal,
                  opacity: 0,
                }}
              />
            )}
            {isDrawing && activeWaypoints && (
              <circle
                key={`tip-${charCode}-${sIdx}`}
                ref={tipRef}
                cx={activeWaypoints.xs[0]}
                cy={activeWaypoints.ys[0]}
                r="34"
                fill="var(--primary)"
                stroke="var(--card)"
                strokeWidth="14"
                style={{ opacity: 0 }}
              />
            )}
          </g>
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
          {stage.charIndex + 1}/{chars.length}
        </span>
      )}
    </span>
  );
}
