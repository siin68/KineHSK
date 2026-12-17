export type Point = [number, number];
export type Stroke = Point[];

// Resample by distance, not event rate. Each point fits in one byte on a 16×16 grid.
const steps = 8;
export function encodeStrokes(strokes: Stroke[]) {
  let left = Infinity,
    top = Infinity,
    right = -Infinity,
    bottom = -Infinity;
  for (const stroke of strokes)
    for (const [x, y] of stroke) {
      left = Math.min(left, x);
      top = Math.min(top, y);
      right = Math.max(right, x);
      bottom = Math.max(bottom, y);
    }
  const width = right - left,
    height = bottom - top,
    span = Math.max(width, height, 1);
  const sx = 15 / (span * 0.45 + width * 0.55),
    sy = 15 / (span * 0.45 + height * 0.55);
  const encoded = new Uint8Array(steps * strokes.length);
  strokes.forEach((stroke, i) => {
    const length = [0];
    for (let j = 1; j < stroke.length; j++)
      length.push(
        length[j - 1] +
          Math.hypot(
            stroke[j][0] - stroke[j - 1][0],
            stroke[j][1] - stroke[j - 1][1],
          ),
      );
    let end = 1;
    for (let k = 0; k < steps; k++) {
      const at = (length[length.length - 1] * k) / (steps - 1);
      while (end < stroke.length - 1 && length[end] < at) end++;
      const a = stroke[end - 1],
        b = stroke[end] ?? a;
      const portion =
        (at - length[end - 1]) / ((length[end] ?? 0) - length[end - 1] || 1);
      const x = Math.round(
        (a[0] + (b[0] - a[0]) * portion - left - width / 2) * sx + 7.5,
      );
      const y = Math.round(
        (a[1] + (b[1] - a[1]) * portion - top - height / 2) * sy + 7.5,
      );
      encoded[i * steps + k] = (y << 4) | x;
    }
  });
  return encoded;
}

type Glyph = { char: string; points: Uint8Array };

// Additional block-letter outlines. Mouse users often draw the enclosure in
// one drag, or lift the pointer at each corner instead of using a turning stroke.
function blockForms(): Glyph[] {
  const forms: Glyph[] = [];
  function add(char: string, strokes: Stroke[]) {
    forms.push({ char, points: encodeStrokes(strokes) });
  }
  for (const [char, inside] of [
    ["口", []],
    ["日", [5]],
    ["目", [3.5, 6.5]],
    ["田", [5]],
    ["中", []],
  ] as const) {
    const top = char === "中" ? 3 : 1,
      bottom = 10 - top;
    const a: Point = [1, top],
      b: Point = [9, top],
      c: Point = [9, bottom],
      d: Point = [1, bottom];
    const bars: Stroke[] = inside.map((y) => [
      [1, y],
      [9, y],
    ]);
    if (char === "田")
      bars.unshift([
        [5, 1],
        [5, 9],
      ]);
    if (char === "中")
      bars.push([
        [5, 0],
        [5, 10],
      ]);
    for (const box of [
      [[a, b, c, d, a]],
      [[a, d, c, b, a]],
      [
        [a, d],
        [a, b, c],
        [d, c],
      ],
      [
        [a, d],
        [a, b],
        [b, c],
        [d, c],
      ],
    ])
      add(char, [...box, ...bars]);
  }
  add("山", [
    [
      [5, 1],
      [5, 8],
    ],
    [
      [2, 4],
      [2, 8],
    ],
    [
      [8, 4],
      [8, 8],
    ],
    [
      [2, 8],
      [8, 8],
    ],
  ]);
  return forms;
}

export function readTemplates(bytes: Uint8Array) {
  const start = bytes.indexOf(10) + 1;
  const header = new TextDecoder().decode(bytes.subarray(0, start));
  if (!header.startsWith("KineHSK ink v1 ")) throw Error("Sai dữ liệu nét");
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const glyphs: Glyph[] = [];
  for (let i = start; i < bytes.length;) {
    const char = String.fromCodePoint(view.getUint32(i));
    const count = bytes[i + 4];
    i += 5;
    if (!count || i + count * steps > bytes.length)
      throw Error("Thiếu dữ liệu nét");
    glyphs.push({ char, points: bytes.subarray(i, i + count * steps) });
    i += count * steps;
  }
  if (glyphs.length !== Number(header.split(" ")[3]))
    throw Error("Thiếu mẫu chữ");
  return glyphs.concat(blockForms());
}

const distances = new Float32Array(256 * 256);
for (let i = 0; i < distances.length; i++)
  distances[i] = Math.hypot(
    ((i >> 8) & 15) - (i & 15),
    (i >> 12) - ((i >> 4) & 15),
  );

function distanceMap(points: Uint8Array) {
  const map = new Float32Array(256).fill(Infinity);
  for (const p of points)
    for (let i = 0; i < 256; i++)
      map[i] = Math.min(map[i], distances[p * 256 + i]);
  return map;
}

// Compare individual strokes in either direction. Penalize changes of order gently.
function strokeDistance(a: Uint8Array, i: number, b: Uint8Array, j: number) {
  let direct = 0,
    reversed = 0;
  for (let k = 0; k < steps; k++) {
    const base = a[i + k] * 256;
    direct += distances[base + b[j + k]];
    reversed += distances[base + b[j + steps - 1 - k]];
  }
  return Math.min(direct, reversed + steps * 0.6) / steps;
}

function detail(input: Uint8Array, template: Uint8Array) {
  let proximity = 0,
    strokes = 0;
  for (let i = 0; i < input.length; i += steps) {
    let best = Infinity;
    for (let j = 0; j < template.length; j += steps) {
      best = Math.min(
        best,
        strokeDistance(input, i, template, j) + (i === j ? 0 : 0.55),
      );
    }
    strokes += best;
    for (let k = i; k < i + steps; k++) {
      let d = Infinity;
      for (let j = 0; j < template.length; j++)
        d = Math.min(d, distances[input[k] * 256 + template[j]]);
      proximity += d;
    }
  }
  return (proximity + 0.52 * steps * strokes) / input.length;
}

// The first strokes can occupy just one side of a completed glyph. Compare
// their relative geometry before the remaining strokes have been written.
function prefixDistance(input: Uint8Array, template: Uint8Array) {
  let x = 0,
    y = 0;
  for (let i = 0; i < input.length; i++) {
    x += (input[i] & 15) - (template[i] & 15);
    y += (input[i] >> 4) - (template[i] >> 4);
  }
  x /= input.length;
  y /= input.length;
  let error = 0;
  for (let i = 0; i < input.length; i++) {
    const dx = (input[i] & 15) - (template[i] & 15) - x;
    const dy = (input[i] >> 4) - (template[i] >> 4) - y;
    error += dx * dx + dy * dy;
  }
  return Math.sqrt(error / input.length);
}

export function recognize(glyphs: Glyph[], strokes: Stroke[]) {
  if (!strokes.length) return [];
  const input = encodeStrokes(strokes),
    map = distanceMap(input);
  const shapes: { glyph: Glyph; score: number }[] = [];
  const partial: { glyph: Glyph; score: number }[] = [];
  const margin = Math.max(3, Math.ceil(strokes.length * 0.35));
  for (const glyph of glyphs) {
    const pts = glyph.points,
      delta = (pts.length - input.length) / steps;
    if (Math.abs(delta) > margin) continue;
    let sum = 0;
    for (let i = 0; i < pts.length; i++) sum += map[pts[i]];
    shapes.push({ glyph, score: sum / pts.length + 1.32 * Math.abs(delta) });
    if (delta > 0)
      partial.push({ glyph, score: prefixDistance(input, pts) + 0.25 * delta });
  }
  // Shortlist by outline, then compare coverage in both directions.
  const top = shapes.sort((a, b) => a.score - b.score).slice(0, 120);
  for (const hit of top)
    hit.score +=
      detail(input, hit.glyph.points) + 0.45 * detail(hit.glyph.points, input);
  top.sort((a, b) => a.score - b.score);
  partial.sort((a, b) => a.score - b.score);
  const result = new Set<string>();
  // Keep both completed and partial matches visible without duplicating forms.
  for (const hit of top) {
    result.add(hit.glyph.char);
    if (result.size === 8) break;
  }
  for (const { glyph } of [...partial.slice(0, 20), ...top.slice(8, 36)]) {
    if (result.size >= 12) break;
    result.add(glyph.char);
  }
  return [...result];
}
