export type StrokeData = {
  strokes: string[];
  medians: number[][][];
};

const HANZI_RE = /[\u4e00-\u9fff]/;

/** Extract ordered CJK ideographs from a Chinese word or phrase. */
export function extractHanzi(text: string): string[] {
  return [...text].filter((c) => HANZI_RE.test(c));
}

/** Build an SVG polyline path and geometric length from a stroke median. */
export function medianPath(points: readonly (readonly number[])[]): {
  d: string;
  length: number;
} {
  if (!points.length) return { d: "", length: 0 };
  let length = 0;
  let d = `M ${points[0][0]} ${points[0][1]}`;
  for (let i = 1; i < points.length; i++) {
    const [x0, y0] = points[i - 1];
    const [x1, y1] = points[i];
    length += Math.hypot(x1 - x0, y1 - y0);
    d += ` L ${x1} ${y1}`;
  }
  return { d, length: Math.max(length, 80) };
}

/** Natural calligraphy stroke duration in ms proportional to stroke length. */
export function strokeDurationMs(length: number): number {
  return Math.round(Math.min(720, Math.max(260, length * 0.62)));
}
