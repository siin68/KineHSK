"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { api } from "@/lib/client";
import {
  ArrowRight,
  Award,
  Check,
  ChevronsUp,
  Crosshair,
  Flame,
  List,
  Map as MapIcon,
  Play,
  RotateCcw,
  Sparkles,
  X,
} from "lucide-react";
import {
  buildRoadmapModel,
  connectorCurvePath,
  continuousRoadPath,
  nodeActionCopy,
  type OpenAttemptInfo,
  type RoadmapNode,
  type RoadmapStageInput,
} from "@/lib/roadmap-path";
import { Progress } from "@/components/ui/progress";
import styles from "./roadmap-map.module.css";

const SWING_PERCENT = 20;
const VB_WIDTH = 360;
const ROW_HEIGHT = 122;
const PAD_TOP = 66;
const PAD_BOTTOM = 58;

function vbX(offset: number): number {
  return VB_WIDTH * (0.5 + (offset * SWING_PERCENT) / 100);
}

function nodeY(index: number): number {
  return PAD_TOP + index * ROW_HEIGHT;
}

function reducedMotion(): boolean {
  return (
    typeof window !== "undefined" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
}

export function RoadmapMap({
  stages,
  doneSlugs,
  advancedSlugs,
  openAttempt,
  focusSlug,
  persistTrackAll = false,
}: {
  stages: RoadmapStageInput[];
  doneSlugs: string[];
  advancedSlugs: string[];
  openAttempt?: OpenAttemptInfo | null;
  focusSlug?: string | null;
  persistTrackAll?: boolean;
}) {
  const router = useRouter();
  const [dismissedOpenId, setDismissedOpenId] = useState<string | null>(null);
  const [abandoning, setAbandoning] = useState(false);
  const effectiveOpen =
    openAttempt && openAttempt.id !== dismissedOpenId ? openAttempt : null;
  const model = buildRoadmapModel(stages, {
    doneSlugs,
    advancedSlugs,
    openAttempt: effectiveOpen,
  });

  useEffect(() => {
    if (!persistTrackAll) return;
    void api("me/settings", { track: "all" }, "PATCH").catch(() => {});
  }, [persistTrackAll]);

  async function abandonOpen(attemptId: string) {
    if (abandoning) return;
    setAbandoning(true);
    try {
      await api("attempts/" + encodeURIComponent(attemptId) + "/abandon", {});
      setDismissedOpenId(attemptId);
      router.refresh();
    } catch {
      // Ignore transient offline error; user can retry.
    } finally {
      setAbandoning(false);
    }
  }
  const [selectedSlug, setSelectedSlug] = useState<string | null>(() =>
    focusSlug && model.allNodes.some((n) => n.slug === focusSlug)
      ? focusSlug
      : null,
  );
  const [view, setView] = useState<"map" | "list">("map");
  const [currentOffscreen, setCurrentOffscreen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!focusSlug) return;
    const el = document.getElementById("roadmap-node-" + focusSlug);
    if (!el) return;
    const frame = requestAnimationFrame(() => {
      el.scrollIntoView?.({
        behavior: reducedMotion() ? "auto" : "smooth",
        block: "center",
      });
    });
    return () => cancelAnimationFrame(frame);
  }, [focusSlug]);

  const currentSlug = model.currentNode?.slug ?? null;
  useEffect(() => {
    if (
      view !== "map" ||
      !currentSlug ||
      typeof IntersectionObserver === "undefined"
    ) {
      return;
    }
    const el = document.getElementById("roadmap-node-" + currentSlug);
    if (!el) return;
    const obs = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (entry) setCurrentOffscreen(!entry.isIntersecting);
      },
      { threshold: 0.15 },
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, [currentSlug, view]);

  useEffect(() => {
    if (!selectedSlug) return;
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") setSelectedSlug(null);
    }
    function onPointerDown(e: MouseEvent) {
      const target = e.target as HTMLElement | null;
      if (!target) return;
      if (
        target.closest("[data-roadmap-popover]") ||
        target.closest("[data-roadmap-node]")
      ) {
        return;
      }
      setSelectedSlug(null);
    }
    window.addEventListener("keydown", onKey);
    document.addEventListener("mousedown", onPointerDown);
    return () => {
      window.removeEventListener("keydown", onKey);
      document.removeEventListener("mousedown", onPointerDown);
    };
  }, [selectedSlug]);

  const percent = Math.round(
    (100 * model.doneCount) / Math.max(1, model.totalCount),
  );
  const ringCircumference = 2 * Math.PI * 22;
  const ringOffset = ringCircumference * (1 - percent / 100);

  const current = model.currentNode;
  const currentHref = current
    ? current.isOpenAttempt && current.openAttemptId
      ? "/session/" + current.openAttemptId
      : "/learn/" + current.slug
    : "/learn?track=hsk";

  function jumpToCurrent() {
    if (!current) return;
    setView("map");
    setSelectedSlug(current.slug);
    requestAnimationFrame(() => {
      document
        .getElementById("roadmap-node-" + current.slug)
        ?.scrollIntoView?.({
          behavior: reducedMotion() ? "auto" : "smooth",
          block: "center",
        });
    });
  }

  function jumpToChapter(id: string) {
    document.getElementById("roadmap-chapter-" + id)?.scrollIntoView?.({
      behavior: reducedMotion() ? "auto" : "smooth",
      block: "start",
    });
  }

  function renderStatusJewel(node: RoadmapNode) {
    if (node.status === "current") return <Play size={12} />;
    if (node.status === "done") return <Check size={13} strokeWidth={3} />;
    if (node.status === "advanced")
      return <ChevronsUp size={13} strokeWidth={2.8} />;
    return <span>{String(node.stepNumber).padStart(2, "0")}</span>;
  }

  return (
    <div ref={rootRef} className={styles.root}>
      <section className={"panel " + styles.hero} aria-label="Vị trí hiện tại">
        <svg
          className={styles.heroCloud}
          viewBox="0 0 180 110"
          fill="none"
          aria-hidden="true"
        >
          <path
            d="M36 74c-13 0-23-9-23-21 0-11 8-20 19-21 5-13 18-22 33-22 18 0 33 13 35 30 3-1 6-2 10-2 14 0 25 10 25 23 0 8-5 15-12 19"
            stroke="currentColor"
            strokeWidth="5"
            strokeLinecap="round"
          />
          <path
            d="M72 90h78c10 0 18-7 18-16"
            stroke="currentColor"
            strokeWidth="4"
            strokeLinecap="round"
          />
        </svg>

        <div className={styles.heroTop}>
          <div className={styles.heroTitle}>
            <span className="eyebrow">
              <span />
              Bản đồ hành trình
            </span>
            <h2>
              {current
                ? `Đang ở Chặng ${current.stageNumber} · ${current.stageTitle}`
                : "Đã chinh phục toàn bộ lộ trình!"}
            </h2>
            {current ? (
              <div className={styles.spotlight}>
                <span
                  className={styles.spotlightSeal}
                  lang="zh-Hans"
                  aria-hidden="true"
                >
                  {current.emblem}
                </span>
                <span className={styles.spotlightText}>
                  <b>{current.title}</b>
                  <small>
                    {current.isOpenAttempt &&
                    typeof current.openCursor === "number"
                      ? `Đang dừng ở câu ${current.openCursor + 1} · Chạm nút bất kỳ để học lại`
                      : `${current.wordCount} từ mới · Chạm nút chặng bất kỳ để mở nhanh`}
                  </small>
                </span>
              </div>
            ) : (
              <p>
                Bạn đã hoàn tất cả 27 bài học. Chạm vào bất kỳ huân chương chặng
                nào bên dưới để ôn lại ngay.
              </p>
            )}
          </div>

          <div className={styles.heroGauge}>
            <div className={styles.gaugeRing} aria-hidden="true">
              <svg viewBox="0 0 56 56">
                <circle
                  cx="28"
                  cy="28"
                  r="22"
                  fill="none"
                  stroke="var(--muted)"
                  strokeWidth="5"
                />
                <circle
                  cx="28"
                  cy="28"
                  r="22"
                  fill="none"
                  stroke="var(--jade)"
                  strokeWidth="5"
                  strokeLinecap="round"
                  strokeDasharray={ringCircumference}
                  strokeDashoffset={ringOffset}
                />
              </svg>
              <b>{percent}%</b>
            </div>
            <div className={styles.gaugeMeta}>
              <span className={styles.heroCount}>
                {model.doneCount} / {model.totalCount} bài
              </span>
              <small>Tiến độ tổng</small>
            </div>
          </div>
        </div>

        <Progress aria-label="Tiến độ toàn lộ trình" value={percent} />

        <nav
          className={styles.milestoneGrid}
          aria-label="Nhảy nhanh tới phần học"
        >
          {model.chapters.map((ch) => {
            const chPct = Math.round(
              (100 * ch.doneCount) / Math.max(1, ch.totalCount),
            );
            return (
              <button
                key={ch.id}
                type="button"
                className={[
                  styles.milestoneBtn,
                  ch.hasCurrent
                    ? styles.milestoneCurrent
                    : ch.complete
                      ? styles.milestoneDone
                      : "",
                ]
                  .filter(Boolean)
                  .join(" ")}
                onClick={() => jumpToChapter(ch.id)}
              >
                <span className={styles.milestoneHead}>
                  <span
                    className={styles.milestoneSeal}
                    lang="zh-Hans"
                    aria-hidden="true"
                  >
                    {ch.complete ? "✓" : ch.seal}
                  </span>
                  <span className={styles.milestoneCount}>
                    {ch.doneCount}/{ch.totalCount}
                  </span>
                </span>
                <span className={styles.milestoneTitle}>{ch.shortTitle}</span>
                <span className={styles.milestoneBar} aria-hidden="true">
                  <span style={{ width: chPct + "%" }} />
                </span>
              </button>
            );
          })}
        </nav>

        <div className={styles.heroBottom}>
          <div className={styles.heroActions}>
            {current && (
              <Link className="btn" href={currentHref}>
                {current.isOpenAttempt && typeof current.openCursor === "number"
                  ? `Tiếp tục câu ${current.openCursor + 1}`
                  : "Học tiếp"}{" "}
                <ArrowRight size={16} />
              </Link>
            )}
            {current && (
              <button
                type="button"
                className="btn outline"
                onClick={jumpToCurrent}
              >
                <Crosshair size={16} />
                Về vị trí đang học
              </button>
            )}
            {current?.isOpenAttempt && current.openAttemptId && (
              <button
                type="button"
                className="btn outline"
                disabled={abandoning}
                onClick={() => void abandonOpen(current.openAttemptId!)}
              >
                <X size={16} />
                Bỏ lượt đang dở
              </button>
            )}
            {current?.canAdvanceStage && current.advanceSlug && (
              <Link
                className="btn alt"
                href={"/advance/" + encodeURIComponent(current.advanceSlug)}
              >
                <ChevronsUp size={17} />
                Học vượt {current.stageShortLabel}
              </Link>
            )}
          </div>

          <div className={styles.viewSwitch} role="group" aria-label="Kiểu xem">
            <button
              type="button"
              className={
                styles.viewBtn +
                (view === "map" ? " " + styles.viewBtnActive : "")
              }
              aria-pressed={view === "map"}
              onClick={() => setView("map")}
            >
              <MapIcon size={16} />
              Bản đồ
            </button>
            <button
              type="button"
              className={
                styles.viewBtn +
                (view === "list" ? " " + styles.viewBtnActive : "")
              }
              aria-pressed={view === "list"}
              onClick={() => setView("list")}
            >
              <List size={16} />
              Danh sách
            </button>
          </div>
        </div>
      </section>

      {view === "map" ? (
        <div className={styles.mapCanvas}>
          {model.chapters.map((chapter) => {
            const count = chapter.nodes.length;
            const stageHeight =
              PAD_TOP + PAD_BOTTOM + Math.max(0, count - 1) * ROW_HEIGHT;
            const points = chapter.nodes.map((n, i) => ({
              x: vbX(n.offset),
              y: nodeY(i),
            }));
            const fullRoad = continuousRoadPath(points);
            const selectedIdx = chapter.nodes.findIndex(
              (n) => n.slug === selectedSlug,
            );
            const selectedNode =
              selectedIdx >= 0 ? chapter.nodes[selectedIdx] : null;
            const needsBottomRoom =
              selectedIdx >= 0 && selectedIdx >= count - 2;
            const chPct = Math.round(
              (100 * chapter.doneCount) / Math.max(1, chapter.totalCount),
            );

            return (
              <section
                key={chapter.id}
                id={"roadmap-chapter-" + chapter.id}
                className={styles.chapter}
                aria-label={`Phần ${chapter.number}: ${chapter.title}`}
              >
                <header
                  className={styles.chapterBanner}
                  data-tone={chapter.tone}
                >
                  <span
                    className={styles.chapterWatermark}
                    lang="zh-Hans"
                    aria-hidden="true"
                  >
                    {chapter.seal}
                  </span>
                  <div className={styles.chapterTop}>
                    <div className={styles.chapterInfo}>
                      <span className={styles.chapterEyebrow}>
                        Phần {chapter.number} · {chapter.phase}
                        {chapter.hasCurrent ? " · Đang học" : ""}
                      </span>
                      <h3>{chapter.title}</h3>
                      <p>{chapter.subtitle}</p>
                    </div>
                    <div className={styles.chapterSide}>
                      <span
                        className={
                          styles.chapterCount +
                          (chapter.complete
                            ? " " + styles.chapterCountDone
                            : "")
                        }
                      >
                        {chapter.complete && <Check size={14} />}
                        {chapter.doneCount}/{chapter.totalCount} bài
                      </span>
                      {chapter.advanceStage && (
                        <Link
                          className={styles.bannerAdvance}
                          href={
                            "/advance/" +
                            encodeURIComponent(chapter.advanceStage.slug)
                          }
                        >
                          <ChevronsUp size={15} />
                          Vượt {chapter.advanceStage.stageTitle}
                        </Link>
                      )}
                    </div>
                  </div>
                  <div className={styles.chapterBar} aria-hidden="true">
                    <span style={{ width: chPct + "%" }} />
                  </div>
                </header>

                <div
                  className={
                    styles.trailWrap +
                    (needsBottomRoom ? " " + styles.trailWrapPad : "")
                  }
                >
                  <div
                    className={styles.trailStage}
                    style={{ height: stageHeight + "px" }}
                  >
                    <svg
                      className={styles.roadSvg}
                      viewBox={`0 0 ${VB_WIDTH} ${stageHeight}`}
                      preserveAspectRatio="none"
                      aria-hidden="true"
                    >
                      {points.map((pt, idx) => {
                        const ambientX = pt.x < VB_WIDTH / 2 ? 308 : 52;
                        return idx % 2 === 0 ? (
                          <g key={"amb-" + idx} opacity="0.22">
                            <circle
                              cx={ambientX}
                              cy={pt.y - 12}
                              r="2.4"
                              fill="var(--muted-foreground)"
                            />
                            <path
                              d={`M ${ambientX - 16} ${pt.y + 8} Q ${ambientX} ${pt.y + 2} ${ambientX + 16} ${pt.y + 8}`}
                              stroke="var(--border)"
                              strokeWidth="2.2"
                              strokeLinecap="round"
                              fill="none"
                            />
                          </g>
                        ) : null;
                      })}

                      {fullRoad && (
                        <>
                          <path
                            d={fullRoad}
                            fill="none"
                            stroke="var(--road-curb)"
                            strokeWidth="20"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          />
                          <path
                            d={fullRoad}
                            fill="none"
                            stroke="var(--road-bed)"
                            strokeWidth="14"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          />
                        </>
                      )}

                      {chapter.nodes.map((node, idx) => {
                        const next = points[idx + 1];
                        if (!next) return null;
                        const cur = points[idx];
                        const seg = connectorCurvePath(
                          cur.x,
                          cur.y,
                          next.x,
                          next.y,
                        );
                        const segDone =
                          node.previouslyDone ||
                          node.status === "done" ||
                          node.status === "advanced";
                        return segDone ? (
                          <g key={"seg-" + node.slug}>
                            <path
                              d={seg}
                              fill="none"
                              stroke="var(--jade)"
                              strokeWidth="8.5"
                              strokeLinecap="round"
                            />
                            <path
                              d={seg}
                              fill="none"
                              stroke="#ffffff"
                              strokeOpacity="0.34"
                              strokeWidth="2.2"
                              strokeLinecap="round"
                            />
                          </g>
                        ) : (
                          <path
                            key={"seg-" + node.slug}
                            d={seg}
                            fill="none"
                            stroke="var(--road-dash)"
                            strokeWidth="2.8"
                            strokeLinecap="round"
                            strokeDasharray="6 9"
                          />
                        );
                      })}
                    </svg>

                    {chapter.nodes.map((node, idx) => {
                      const isSelected = selectedSlug === node.slug;
                      const copy = nodeActionCopy(node);
                      const leftPct = 50 + node.offset * SWING_PERCENT;
                      const cy = nodeY(idx);
                      const sampleHanzi = node.previewWords
                        .slice(0, 3)
                        .map((w) => w.hanzi)
                        .join(" · ");
                      const directHref =
                        node.isOpenAttempt && node.openAttemptId
                          ? "/session/" + node.openAttemptId
                          : "/learn/" + node.slug;
                      const quickLabel =
                        node.status === "done"
                          ? "Học lại ngay " + node.title
                          : node.status === "advanced"
                            ? "Ôn lại ngay " + node.title
                            : node.isOpenAttempt
                              ? "Làm tiếp ngay " + node.title
                              : "Vào học ngay " + node.title;
                      const arcC = 2 * Math.PI * 43;
                      const arcRatio =
                        node.isOpenAttempt &&
                        typeof node.openCursor === "number"
                          ? Math.min(
                              0.94,
                              Math.max(
                                0.1,
                                node.openCursor /
                                  Math.max(1, node.exerciseCount || 12),
                              ),
                            )
                          : 0;

                      return (
                        <div
                          key={node.slug}
                          id={"roadmap-node-" + node.slug}
                          className={styles.nodeSlot}
                          style={
                            {
                              top: cy + "px",
                              "--cx": leftPct + "%",
                            } as CSSProperties
                          }
                        >
                          {copy.floatingTag && (
                            <span
                              className={styles.floatingTag}
                              aria-hidden="true"
                            >
                              <Flame size={12} />
                              {copy.floatingTag}
                            </span>
                          )}

                          <button
                            type="button"
                            data-roadmap-node="true"
                            className={styles.nodeHit}
                            data-status={node.status}
                            aria-expanded={isSelected}
                            aria-controls={"roadmap-card-" + node.slug}
                            aria-label={`Chặng ${node.stageNumber}, ${node.title}, ${copy.badge}`}
                            onClick={() =>
                              setSelectedSlug((prev) =>
                                prev === node.slug ? null : node.slug,
                              )
                            }
                          >
                            <span className={styles.medallionPos}>
                              {node.status === "current" && (
                                <>
                                  <span
                                    className={styles.pulseRingOuter}
                                    aria-hidden="true"
                                  />
                                  <span
                                    className={styles.pulseRing}
                                    aria-hidden="true"
                                  />
                                  {arcRatio > 0 && (
                                    <svg
                                      className={styles.attemptArc}
                                      viewBox="0 0 96 96"
                                      aria-hidden="true"
                                    >
                                      <circle
                                        cx="48"
                                        cy="48"
                                        r="43"
                                        fill="none"
                                        stroke="var(--jade)"
                                        strokeWidth="4"
                                        strokeLinecap="round"
                                        strokeDasharray={arcC}
                                        strokeDashoffset={arcC * (1 - arcRatio)}
                                      />
                                    </svg>
                                  )}
                                </>
                              )}
                              <span className={styles.disk}>
                                <span
                                  className={styles.emblem}
                                  lang="zh-Hans"
                                  aria-hidden="true"
                                >
                                  {node.emblem}
                                </span>
                                {node.endsStage &&
                                  node.stageComplete &&
                                  node.status !== "current" && (
                                    <span
                                      className={styles.crownBadge}
                                      aria-hidden="true"
                                    >
                                      <Award size={13} />
                                    </span>
                                  )}
                                <span
                                  className={styles.statusJewel}
                                  aria-hidden="true"
                                >
                                  {renderStatusJewel(node)}
                                </span>
                              </span>
                            </span>

                            <span
                              className={styles.plaque}
                              data-side={node.labelSide}
                            >
                              <span className={styles.plaqueStage}>
                                Chặng {node.stageNumber} ·{" "}
                                {node.stageShortLabel}
                              </span>
                              <span className={styles.plaqueTitle}>
                                {node.title}
                              </span>
                              {node.isOpenAttempt &&
                              typeof node.openCursor === "number" ? (
                                <span className={styles.plaqueWords}>
                                  Đang dừng câu {node.openCursor + 1}
                                  {typeof node.exerciseCount === "number"
                                    ? `/${node.exerciseCount}`
                                    : ""}
                                </span>
                              ) : sampleHanzi ? (
                                <span
                                  className={styles.plaqueWords}
                                  lang="zh-Hans"
                                >
                                  {sampleHanzi}
                                </span>
                              ) : null}
                            </span>
                          </button>

                          <Link
                            href={directHref}
                            className={styles.quickGo}
                            data-side={node.labelSide}
                            data-status={node.status}
                            aria-label={quickLabel}
                            title={quickLabel}
                          >
                            {node.status === "done" ||
                            node.status === "advanced" ? (
                              <RotateCcw size={15} />
                            ) : (
                              <Play size={14} />
                            )}
                          </Link>
                        </div>
                      );
                    })}

                    {selectedNode && (
                      <div
                        id={"roadmap-card-" + selectedNode.slug}
                        data-roadmap-popover="true"
                        className={styles.popover}
                        data-status={selectedNode.status}
                        role="region"
                        aria-label={"Chi tiết " + selectedNode.title}
                        style={{
                          top: nodeY(selectedIdx) + 52 + "px",
                        }}
                      >
                        <span
                          className={styles.popoverCaret}
                          style={{
                            left: `${Math.min(84, Math.max(16, 50 + selectedNode.offset * SWING_PERCENT))}%`,
                          }}
                          aria-hidden="true"
                        />
                        {(() => {
                          const copy = nodeActionCopy(selectedNode);
                          return (
                            <>
                              <div className={styles.popoverHead}>
                                <span className={styles.popoverStage}>
                                  Chặng {selectedNode.stageNumber} ·{" "}
                                  {selectedNode.stageTitle}
                                </span>
                                <div className="row">
                                  <span
                                    className={styles.popoverStatus}
                                    data-status={selectedNode.status}
                                  >
                                    {copy.badge}
                                  </span>
                                  <button
                                    type="button"
                                    className={styles.popoverClose}
                                    aria-label="Đóng thẻ chặng"
                                    onClick={() => setSelectedSlug(null)}
                                  >
                                    <X size={16} />
                                  </button>
                                </div>
                              </div>

                              <div className={styles.popoverTitleRow}>
                                <span
                                  className={styles.popoverEmblem}
                                  lang="zh-Hans"
                                  aria-hidden="true"
                                >
                                  {selectedNode.emblem}
                                </span>
                                <div className={styles.popoverBody}>
                                  <h4>{selectedNode.title}</h4>
                                  {selectedNode.objective && (
                                    <p>{selectedNode.objective}</p>
                                  )}
                                  <small>
                                    {selectedNode.wordCount} từ mới
                                    {typeof selectedNode.exerciseCount ===
                                    "number"
                                      ? ` · ${selectedNode.exerciseCount} bài tập`
                                      : ""}
                                  </small>
                                </div>
                              </div>

                              {selectedNode.previewWords.length > 0 && (
                                <div
                                  className={styles.wordChips}
                                  aria-label="Từ vựng tiêu biểu"
                                >
                                  {selectedNode.previewWords.map((w) => (
                                    <span
                                      key={w.hanzi}
                                      className={styles.wordChip}
                                    >
                                      <b lang="zh-Hans">{w.hanzi}</b>
                                      {w.meaningVi && (
                                        <span>· {w.meaningVi}</span>
                                      )}
                                    </span>
                                  ))}
                                </div>
                              )}

                              <div className={styles.popoverActions}>
                                {selectedNode.isOpenAttempt &&
                                selectedNode.openAttemptId ? (
                                  <>
                                    <Link
                                      className="btn"
                                      href={
                                        "/session/" + selectedNode.openAttemptId
                                      }
                                    >
                                      {copy.primaryLabel}{" "}
                                      <ArrowRight size={16} />
                                    </Link>
                                    <Link
                                      className="btn outline"
                                      href={"/learn/" + selectedNode.slug}
                                    >
                                      Xem bài học
                                    </Link>
                                    <button
                                      type="button"
                                      className="btn outline"
                                      disabled={abandoning}
                                      onClick={() =>
                                        void abandonOpen(
                                          selectedNode.openAttemptId!,
                                        )
                                      }
                                    >
                                      <X size={16} />
                                      Bỏ lượt dở
                                    </button>
                                  </>
                                ) : (
                                  <Link
                                    className="btn"
                                    href={"/learn/" + selectedNode.slug}
                                  >
                                    {selectedNode.status === "done" ||
                                    selectedNode.status === "advanced" ? (
                                      <RotateCcw size={16} />
                                    ) : (
                                      <Play size={16} />
                                    )}
                                    {copy.primaryLabel}
                                  </Link>
                                )}
                                {selectedNode.canAdvanceStage &&
                                  selectedNode.advanceSlug && (
                                    <Link
                                      className="btn alt"
                                      href={
                                        "/advance/" +
                                        encodeURIComponent(
                                          selectedNode.advanceSlug,
                                        )
                                      }
                                    >
                                      <ChevronsUp size={16} />
                                      Vượt {selectedNode.stageShortLabel}
                                    </Link>
                                  )}
                              </div>
                            </>
                          );
                        })()}
                      </div>
                    )}
                  </div>
                </div>

                <div
                  className={
                    styles.chapterSeal +
                    (chapter.complete ? " " + styles.chapterSealDone : "")
                  }
                >
                  {chapter.complete ? (
                    <>
                      <Sparkles size={14} />
                      Đã chinh phục Phần {chapter.number} · {chapter.shortTitle}
                    </>
                  ) : (
                    <>
                      Đích Phần {chapter.number} · Còn{" "}
                      {chapter.totalCount - chapter.doneCount} bài
                    </>
                  )}
                </div>
              </section>
            );
          })}
        </div>
      ) : (
        <div className={styles.listWrap}>
          {model.chapters.map((chapter) => (
            <section
              key={chapter.id}
              id={"roadmap-chapter-" + chapter.id}
              className="panel stack"
              aria-label={`Phần ${chapter.number}: ${chapter.title}`}
            >
              <div className="between">
                <div>
                  <small>
                    Phần {chapter.number} · {chapter.phase}
                  </small>
                  <h3>{chapter.title}</h3>
                </div>
                <strong>
                  {chapter.doneCount}/{chapter.totalCount} bài
                </strong>
              </div>
              <div className={styles.listItems}>
                {chapter.nodes.map((node) => {
                  const copy = nodeActionCopy(node);
                  return (
                    <Link
                      key={node.slug}
                      href={
                        node.isOpenAttempt && node.openAttemptId
                          ? "/session/" + node.openAttemptId
                          : "/learn/" + node.slug
                      }
                      className={
                        styles.listRow +
                        (node.isCurrent ? " " + styles.listRowCurrent : "")
                      }
                    >
                      <span
                        className={styles.listDot}
                        data-status={node.status}
                        lang="zh-Hans"
                        aria-hidden="true"
                      >
                        {node.emblem}
                      </span>
                      <span className={styles.listInfo}>
                        <b>{node.title}</b>
                        <small>
                          Chặng {node.stageNumber} · {node.stageTitle} ·{" "}
                          {node.wordCount} từ
                        </small>
                      </span>
                      <span className={styles.listAction}>
                        {node.status === "done"
                          ? "Học lại"
                          : node.status === "advanced"
                            ? "Ôn lại"
                            : node.isCurrent
                              ? copy.primaryLabel
                              : "Mở bài"}
                      </span>
                    </Link>
                  );
                })}
              </div>
            </section>
          ))}
        </div>
      )}

      {view === "map" && current && currentOffscreen && (
        <aside
          className={styles.stickyGps}
          aria-label="Thanh định vị chặng đang học"
        >
          <div className={styles.stickyGpsInfo}>
            <span
              className={styles.stickyGpsSeal}
              lang="zh-Hans"
              aria-hidden="true"
            >
              {current.emblem}
            </span>
            <div className={styles.stickyGpsText}>
              <small>Đang ở Chặng {current.stageNumber}/18</small>
              <b>{current.title}</b>
            </div>
          </div>
          <div className={styles.stickyGpsBtns}>
            <button
              type="button"
              className={styles.stickyLocateBtn}
              onClick={jumpToCurrent}
            >
              <Crosshair size={14} />
              Định vị
            </button>
            <Link className={styles.stickyPlayBtn} href={currentHref}>
              Học tiếp <ArrowRight size={14} />
            </Link>
          </div>
        </aside>
      )}
    </div>
  );
}
