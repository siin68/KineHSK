import mapping from "../../../../content/manifests/legacy.json";
import { Enroll } from "@/features/lesson/actions";
import { WordLine } from "@/features/dictionary/words";
import Link from "next/link";
import {
  Check,
  ChevronDown,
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
import { Heading, Empty } from "@/components/common";
import { Progress } from "@/components/ui/progress";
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
  searchParams: Promise<{ track?: string; level?: string; standard?: string }>;
}) {
  const u = await learner("/learn"),
    q = await searchParams;
  const track = q.track || u.settings.track,
    isHSK = track === "hsk",
    legacy = q.standard === "legacy";
  const [all, progress] = await Promise.all([
    catalog(),
    db.lessonProgress.findMany({ where: { userId: u.id } }),
  ]);
  const items = all.filter(
    (x) =>
      x.unit.course.track === track &&
      (!isHSK || (!legacy && (!q.level || x.unit.course.level === q.level))),
  );
  const completed = items.filter((l) =>
    progress.some((p) => p.lessonId === l.id && p.completedAt),
  ).length;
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
      <div className="stack">
        <nav className="rail track-list" aria-label="Chủ đề học">
          {Object.entries(tracks).map(([key, title]) => {
            const Icon = symbols[key as keyof typeof symbols];
            return (
              <Link
                key={key}
                aria-current={track === key ? "page" : undefined}
                className={track === key ? "active" : ""}
                href={"/learn?track=" + key}
              >
                <Icon size={20} />
                {title}
              </Link>
            );
          })}
        </nav>
        {isHSK && (
          <div className="stack panel">
            <div className="row">
              <Link
                className={!legacy ? "chip" : "textlink"}
                href="/learn?track=hsk"
              >
                HSK 3.0 · 2025-11
              </Link>
              <Link
                className={legacy ? "chip" : "textlink"}
                href="/learn?track=hsk&standard=legacy"
              >
                HSK 2.0
              </Link>
            </div>
            <div className="rail">
              {["1", "2", "3", "4", "5", "6", ...(legacy ? [] : ["7–9"])].map(
                (l) => (
                  <Link
                    className={
                      (q.level ?? (legacy ? "1" : "")) === l ? "active" : ""
                    }
                    key={l}
                    href={
                      "/learn?track=hsk&level=" +
                      l +
                      (legacy ? "&standard=legacy" : "")
                    }
                  >
                    HSK {l}
                  </Link>
                ),
              )}
            </div>
            <small>
              {legacy
                ? "Chọn cấp để học và ôn từ theo danh sách năm 2015. Trang chi tiết từng từ ghi cấp của đề cương mới."
                : "Bài tự biên soạn theo cấp cao nhất của từ mới. Chương trình đang được mở rộng."}
            </small>
          </div>
        )}
        {legacy && isHSK ? (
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
                {tracks[track as keyof typeof tracks]}
              </h2>
              <strong>
                {completed} / {items.length} bài
              </strong>
            </div>
            <Progress
              aria-label="Tiến độ"
              value={(completed / items.length) * 100}
            />
            {items.map((l, i) => {
              const p = progress.find((p) => p.lessonId === l.id);
              return (
                <details key={l.id} open={i === 0 || (!!p && !p.completedAt)}>
                  <summary>
                    <span
                      className={p?.completedAt ? "number completed" : "number"}
                    >
                      {p?.completedAt ? <Check /> : i + 1}
                    </span>
                    <span className="grow">
                      {l.title}{" "}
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
                      {p?.completedAt ? "Học lại" : p ? "Học tiếp" : "Xem bài"}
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
      </div>
    </>
  );
}
