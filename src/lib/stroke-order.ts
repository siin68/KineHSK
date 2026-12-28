export type StrokeData = {
  strokes: string[];
  medians: number[][][];
};

const HANZI_RE = /[\u4e00-\u9fff]/;

/** Extract ordered CJK ideographs from a Chinese word or phrase. */
export function extractHanzi(text: string): string[] {
  return [...text].filter((c) => HANZI_RE.test(c));
}

/**
 * Build an SVG polyline path and geometric length from a stroke median.
 * Extending the start backward and end forward by `pad` (slightly above half the brush
 * strokeWidth) guarantees the round cap begins cleanly outside the clipped glyph at t=0
 * and glides smoothly through 100% of the stroke with zero sudden pop or dead delay.
 */
export function medianPath(
  points: readonly (readonly number[])[],
  pad = 112,
): {
  d: string;
  length: number;
} {
  if (!points.length) return { d: "", length: 0 };
  const pts: [number, number][] = points.map(([x, y]) => [x, y]);

  if (pad > 0) {
    if (pts.length === 1) {
      const [x, y] = pts[0];
      pts.unshift([x - pad, y - pad]);
      pts.push([x + pad, y + pad]);
    } else {
      const [x0, y0] = pts[0];
      const [x1, y1] = pts[1];
      const d0 = Math.hypot(x1 - x0, y1 - y0) || 1;
      pts.unshift([
        Math.round((x0 - ((x1 - x0) / d0) * pad) * 10) / 10,
        Math.round((y0 - ((y1 - y0) / d0) * pad) * 10) / 10,
      ]);

      const [xa, ya] = pts[pts.length - 2];
      const [xb, yb] = pts[pts.length - 1];
      const dn = Math.hypot(xb - xa, yb - ya) || 1;
      pts.push([
        Math.round((xb + ((xb - xa) / dn) * pad) * 10) / 10,
        Math.round((yb + ((yb - ya) / dn) * pad) * 10) / 10,
      ]);
    }
  }

  let length = 0;
  let d = `M ${pts[0][0]} ${pts[0][1]}`;
  for (let i = 1; i < pts.length; i++) {
    const [x0, y0] = pts[i - 1];
    const [x1, y1] = pts[i];
    length += Math.hypot(x1 - x0, y1 - y0);
    d += ` L ${x1} ${y1}`;
  }
  return { d, length: Math.max(length, 100) };
}

/** Graceful calligraphy stroke duration in ms proportional to extended stroke length. */
export function strokeDurationMs(length: number): number {
  return Math.round(Math.min(1050, Math.max(480, length * 0.85)));
}
