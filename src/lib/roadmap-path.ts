export type RoadmapChapterTone = "crimson" | "jade" | "indigo" | "amber";

export type PreviewWord = {
  hanzi: string;
  pinyin?: string;
  meaningVi?: string;
};

export type RoadmapStageInput = {
  key: string;
  title: string;
  phase: string;
  track: string;
  canAdvance: boolean;
  nextTitle?: string | null;
  items: {
    slug: string;
    title: string;
    objective?: string;
    wordCount: number;
    exerciseCount?: number;
    emblem?: string;
    previewWords?: PreviewWord[];
  }[];
};

export type NodeStatus = "done" | "advanced" | "current" | "upcoming";

export type RoadmapNode = {
  slug: string;
  title: string;
  objective: string;
  wordCount: number;
  exerciseCount?: number;
  emblem: string;
  previewWords: PreviewWord[];
  stepNumber: number;
  indexInChapter: number;
  stageNumber: number;
  stageKey: string;
  stageTitle: string;
  stageShortLabel: string;
  startsStage: boolean;
  endsStage: boolean;
  stageComplete: boolean;
  canAdvanceStage: boolean;
  advanceSlug: string | null;
  nextStageTitle: string | null;
  status: NodeStatus;
  previouslyDone: boolean;
  isCurrent: boolean;
  isOpenAttempt: boolean;
  openAttemptId?: string;
  openCursor?: number;
  offset: number;
  labelSide: "left" | "right";
};

export type RoadmapChapter = {
  id: string;
  number: number;
  phase: string;
  title: string;
  shortTitle: string;
  subtitle: string;
  seal: string;
  tone: RoadmapChapterTone;
  doneCount: number;
  totalCount: number;
  complete: boolean;
  hasCurrent: boolean;
  advanceStage: {
    stageTitle: string;
    slug: string;
    nextTitle: string | null;
  } | null;
  nodes: RoadmapNode[];
};

export type RoadmapModel = {
  chapters: RoadmapChapter[];
  allNodes: RoadmapNode[];
  doneCount: number;
  totalCount: number;
  totalStages: number;
  currentNode: RoadmapNode | null;
};

export type LessonRoadmapLocation = {
  node: RoadmapNode;
  chapter: RoadmapChapter;
  prevNode: RoadmapNode | null;
  nextNode: RoadmapNode | null;
  totalStages: number;
  totalLessons: number;
  doneCount: number;
};

export type OpenAttemptInfo = {
  slug: string;
  id: string;
  cursor?: number;
};

type ChapterMeta = {
  id: string;
  phase: string;
  title: string;
  shortTitle: string;
  subtitle: string;
  seal: string;
  tone: RoadmapChapterTone;
};

const LESSON_EMBLEMS: Record<string, string> = {
  "thanh-dieu": "妈",
  "net-dau": "十",
  "cam-on": "谢",
  "gia-dinh": "家",
  "thoi-gian": "今",
  "an-uong": "吃",
  "mua-sam": "买",
  "hoc-tap": "学",
  "di-lai": "去",
  "chon-noi-o": "城",
  "bao-cao": "调",
  "phan-tich": "数",
  "bien-tap": "译",
  "lap-luan": "辩",
  "chao-hoi": "好",
  "thoi-tiet": "天",
  "hoi-duong": "问",
  "van-phong": "工",
  "cuoc-hop": "会",
  f01: "厂",
  f02: "班",
  f03: "车",
  f04: "量",
  f05: "质",
  f06: "安",
  f07: "库",
  f08: "聘",
};

export function resolveLessonEmblem(
  slug: string,
  explicit?: string,
  previewWords?: PreviewWord[],
): string {
  if (explicit && explicit.trim()) return [...explicit.trim()][0];
  if (LESSON_EMBLEMS[slug]) return LESSON_EMBLEMS[slug];
  const firstWord = previewWords?.[0]?.hanzi;
  if (firstWord) {
    const ch = [...firstWord].find((c) => /[\u4e00-\u9fff]/.test(c));
    if (ch) return ch;
  }
  return "文";
}

function chapterMetaFor(stage: RoadmapStageInput): ChapterMeta {
  if (stage.track === "pinyin" || stage.track === "hanzi") {
    return {
      id: "foundation",
      phase: "Nền tảng",
      title: "Phát âm & Chữ Hán",
      shortTitle: "Nền tảng",
      subtitle: "Nắm chắc thanh điệu và nét cơ bản trước khi vào HSK",
      seal: "音",
      tone: "crimson",
    };
  }
  if (stage.track === "hsk" && stage.key === "hsk-1") {
    return {
      id: "hsk-1",
      phase: "Chuẩn HSK",
      title: "HSK 1 · Cơ bản",
      shortTitle: "HSK 1",
      subtitle: "6 chủ đề cốt lõi cho giao tiếp và thi chuẩn đầu tiên",
      seal: "初",
      tone: "jade",
    };
  }
  if (stage.track === "hsk") {
    return {
      id: "hsk-upper",
      phase: "Chuẩn HSK",
      title: "HSK 2 – 9 · Nâng cấp",
      shortTitle: "HSK 2–9",
      subtitle: "Mở rộng từ trung cấp đến đọc hiểu và học thuật",
      seal: "进",
      tone: "indigo",
    };
  }
  if (stage.track === "daily") {
    return {
      id: "daily",
      phase: "Giao tiếp",
      title: "Tiếng Trung Đời sống",
      shortTitle: "Đời sống",
      subtitle: "Chào hỏi, kế hoạch cuối tuần và hỏi đường hàng ngày",
      seal: "活",
      tone: "amber",
    };
  }
  if (stage.track === "office") {
    return {
      id: "office",
      phase: "Công việc",
      title: "Tiếng Trung Văn phòng",
      shortTitle: "Văn phòng",
      subtitle: "Làm quen công sở và sắp xếp lịch họp hiệu quả",
      seal: "职",
      tone: "indigo",
    };
  }
  if (stage.track === "factory") {
    return {
      id: "factory",
      phase: "Chuyên đề",
      title: "Tiếng Trung Nhà máy",
      shortTitle: "Nhà máy",
      subtitle: "Ca làm, vật liệu, báo lỗi chất lượng và bàn giao ca",
      seal: "厂",
      tone: "jade",
    };
  }
  return {
    id: stage.track,
    phase: stage.phase,
    title: stage.title,
    shortTitle: stage.title,
    subtitle: stage.phase,
    seal: "学",
    tone: "jade",
  };
}

function shortStageLabel(stageTitle: string): string {
  const parts = stageTitle.split(" · ");
  return parts.length > 1 ? parts[parts.length - 1] : stageTitle;
}

// Smooth non-zero S-wave so every node leaves a wide open side berth for its label plaque
// while the cubic Bezier road flows cleanly across the center inflection line.
const S_WAVE = [-0.42, -0.84, -0.42, 0.42, 0.84, 0.42] as const;

export function nodeWaveOffset(
  indexInChapter: number,
  chapterCount: number,
  chapterIndex: number,
): number {
  const dir = chapterIndex % 2 === 0 ? 1 : -1;
  if (chapterCount <= 1) return -0.42 * dir;
  if (chapterCount === 2) return (indexInChapter === 0 ? -0.48 : 0.48) * dir;
  if (chapterCount === 3) {
    return ([-0.46, 0.56, -0.46][indexInChapter] ?? -0.46) * dir;
  }
  return S_WAVE[indexInChapter % S_WAVE.length] * dir;
}

export function connectorCurvePath(
  x1: number,
  y1: number,
  x2: number,
  y2: number,
): string {
  const mid = (y2 - y1) * 0.55;
  return (
    `M ${x1.toFixed(1)} ${y1.toFixed(1)} ` +
    `C ${x1.toFixed(1)} ${(y1 + mid).toFixed(1)}, ` +
    `${x2.toFixed(1)} ${(y2 - mid).toFixed(1)}, ` +
    `${x2.toFixed(1)} ${y2.toFixed(1)}`
  );
}

export function continuousRoadPath(
  points: readonly { x: number; y: number }[],
): string {
  if (points.length < 2) return "";
  let d = `M ${points[0].x.toFixed(1)} ${points[0].y.toFixed(1)}`;
  for (let i = 0; i < points.length - 1; i++) {
    const a = points[i];
    const b = points[i + 1];
    const mid = (b.y - a.y) * 0.55;
    d +=
      ` C ${a.x.toFixed(1)} ${(a.y + mid).toFixed(1)},` +
      ` ${b.x.toFixed(1)} ${(b.y - mid).toFixed(1)},` +
      ` ${b.x.toFixed(1)} ${b.y.toFixed(1)}`;
  }
  return d;
}

export function buildRoadmapModel(
  stages: RoadmapStageInput[],
  progress: {
    doneSlugs: Iterable<string>;
    advancedSlugs: Iterable<string>;
    openAttempt?: OpenAttemptInfo | null;
  },
): RoadmapModel {
  const doneSet = new Set(progress.doneSlugs);
  const advancedSet = new Set(progress.advancedSlugs);
  const passed = (slug: string) => doneSet.has(slug) || advancedSet.has(slug);

  const flatSlugs = stages.flatMap((st) => st.items.map((i) => i.slug));
  const openSlug =
    progress.openAttempt && flatSlugs.includes(progress.openAttempt.slug)
      ? progress.openAttempt.slug
      : null;
  const firstUnfinished = flatSlugs.find((slug) => !passed(slug)) ?? null;
  const currentSlug = openSlug ?? firstUnfinished;

  const grouped: {
    meta: ChapterMeta;
    entries: {
      stage: RoadmapStageInput;
      stageNumber: number;
      stageComplete: boolean;
      advanceSlug: string | null;
      item: RoadmapStageInput["items"][number];
      startsStage: boolean;
      endsStage: boolean;
    }[];
  }[] = [];

  stages.forEach((stage, stageIdx) => {
    if (!stage.items.length) return;
    const meta = chapterMetaFor(stage);
    let bucket = grouped.find((g) => g.meta.id === meta.id);
    if (!bucket) {
      bucket = { meta, entries: [] };
      grouped.push(bucket);
    }
    const stageComplete = stage.items.every((item) => passed(item.slug));
    const firstPendingInStage =
      stage.items.find((item) => !passed(item.slug)) ?? stage.items[0];
    const advanceSlug =
      !stageComplete && stage.canAdvance && firstPendingInStage
        ? firstPendingInStage.slug
        : null;

    stage.items.forEach((item, itemIdx) => {
      bucket.entries.push({
        stage,
        stageNumber: stageIdx + 1,
        stageComplete,
        advanceSlug,
        item,
        startsStage: itemIdx === 0,
        endsStage: itemIdx === stage.items.length - 1,
      });
    });
  });

  let stepNumber = 0;
  let totalDone = 0;
  const allNodes: RoadmapNode[] = [];
  let currentNode: RoadmapNode | null = null;

  const chapters: RoadmapChapter[] = grouped.map((group, chapterIdx) => {
    const count = group.entries.length;
    let chapterDone = 0;
    let advanceStage: RoadmapChapter["advanceStage"] = null;

    const nodes: RoadmapNode[] = group.entries.map((entry, idxInChapter) => {
      stepNumber += 1;
      const slug = entry.item.slug;
      const isPassed = passed(slug);
      if (isPassed) {
        chapterDone += 1;
        totalDone += 1;
      }
      const isOpen = openSlug === slug;
      const isCurrent = currentSlug === slug;
      const status: NodeStatus = isCurrent
        ? "current"
        : doneSet.has(slug)
          ? "done"
          : advancedSet.has(slug)
            ? "advanced"
            : "upcoming";

      if (!advanceStage && entry.advanceSlug) {
        advanceStage = {
          stageTitle: entry.stage.title,
          slug: entry.advanceSlug,
          nextTitle: entry.stage.nextTitle ?? null,
        };
      }

      const offset = nodeWaveOffset(idxInChapter, count, chapterIdx);
      const previewWords = (entry.item.previewWords ?? []).slice(0, 4);

      const node: RoadmapNode = {
        slug,
        title: entry.item.title,
        objective: entry.item.objective ?? "",
        wordCount: entry.item.wordCount,
        exerciseCount: entry.item.exerciseCount,
        emblem: resolveLessonEmblem(slug, entry.item.emblem, previewWords),
        previewWords,
        stepNumber,
        indexInChapter: idxInChapter,
        stageNumber: entry.stageNumber,
        stageKey: entry.stage.key,
        stageTitle: entry.stage.title,
        stageShortLabel: shortStageLabel(entry.stage.title),
        startsStage: entry.startsStage,
        endsStage: entry.endsStage,
        stageComplete: entry.stageComplete,
        canAdvanceStage: entry.stage.canAdvance && !entry.stageComplete,
        advanceSlug: entry.advanceSlug,
        nextStageTitle: entry.stage.nextTitle ?? null,
        status,
        previouslyDone: isPassed,
        isCurrent,
        isOpenAttempt: isOpen,
        openAttemptId: isOpen ? progress.openAttempt?.id : undefined,
        openCursor: isOpen ? progress.openAttempt?.cursor : undefined,
        offset,
        labelSide: offset <= 0 ? "right" : "left",
      };

      if (isCurrent) currentNode = node;
      allNodes.push(node);
      return node;
    });

    return {
      id: group.meta.id,
      number: chapterIdx + 1,
      phase: group.meta.phase,
      title: group.meta.title,
      shortTitle: group.meta.shortTitle,
      subtitle: group.meta.subtitle,
      seal: group.meta.seal,
      tone: group.meta.tone,
      doneCount: chapterDone,
      totalCount: count,
      complete: count > 0 && chapterDone === count,
      hasCurrent: nodes.some((n) => n.isCurrent),
      advanceStage,
      nodes,
    };
  });

  const totalStages = stages.filter((s) => s.items.length > 0).length;

  return {
    chapters,
    allNodes,
    doneCount: totalDone,
    totalCount: allNodes.length,
    totalStages,
    currentNode,
  };
}

export function locateLessonInRoadmap(
  model: RoadmapModel,
  slug: string,
): LessonRoadmapLocation | null {
  const idx = model.allNodes.findIndex((n) => n.slug === slug);
  if (idx < 0) return null;
  const node = model.allNodes[idx];
  const chapter =
    model.chapters.find((ch) => ch.nodes.some((n) => n.slug === slug)) ??
    model.chapters[0];
  if (!chapter) return null;
  return {
    node,
    chapter,
    prevNode: idx > 0 ? model.allNodes[idx - 1] : null,
    nextNode: idx < model.allNodes.length - 1 ? model.allNodes[idx + 1] : null,
    totalStages: model.totalStages,
    totalLessons: model.totalCount,
    doneCount: model.doneCount,
  };
}

export function nodeActionCopy(node: RoadmapNode): {
  badge: string;
  primaryLabel: string;
  floatingTag: string | null;
} {
  if (node.isOpenAttempt) {
    const stepText =
      typeof node.openCursor === "number" ? `Câu ${node.openCursor + 1}` : null;
    return {
      badge: stepText ? `Đang học · ${stepText}` : "Đang học dở",
      primaryLabel: stepText
        ? `Tiếp tục ${stepText.toLowerCase()}`
        : "Tiếp tục học",
      floatingTag: "ĐANG HỌC",
    };
  }
  if (node.status === "current") {
    return {
      badge: `Chặng ${node.stageNumber} · Đang học`,
      primaryLabel: "Bắt đầu học",
      floatingTag: "ĐANG HỌC",
    };
  }
  if (node.status === "done") {
    return {
      badge: "Đã hoàn thành",
      primaryLabel: "Học lại bài này",
      floatingTag: null,
    };
  }
  if (node.status === "advanced") {
    return {
      badge: "Đã học vượt",
      primaryLabel: "Ôn lại bài này",
      floatingTag: null,
    };
  }
  return {
    badge: "Mở học bất cứ lúc nào",
    primaryLabel: "Học ngay bài này",
    floatingTag: null,
  };
}
