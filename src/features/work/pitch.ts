// Estimate the fundamental frequency from the first pronounced peak of
// normalized autocorrelation. Omit unvoiced frames and silence.
export function pitchContour(
  samples: Float32Array,
  rate: number,
  detail = false,
) {
  const step = Math.max(1, Math.floor(rate / 8000)),
    hz = rate / step;
  const length = Math.ceil(hz * 0.045),
    hop = detail
      ? Math.round(hz * 0.01)
      : Math.max(Math.floor(hz * 0.02), Math.ceil(samples.length / step / 450));
  const start = Math.floor(hz / 480),
    end = Math.ceil(hz / 72);
  const frame = new Float32Array(length),
    correlation = new Float32Array(end + 1);
  const result: (number | null)[] = [];
  for (
    let offset = 0;
    offset + step * length <= samples.length;
    offset += step * hop
  ) {
    let mean = 0,
      energy = 0;
    for (let i = 0; i < length; i++) {
      frame[i] = samples[offset + i * step];
      mean += frame[i] / length;
    }
    for (let i = 0; i < length; i++) {
      frame[i] -= mean;
      energy += frame[i] ** 2;
    }
    if (energy / length < 0.00009) {
      result.push(null);
      continue;
    }
    let best = 0;
    for (let lag = start; lag <= end; lag++) {
      let xy = 0,
        x2 = 0,
        y2 = 0;
      for (let i = lag; i < length; i++) {
        const x = frame[i],
          y = frame[i - lag];
        xy += x * y;
        x2 += x * x;
        y2 += y * y;
      }
      correlation[lag] = xy / Math.sqrt(x2 * y2 || 1);
      best = Math.max(best, correlation[lag]);
    }
    let freq: null | number = null;
    for (let lag = start + 1; lag < end; lag++) {
      const v = correlation[lag];
      if (
        v > 0.68 &&
        v >= best * 0.92 &&
        v > correlation[lag - 1] &&
        v >= correlation[lag + 1]
      ) {
        freq = Math.round(hz / lag);
        break;
      }
    }
    result.push(freq);
  }
  return result;
}
