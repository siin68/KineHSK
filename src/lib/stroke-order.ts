export type StrokeData = {
  strokes: string[];
  medians: number[][][];
};

export type MedianWaypoints = {
  inputRange: number[];
  xs: number[];
  ys: number[];
  length: number;
};

const HANZI_RE = /[\u4e00-\u9fff]/;

/** Extract ordered CJK ideographs from a Chinese word or phrase. */
export function extractHanzi(text: string): string[] {
  return [...text].filter((c) => HANZI_RE.test(c));
}

function dedupePoints(
  points: readonly (readonly number[])[],
): [number, number][] {
  const out: [number, number][] = [];
  for (const pt of points) {
    const x = pt[0];
    const y = pt[1];
    const prev = out[out.length - 1];
    if (!prev || Math.hypot(x - prev[0], y - prev[1]) >= 0.5) {
      out.push([x, y]);
    }
  }
  return out;
}

/**
 * Build an SVG polyline path and geometric length from a stroke median.
 * Extending the start backward by `padStart` (slightly above half the 200-wide
 * round brush cap) keeps the cap cleanly outside the clipped glyph at t=0,
 * while a small `padEnd` ensures thick calligraphy endings fill to 100%.
 */
export function medianPath(
  points: readonly (readonly number[])[],
  padStart = 108,
  padEnd = padStart > 0 ? 24 : 0,
): {
  d: string;
  length: number;
} {
  const pts = dedupePoints(points);
  if (!pts.length) return { d: "", length: 0 };

  if (padStart > 0 || padEnd > 0) {
    if (pts.length === 1) {
      const [x, y] = pts[0];
      if (padStart > 0) pts.unshift([x - padStart, y - padStart]);
      if (padEnd > 0) pts.push([x + padEnd, y + padEnd]);
    } else {
      if (padStart > 0) {
        const [x0, y0] = pts[0];
        const [x1, y1] = pts[1];
        const d0 = Math.hypot(x1 - x0, y1 - y0) || 1;
        pts.unshift([
          Math.round((x0 - ((x1 - x0) / d0) * padStart) * 10) / 10,
          Math.round((y0 - ((y1 - y0) / d0) * padStart) * 10) / 10,
        ]);
      }
      if (padEnd > 0) {
        const [xa, ya] = pts[pts.length - 2];
        const [xb, yb] = pts[pts.length - 1];
        const dn = Math.hypot(xb - xa, yb - ya) || 1;
        pts.push([
          Math.round((xb + ((xb - xa) / dn) * padEnd) * 10) / 10,
          Math.round((yb + ((yb - ya) / dn) * padEnd) * 10) / 10,
        ]);
      }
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

/**
 * Compute strictly-increasing normalized waypoints along the un-extended median
 * so a brush-tip guide dot can smoothly follow the exact stroke direction.
 */
export function medianWaypoints(
  points: readonly (readonly number[])[],
): MedianWaypoints {
  const pts = dedupePoints(points);
  if (!pts.length) {
    return { inputRange: [0, 1], xs: [512, 512], ys: [450, 450], length: 0 };
  }
  if (pts.length === 1) {
    const [x, y] = pts[0];
    return { inputRange: [0, 1], xs: [x, x], ys: [y, y], length: 0 };
  }

  const cum: number[] = [0];
  let total = 0;
  for (let i = 1; i < pts.length; i++) {
    total += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
    cum.push(total);
  }
  if (total <= 0) {
    const [x, y] = pts[0];
    return { inputRange: [0, 1], xs: [x, x], ys: [y, y], length: 0 };
  }

  const inputRange: number[] = [];
  const xs: number[] = [];
  const ys: number[] = [];
  for (let i = 0; i < pts.length; i++) {
    const t = i === pts.length - 1 ? 1 : cum[i] / total;
    if (inputRange.length && t <= inputRange[inputRange.length - 1]) {
      continue;
    }
    inputRange.push(t);
    xs.push(pts[i][0]);
    ys.push(pts[i][1]);
  }
  if (inputRange.length < 2) {
    const [x0, y0] = pts[0];
    const [x1, y1] = pts[pts.length - 1];
    return { inputRange: [0, 1], xs: [x0, x1], ys: [y0, y1], length: total };
  }
  return { inputRange, xs, ys, length: total };
}

/** Sample [x, y] along normalized median waypoints at progress in [0, 1]. */
export function sampleMedian(
  wp: MedianWaypoints,
  progress: number,
): [number, number] {
  const t = Math.max(0, Math.min(1, progress));
  const { inputRange, xs, ys } = wp;
  const last = inputRange.length - 1;
  if (t <= 0) return [xs[0], ys[0]];
  if (t >= 1) return [xs[last], ys[last]];
  for (let i = 1; i <= last; i++) {
    if (t <= inputRange[i]) {
      const span = inputRange[i] - inputRange[i - 1] || 1;
      const k = (t - inputRange[i - 1]) / span;
      return [
        xs[i - 1] + (xs[i] - xs[i - 1]) * k,
        ys[i - 1] + (ys[i] - ys[i - 1]) * k,
      ];
    }
  }
  return [xs[last], ys[last]];
}

/** Graceful calligraphy stroke duration in ms proportional to stroke length. */
export function strokeDurationMs(length: number): number {
  return Math.round(Math.min(1150, Math.max(520, length * 0.92)));
}
