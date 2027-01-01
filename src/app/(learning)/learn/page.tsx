import mapping from "../../../../content/manifests/legacy.json";
import rawLessons from "../../../../content/lessons.json";
import { Enroll } from "@/features/lesson/actions";
import { WordLine } from "@/features/dictionary/words";
import Link from "next/link";
import {
  Check,
  ChevronDown,
  ChevronsUp,
  ArrowRight,
  Factory,
  School,
  MessagesSquare,
  Building2,
  AudioLines,
  Languages,
  Route,
} from "lucide-react";
import { learner } from "@/server/auth";
import { catalog } from "@/server/services/catalog";
import { db } from "@/server/repositories/db";
import { tracks } from "@/lib/validation";
import { stagesFor, stepFor, hskLevels, unifiedRoadmap } from "@/lib/stages";
import styles from "./stages.module.css";
import { StageLink, StagePicker } from "./stage-picker";
import { Heading, Empty } from "@/components/common";
import { StudyTabs } from "@/components/section-tabs";
import { Progress } from "@/components/ui/progress";
import { RoadmapMap } from "@/features/lesson/roadmap-map";
const symbols = {
  pinyin: AudioLines,
  hsk: School,
  daily: MessagesSquare,
  office: Building2,
  factory: Factory,
  hanzi: Languages,
};
async function Legacy({
  userId,
  level,
  show,
}: {
  userId: string;
  level: string;
  show: boolean;
}) {
  const words = Object.entries(mapping.verifiedHeadwords)
    .filter(([, l]) => l === level)
    .map(([w]) => w);
  const senses = await db.wordSense.findMany({
    where: { reviewStatus: "PUBLISHED", word: { simplified: { in: words } } },
    include: {
      word: true,
      examples: true,
      saved: { where: { userId }, select: { userId: true } },
    },
    orderBy: { normalizedPinyin: "asc" },
  });
  if (!senses.length)
    return (
      <Empty
        text="Chưa có nhóm từ ở cấp này."
        href="/learn?track=hsk&standard=legacy"
        action="Xem cấp 1"
      />
    );
  return (
    <section className="panel stack">
      <h2>
        HSK 2.0 · Cấp {level} · {senses.length} nghĩa từ
      </h2>
      <Enroll ids={senses.map((s) => s.id)} />
      <div>
        {senses.map((s) => (
          <WordLine
            key={s.id}
            sense={{ ...s, level: null }}
            saved={!!s.saved.length}
            show={show}
          />
        ))}
      </div>
    </section>
  );
}
export default async function Learn({
  searchParams,
}: {
  searchParams: Promise<{
    track?: string;
    level?: string;
    standard?: string;
    focus?: string;
    view?: string;
  }>;
}) {
  const u = await learner("/learn"),
    q = await searchParams;
  const [all, progress] = await Promise.all([
    catalog(),
    db.lessonProgress.findMany({ where: { userId: u.id } }),
  ]);
  const passed = new Set(
    progress
      .filter((p) => p.completedAt || p.status === "ADVANCED")
      .map((p) => p.lessonId),
  );
  const fullPathAll = unifiedRoadmap(all);
  const activeUnifiedTrack =
    fullPathAll.find((st) => st.items.some((l) => !passed.has(l.id)))?.track ??
    "hsk";
  const track =
      q.track ||
      (q.view === "topics"
        ? u.settings.track === "all"
          ? activeUnifiedTrack
          : u.settings.track
        : u.settings.track),
    isAll = track === "all",
    isHSK = track === "hsk",
    legacy = q.standard === "legacy";
  const openAttempt = isAll
    ? await db.attempt.findFirst({
        where: {
          userId: u.id,
          status: "OPEN",
          mode: "lesson",
          OR: [{ cursor: { gt: 0 } }, { answers: { some: {} } }],
          lesson: {
            lesson: {
              progress: { none: { userId: u.id, status: "ADVANCED" } },
            },
          },
        },
        select: {
          id: true,
          cursor: true,
          lesson: { select: { lessonId: true } },
        },
        orderBy: { touchedAt: "desc" },
      })
    : null;
  const stages = isAll ? [] : stagesFor(all, track);
  const fullPath = isAll ? fullPathAll : [];
  const recommended =
    stages.find((s) => s.items.some((l) => !passed.has(l.id))) ?? stages.at(-1);
  const current = q.level
    ? stages.find((s) => s.level === q.level)
    : recommended;
  const items = current?.items ?? [];
  const next = items.length ? stepFor(all, items[0].slug)?.next : null;
  const completed = items.filter((l) => passed.has(l.id)).length;
  const first = items.find((l) => !passed.has(l.id)) ?? items[0];
  return (
    <>
      <Heading
        title="Lộ trình học"
        sub="Chọn chủ đề bạn cần. Bạn có thể đổi lộ trình bất cứ lúc nào."
      >
        <Link href="/onboarding" className="textlink">
          Đánh giá đầu vào
        </Link>
      </Heading>
      <StudyTabs active={isAll ? "all" : "tracks"} />
      <StagePicker>
        <nav className="rail track-list" aria-label="Chủ đề học">
          <StageLink
            aria-current={isAll ? "page" : undefined}
            className={isAll ? "active" : ""}
            href="/learn?track=all"
          >
            <Route size={20} />
            Bản đồ lộ trình
          </StageLink>
          {Object.entries(tracks).map(([key, title]) => {
            const Icon = symbols[key as keyof typeof symbols];
            return (
              <StageLink
                key={key}
                aria-current={track === key ? "page" : undefined}
                className={track === key ? "active" : ""}
                href={"/learn?track=" + key}
              >
                <Icon size={20} />
                {title}
              </StageLink>
            );
          })}
        </nav>
        {isHSK && (
          <div className="stack panel">
            <div className="row">
              <StageLink
                className={!legacy ? "chip" : "textlink"}
                href="/learn?track=hsk"
              >
                HSK 3.0 · 2025-11
              </StageLink>
              <StageLink
                className={legacy ? "chip" : "textlink"}
                href="/learn?track=hsk&standard=legacy"
              >
                HSK 2.0
              </StageLink>
            </div>
            <div className="rail">
              {(legacy ? hskLevels.slice(0, 6) : hskLevels).map((l) => (
                <StageLink
                  className={
                    (q.level ?? (legacy ? "1" : current?.level)) === l
                      ? "active"
                      : ""
                  }
                  aria-current={
                    (q.level ?? (legacy ? "1" : current?.level)) === l
                      ? "page"
                      : undefined
                  }
                  key={l}
                  href={
                    "/learn?track=hsk&level=" +
                    l +
                    (legacy ? "&standard=legacy" : "")
                  }
                >
                  HSK {l}
                </StageLink>
              ))}
            </div>
            <small>
              {legacy
                ? "Chọn cấp để học và ôn từ theo danh sách năm 2015. Trang chi tiết từng từ ghi cấp của đề cương mới."
                : "Bài tự biên soạn theo cấp cao nhất của từ mới. Chương trình đang được mở rộng."}
            </small>
          </div>
        )}
        {!isHSK && stages.length > 1 && (
          <nav className={styles.stages} aria-label="Chọn chặng">
            {stages.map((s) => (
              <StageLink
                key={s.key}
                aria-current={current?.key === s.key ? "step" : undefined}
                href={"/learn?track=" + track + "&level=" + s.level}
              >
                <b>Chặng {s.level}</b>
                {s.items.every((i) => passed.has(i.id)) ? (
                  <Check size={17} />
                ) : (
                  <small>{s.items.length} bài</small>
                )}
              </StageLink>
            ))}
          </nav>
        )}
        {isAll ? (
          (() => {
            const doneSlugs = all
              .filter((l) =>
                progress.some((p) => p.lessonId === l.id && !!p.completedAt),
              )
              .map((l) => l.slug);
            const advancedSlugs = all
              .filter((l) =>
                progress.some(
                  (p) =>
                    p.lessonId === l.id &&
                    !p.completedAt &&
                    p.status === "ADVANCED",
                ),
              )
              .map((l) => l.slug);
            const openSlug = openAttempt?.lesson?.lessonId
              ? all.find((l) => l.id === openAttempt.lesson?.lessonId)?.slug
              : undefined;
            const previewBySlug = new Map(
              rawLessons.map((item) => [
                item.slug,
                item.words.slice(0, 4).map((w) => ({
                  hanzi: w.simplified,
                  pinyin: w.pinyin,
                  meaningVi: w.meaningVi,
                })),
              ]),
            );
            return (
              <RoadmapMap
                stages={fullPath.map((stage) => ({
                  key: stage.key,
                  title: stage.title,
                  phase: stage.phase,
                  track: stage.track,
                  canAdvance: Boolean(stage.nextTitle),
                  nextTitle: stage.nextTitle,
                  items: stage.items.map((l) => ({
                    slug: l.slug,
                    title: l.title,
                    objective: l.current?.objectives ?? "",
                    wordCount: l.current?._count.words ?? 0,
                    exerciseCount: l.current?._count.exercises,
                    previewWords: previewBySlug.get(l.slug),
                  })),
                }))}
                doneSlugs={doneSlugs}
                advancedSlugs={advancedSlugs}
                openAttempt={
                  openAttempt && openSlug
                    ? {
                        slug: openSlug,
                        id: openAttempt.id,
                        cursor: openAttempt.cursor,
                      }
                    : null
                }
                focusSlug={q.focus ?? null}
                persistTrackAll={
                  q.track === "all" && u.settings.track !== "all"
                }
              />
            );
          })()
        ) : legacy && isHSK ? (
          <Legacy
            userId={u.id}
            level={q.level || "1"}
            show={u.settings.showPinyin}
          />
        ) : items.length ? (
          <div className="panel lessons">
            <div className="between mb-4">
              <h2 className="row">
                <Route size={22} />
                {current?.title}
              </h2>
              <strong>
                {completed} / {items.length} bài
              </strong>
            </div>
            <Progress
              aria-label="Tiến độ"
              value={(completed / items.length) * 100}
            />
            {next && (
              <div className={styles.advance}>
                <div>
                  <b>
                    {completed === items.length
                      ? "Đã qua " + current?.title
                      : "Bạn đã biết phần này?"}
                  </b>
                  <p>
                    {completed === items.length
                      ? next.title
                      : "Kiểm tra tích lũy để lên " + next.title + "."}
                  </p>
                </div>
                {completed === items.length ? (
                  <Link className="btn" href={"/learn/" + next.items[0].slug}>
                    Học tiếp <ArrowRight />
                  </Link>
                ) : (
                  <Link className="btn alt" href={"/advance/" + first.slug}>
                    <ChevronsUp />
                    Học vượt
                  </Link>
                )}
              </div>
            )}
            {items.map((l, i) => {
              const p = progress.find((p) => p.lessonId === l.id);
              return (
                <details
                  key={l.id}
                  open={l.id === first.id || p?.status === "STARTED"}
                >
                  <summary>
                    <span
                      className={
                        passed.has(l.id) ? "number completed" : "number"
                      }
                    >
                      {p?.completedAt ? (
                        <Check />
                      ) : p?.status === "ADVANCED" ? (
                        <ChevronsUp />
                      ) : (
                        i + 1
                      )}
                    </span>
                    <span className="grow">
                      {l.title}{" "}
                      {p?.status === "ADVANCED" && <small>· Đã vượt </small>}
                      {l.unit.course.level && (
                        <small>· HSK {l.unit.course.level}</small>
                      )}
                    </span>
                    <ChevronDown size={18} />
                  </summary>
                  <p>{l.current?.objectives}</p>
                  <div className="between mb-5">
                    <small>
                      {l.current?._count.words} từ ·{" "}
                      {l.current?._count.exercises} bài tập
                    </small>
                    <Link className="btn" href={"/learn/" + l.slug}>
                      {p?.completedAt
                        ? "Học lại"
                        : p?.status === "ADVANCED"
                          ? "Ôn lại"
                          : p
                            ? "Học tiếp"
                            : "Xem bài"}
                      <ArrowRight />
                    </Link>
                  </div>
                </details>
              );
            })}
          </div>
        ) : (
          <Empty
            text="Cấp này đang được biên soạn. Chưa có bài được công bố."
            href="/learn?track=daily"
            action="Học giao tiếp"
          />
        )}
        {track !== "factory" && (
          <Link href="/learn?track=factory" className="panel between">
            <span className="row">
              <Factory />
              Chuyên đề tiếng Trung nhà máy
            </span>
            <ArrowRight />
          </Link>
        )}
      </StagePicker>
    </>
  );
}
