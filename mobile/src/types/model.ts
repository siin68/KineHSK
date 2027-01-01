import raw from "../../generated/catalog.json";

export type Phrase = { text: string; pinyin: string; translationVi: string };
export type Sense = {
  id: string;
  word: { simplified: string; traditional?: string };
  meaningVi: string;
  pinyin: string;
  pos?: string;
  level?: string;
  examples: Phrase[];
};
export type Lesson = {
  slug: string;
  lessonId: string;
  title: string;
  body: { grammar: string; examples: Phrase[] };
  senses: Sense[];
};
export type Settings = {
  theme: "system" | "dark" | "light";
  dailyGoalMinutes: number;
  newLimit: number;
  track: string;
  goals: string[];
  audioRate: number;
  showPinyin: boolean;
  onboarding: number;
};
export type User = { id: string; name?: string; email?: string };
export type Stats = {
  streak: number;
  due: number;
  weak?: { speech: number; typing: number };
  done: string[];
  advanced: string[];
  encountered: number;
  mastered: number;
  masteredWords?: string[];
  retention: number | null;
  calendar: { date: string; count: number; seconds: number }[];
  open: {
    id: string;
    cursor?: number;
    lesson: { title: string; lessonId: string };
  } | null;
  history: {
    id: string;
    submittedAt: string;
    score: number | null;
    lesson?: { title: string };
    exam?: { title: string };
  }[];
  skills: Record<string, { total: number; correct: number }>;
};
export type PickWord = { source: "favorite" | "typing" | "speech"; id: string };
export type Personal = {
  settings: Settings;
  role?: string;
  words: { sense: Sense; note: string; tag: string }[];
  pronunciation: {
    id: string;
    hanzi: string;
    pinyin: string;
    misses: number;
    toneMisses: number;
    streak: number;
  }[];
  typingMistakes: {
    cardId: string;
    card?: Sense;
    needsTone: boolean;
    wrong: number;
    skips: number;
    resolvedAt?: string | null;
    word?: { simplified: string };
    pinyin?: string;
  }[];
};

export type TabPage = "home" | "practice" | "search" | "profile";
export type StackPage =
  | "road"
  | "lesson"
  | "quiz"
  | "review"
  | "books"
  | "game"
  | "web"
  | "progress"
  | "goals"
  | "exams"
  | "advance"
  | "contrast"
  | "shadowing"
  | "families"
  | "reader"
  | "reflex"
  | "dialogue";
export type MobileRelease = {
  version: string;
  versionCode: number;
};
export type Route = {
  page: TabPage | StackPage;
  id?: string;
  arg?: string;
};

export const tracks: Record<string, string> = {
  daily: "Đời sống",
  hsk: "HSK",
  office: "Văn phòng",
  factory: "Nhà máy",
  pinyin: "Phát âm",
  hanzi: "Chữ Hán",
};

export const catalog = [...raw].sort(
  (a, b) =>
    Object.keys(tracks).indexOf(a.track) -
      Object.keys(tracks).indexOf(b.track) || a.level.localeCompare(b.level),
);

export function localLesson(slug: string): Lesson {
  const x = raw.find((l) => l.slug === slug);
  if (!x) throw Error("Bài này chưa có trong bộ tải sẵn.");
  return {
    slug,
    lessonId: slug,
    title: x.title,
    body: { grammar: x.grammar, examples: x.examples },
    senses: x.words.map((w) => ({
      id: "",
      word: { simplified: w.simplified },
      meaningVi: w.meaningVi,
      pinyin: w.pinyin,
      examples: x.examples.filter((e) => e.text.includes(w.simplified)),
    })),
  };
}

export function trackLabel(track?: string): string {
  if (!track || track === "all") return "1 lộ trình trọn bộ";
  return tracks[track] || track;
}

export function nextLesson(stats?: Stats, settings?: Settings) {
  const ordered = unifiedStages().flatMap((st) => st.items);
  const pending = ordered.filter(
    (l) => !stats?.done.includes(l.slug) && !stats?.advanced.includes(l.slug),
  );
  if (!settings?.track || settings.track === "all") {
    return pending[0] ?? ordered[0] ?? catalog[0];
  }
  return (
    pending.find((l) => l.track === settings.track) ??
    pending[0] ??
    ordered[0] ??
    catalog[0]
  );
}

export const labels: Record<string, string> = {
  meaning: "Nhận diện",
  pinyin: "Pinyin",
  hanzi: "Chữ Hán",
  typing: "Gõ chữ",
  tone: "Thanh điệu",
  audio: "Nghe hiểu",
  reading: "Đọc hiểu",
  match: "Ghép cặp",
  order: "Xếp câu",
  blank: "Điền từ",
  stroke: "Viết nét",
  speaking: "Luyện nói",
};

export const unifiedOrder = [
  "pinyin",
  "hanzi",
  "hsk",
  "daily",
  "office",
  "factory",
] as const;

export const hskOrder = ["1", "2", "3", "4", "5", "6", "7–9"];

export type RoadmapStage = {
  key: string;
  title: string;
  phase: string;
  track: string;
  items: typeof catalog;
  canAdvance: boolean;
};

export function unifiedStages(): RoadmapStage[] {
  const out: RoadmapStage[] = [];
  for (const track of unifiedOrder) {
    const items = catalog.filter((l) => l.track === track);
    const phase =
      track === "pinyin" || track === "hanzi"
        ? "Nền tảng"
        : track === "hsk"
          ? "Chuẩn HSK"
          : "Giao tiếp & Công việc";
    if (track === "hsk") {
      const levels = hskOrder
        .map((level) => ({
          level,
          lessons: items.filter((l) => l.level === level),
        }))
        .filter((g) => g.lessons.length > 0);
      levels.forEach((g, idx) => {
        out.push({
          key: "hsk-" + g.level,
          title: "HSK " + g.level,
          phase,
          track,
          items: g.lessons,
          canAdvance: idx < levels.length - 1,
        });
      });
    } else {
      const size = track === "factory" ? 2 : 1;
      const chunks: (typeof catalog)[] = [];
      for (let i = 0; i < items.length; i += size) {
        chunks.push(items.slice(i, i + size));
      }
      chunks.forEach((chunk, idx) => {
        const hasNext =
          idx < chunks.length - 1 || track === "pinyin" || track === "hanzi";
        out.push({
          key: track + "-" + (idx + 1),
          title:
            chunks.length === 1
              ? tracks[track]
              : tracks[track] + " · Chặng " + (idx + 1),
          phase,
          track,
          items: chunk,
          canAdvance: hasNext,
        });
      });
    }
  }
  return out;
}

export const unlocked = (s: Stats | undefined, slug: string) =>
  !!(s?.done.includes(slug) || s?.advanced.includes(slug));

export {
  clipId,
  isSameOriginUrl,
  readCode,
  safePath,
  signInURL,
} from "../links";
