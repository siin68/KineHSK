export type ReflexSentence = {
  text: string;
  pinyin: string;
  translationVi: string;
  track: string;
  lessonTitle: string;
};

export type ReflexQuestion = {
  id: string;
  target: ReflexSentence;
  choices: ReflexSentence[];
  retry?: boolean;
};

function shuffleWith<T>(items: T[], rng: () => number): T[] {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

export function buildReflexRound(
  sentences: ReflexSentence[],
  track: string,
  size = 8,
  rng: () => number = Math.random,
): ReflexQuestion[] {
  // Deduplicate by Chinese text and meaning so choices never collide.
  const unique: ReflexSentence[] = [];
  const seenText = new Set<string>();
  const seenVi = new Set<string>();
  for (const s of sentences) {
    const t = s.text.trim();
    const v = s.translationVi.trim();
    if (t.length < 2 || !v || seenText.has(t) || seenVi.has(v)) continue;
    seenText.add(t);
    seenVi.add(v);
    unique.push(s);
  }

  const scoped =
    track === "all" ? unique : unique.filter((s) => s.track === track);
  const pool = scoped.length >= 4 ? scoped : unique;
  if (pool.length < 4) return [];

  const picked = shuffleWith(pool, rng).slice(0, Math.min(size, pool.length));
  return picked.map((target, idx) => {
    const candidates = unique.filter(
      (c) => c.text !== target.text && c.translationVi !== target.translationVi,
    );
    // Prefer distractors in the same domain and similar translation length to prevent guessing.
    const ranked = shuffleWith(candidates, rng).sort((a, b) => {
      const sameA = a.track === target.track ? 20 : 0;
      const sameB = b.track === target.track ? 20 : 0;
      const diffA = Math.abs(
        a.translationVi.length - target.translationVi.length,
      );
      const diffB = Math.abs(
        b.translationVi.length - target.translationVi.length,
      );
      return sameB - diffB - (sameA - diffA);
    });
    const wrong = ranked.slice(0, 3);
    const choices = shuffleWith([target, ...wrong], rng);
    return {
      id: `reflex-${idx}-${target.text.slice(0, 6)}`,
      target,
      choices,
    };
  });
}

// Intra-session Expanding Retrieval (Landauer & Bjork): re-test a missed item 2 questions later
// while the working-memory trace is fading but still recoverable.
export function scheduleSpacedRetry<T extends { id: string; retry?: boolean }>(
  queue: T[],
  currentIndex: number,
  missed: T,
  gap = 2,
): T[] {
  if (missed.retry) return queue;
  const copy = [...queue];
  const insertAt = Math.min(copy.length, currentIndex + gap + 1);
  copy.splice(insertAt, 0, {
    ...missed,
    id: `${missed.id}-spaced-${copy.length}`,
    retry: true,
  });
  return copy;
}

export function reflexGrade(avgMs: number | null): {
  title: string;
  note: string;
} {
  if (avgMs === null) {
    return {
      title: "Chưa có câu trả lời đúng",
      note: "Thử chọn mốc 8 giây và nghe chậm các câu sai trước khi chơi lại.",
    };
  }
  if (avgMs <= 2500) {
    return {
      title: "Phản xạ tự động (Rất nhạy)",
      note: "Não bạn đã hiểu trực tiếp âm thanh mà không cần dịch từng chữ sang tiếng Việt.",
    };
  }
  if (avgMs <= 4500) {
    return {
      title: "Khá nhạy · Đang vào phản xạ",
      note: "Tốc độ ổn định. Luyện thêm ở mốc 5–6 giây để rút phản xạ dưới 2,5 giây.",
    };
  }
  return {
    title: "Còn đang dịch ngầm",
    note: "Bình thường ở giai đoạn đầu — hãy nghe lại câu mẫu trong chế độ Shadowing để tăng tốc độ nhận âm.",
  };
}
