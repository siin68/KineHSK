// @vitest-environment jsdom
import React from "react";
import { cleanup, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import rawLessons from "../../content/lessons.json";
import hskManifest from "../../content/manifests/hsk-2025-11.json";
import { unifiedRoadmap } from "@/lib/stages";
import { api } from "@/lib/client";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }),
}));

vi.mock("@/lib/client", () => ({
  api: vi.fn(() => Promise.resolve({})),
}));
import {
  buildRoadmapModel,
  connectorCurvePath,
  continuousRoadPath,
  locateLessonInRoadmap,
  nodeActionCopy,
  nodeWaveOffset,
  type RoadmapStageInput,
} from "@/lib/roadmap-path";
import { RoadmapMap } from "@/features/lesson/roadmap-map";

afterEach(() => cleanup());

function makeStages(): RoadmapStageInput[] {
  const levels = hskManifest.verifiedHeadwords as Record<string, string>;
  const catalog = rawLessons.map((l) => {
    const grades = l.words.map((w) => levels[w.simplified]);
    const level =
      l.track !== "hsk"
        ? ""
        : grades.includes("7–9")
          ? "7–9"
          : String(Math.max(...grades.map((n) => Number(n || 0))));
    return {
      id: l.slug,
      slug: l.slug,
      title: l.title,
      objective: l.objective,
      wordCount: l.words.length,
      exerciseCount: 12,
      previewWords: l.words.slice(0, 4).map((w) => ({
        hanzi: w.simplified,
        pinyin: w.pinyin,
        meaningVi: w.meaningVi,
      })),
      unit: { course: { track: l.track, level } },
    };
  });

  return unifiedRoadmap(catalog).map((stage) => ({
    key: stage.key,
    title: stage.title,
    phase: stage.phase,
    track: stage.track,
    canAdvance: Boolean(stage.nextTitle),
    nextTitle: stage.nextTitle,
    items: stage.items.map((item) => ({
      slug: item.slug,
      title: item.title,
      objective: item.objective,
      wordCount: item.wordCount,
      exerciseCount: item.exerciseCount,
      previewWords: item.previewWords,
    })),
  }));
}

describe("Động cơ bản đồ lộ trình kiểu Duolingo (roadmap-path)", () => {
  const stages = makeStages();

  it("gom đủ 27 bài vào 6 phần liền mạch với huân chương chữ Hán và khoảng thoáng 2 bên", () => {
    const model = buildRoadmapModel(stages, {
      doneSlugs: [],
      advancedSlugs: [],
    });
    expect(model.totalCount).toBe(27);
    expect(model.chapters.map((c) => c.id)).toEqual([
      "foundation",
      "hsk-1",
      "hsk-upper",
      "daily",
      "office",
      "factory",
    ]);
    expect(model.chapters.map((c) => c.seal)).toEqual([
      "音",
      "初",
      "进",
      "活",
      "职",
      "厂",
    ]);
    const slugs = model.allNodes.map((n) => n.slug);
    expect(new Set(slugs).size).toBe(27);
    expect(model.currentNode?.slug).toBe("thanh-dieu");
    expect(model.currentNode?.status).toBe("current");

    for (const node of model.allNodes) {
      expect([...node.emblem]).toHaveLength(1);
      expect(node.emblem).toMatch(/[\u4e00-\u9fff]/);
      expect(Math.abs(node.offset)).toBeGreaterThanOrEqual(0.4);
      expect(node.labelSide).toBe(node.offset <= 0 ? "right" : "left");
      expect(node.previewWords.length).toBeGreaterThan(0);
    }
  });

  it("ưu tiên gắn chặng đang học theo bài làm dở và phân biệt đã học / đã vượt", () => {
    const model = buildRoadmapModel(stages, {
      doneSlugs: ["thanh-dieu", "chao-hoi"],
      advancedSlugs: ["net-dau"],
      openAttempt: { slug: "thoi-tiet", id: "att-123", cursor: 2 },
    });
    expect(model.doneCount).toBe(3);
    expect(model.currentNode?.slug).toBe("thoi-tiet");
    expect(model.currentNode?.emblem).toBe("天");
    expect(model.currentNode?.isOpenAttempt).toBe(true);
    expect(nodeActionCopy(model.currentNode!)).toEqual({
      badge: "Đang học · Câu 3",
      primaryLabel: "Tiếp tục câu 3",
      floatingTag: "ĐANG HỌC",
    });

    const doneNode = model.allNodes.find((n) => n.slug === "thanh-dieu")!;
    expect(doneNode.status).toBe("done");
    expect(nodeActionCopy(doneNode).primaryLabel).toBe("Học lại bài này");

    const advNode = model.allNodes.find((n) => n.slug === "net-dau")!;
    expect(advNode.status).toBe("advanced");
    expect(nodeActionCopy(advNode).primaryLabel).toBe("Ôn lại bài này");
  });

  it("xử lý gọn khi hoàn tất cả 27 bài và sinh đường lộ Bezier liền mạch", () => {
    const allSlugs = rawLessons.map((l) => l.slug);
    const model = buildRoadmapModel(stages, {
      doneSlugs: allSlugs,
      advancedSlugs: [],
    });
    expect(model.doneCount).toBe(27);
    expect(model.currentNode).toBeNull();
    expect(model.chapters.every((c) => c.complete)).toBe(true);

    for (const count of [1, 2, 3, 6, 8]) {
      for (let i = 0; i < count; i++) {
        const off = nodeWaveOffset(i, count, 1);
        expect(off).toBeGreaterThanOrEqual(-1);
        expect(off).toBeLessThanOrEqual(1);
        expect(Math.abs(off)).toBeGreaterThanOrEqual(0.4);
      }
    }
    expect(connectorCurvePath(150, 66, 210, 188)).toMatch(/^M 150\.0 66\.0 C /);
    const road = continuousRoadPath([
      { x: 140, y: 66 },
      { x: 220, y: 188 },
      { x: 140, y: 310 },
    ]);
    expect(road).toContain("M 140.0 66.0 C");
    expect(road.match(/ C /g)?.length).toBe(2);
    expect(continuousRoadPath([{ x: 180, y: 66 }])).toBe("");
  });

  it("định vị chính xác bài hiện tại, bài trước và bài kế tiếp xuyên qua ranh giới chủ đề", () => {
    const model = buildRoadmapModel(stages, {
      doneSlugs: ["thanh-dieu"],
      advancedSlugs: [],
    });
    expect(model.totalStages).toBe(18);

    // Bài đầu tiên trên toàn lộ trình
    const first = locateLessonInRoadmap(model, "thanh-dieu")!;
    expect(first.node.stageNumber).toBe(1);
    expect(first.node.stepNumber).toBe(1);
    expect(first.prevNode).toBeNull();
    expect(first.nextNode?.slug).toBe("net-dau");

    // Ranh giới chuyển từ Chữ Hán (Nền tảng) sang HSK 1
    const bridge = locateLessonInRoadmap(model, "net-dau")!;
    expect(bridge.chapter.id).toBe("foundation");
    expect(bridge.prevNode?.slug).toBe("thanh-dieu");
    expect(bridge.nextNode?.slug).toBe("cam-on");

    // Bài cuối cùng trên toàn lộ trình
    const last = locateLessonInRoadmap(model, "f08")!;
    expect(last.node.stepNumber).toBe(27);
    expect(last.nextNode).toBeNull();
    expect(locateLessonInRoadmap(model, "khong-ton-tai")).toBeNull();
  });
});

describe("Giao diện bản đồ lộ trình kiểu Duolingo (RoadmapMap)", () => {
  const stages = makeStages();

  it("hiện huân chương đang học, xem trước từ vựng khi bấm nút chặng, đóng khi bấm ngoài và chuyển danh sách", async () => {
    const user = userEvent.setup();
    render(
      <RoadmapMap
        stages={stages}
        doneSlugs={["thanh-dieu", "chao-hoi"]}
        advancedSlugs={["net-dau"]}
        openAttempt={{ slug: "thoi-tiet", id: "att-123", cursor: 1 }}
        focusSlug="chao-hoi"
      />,
    );

    expect(screen.getByText("3 / 27 bài")).toBeDefined();
    expect(screen.getByText("ĐANG HỌC")).toBeDefined();
    expect(
      screen.getByText(/Đang ở Chặng \d+ · Đời sống · Chặng 2/),
    ).toBeDefined();

    // focusSlug tự mở sẵn thẻ chi tiết của bài vừa nhảy về từ trang bài học
    expect(
      screen.getByRole("region", { name: "Chi tiết Lời chào đầu tiên" }),
    ).toBeDefined();

    // Nút 1 chạm trên bảng tên chặng cho vào thẳng bài học hoặc tiếp tục câu đang dở
    expect(
      screen
        .getByRole("link", { name: "Học lại ngay Làm quen với thanh điệu" })
        .getAttribute("href"),
    ).toBe("/learn/thanh-dieu");
    expect(
      screen
        .getByRole("link", { name: "Làm tiếp ngay Kế hoạch cuối tuần" })
        .getAttribute("href"),
    ).toBe("/session/att-123");

    // Bấm vào chặng đã hoàn thành để mở thẻ Học lại kèm xem trước từ vựng
    await user.click(
      screen.getByRole("button", { name: /Làm quen với thanh điệu/ }),
    );
    const donePopover = screen.getByRole("region", {
      name: "Chi tiết Làm quen với thanh điệu",
    });
    expect(within(donePopover).getByText("马")).toBeDefined();
    expect(within(donePopover).getByText(/ngựa/)).toBeDefined();
    const replayLink = within(donePopover).getByRole("link", {
      name: /Học lại bài này/,
    });
    expect(replayLink.getAttribute("href")).toBe("/learn/thanh-dieu");

    // Bấm vào chặng đang làm dở để mở thẻ Tiếp tục câu 2 kèm từ tiêu biểu
    await user.click(
      screen.getByRole("button", { name: /Kế hoạch cuối tuần/ }),
    );
    const openPopover = screen.getByRole("region", {
      name: "Chi tiết Kế hoạch cuối tuần",
    });
    expect(within(openPopover).getByText("天气")).toBeDefined();
    const resumeLink = within(openPopover).getByRole("link", {
      name: /Tiếp tục câu 2/,
    });
    expect(resumeLink.getAttribute("href")).toBe("/session/att-123");
    expect(
      within(openPopover)
        .getByRole("link", { name: "Xem bài học" })
        .getAttribute("href"),
    ).toBe("/learn/thoi-tiet");

    // Bấm ra ngoài thẻ chi tiết để tự động đóng
    await user.click(screen.getByText("3 / 27 bài"));
    expect(
      screen.queryByRole("region", { name: "Chi tiết Kế hoạch cuối tuần" }),
    ).toBeNull();

    // Chuyển đổi qua chế độ Danh sách rồi quay lại Bản đồ
    await user.click(screen.getByRole("button", { name: "Danh sách" }));
    expect(
      screen
        .getByRole("link", { name: /Làm quen với thanh điệu/ })
        .getAttribute("href"),
    ).toBe("/learn/thanh-dieu");
    await user.click(screen.getByRole("button", { name: "Bản đồ" }));
    expect(screen.getByText("ĐANG HỌC")).toBeDefined();

    // Nút "Bỏ lượt đang dở" xóa lượt mở cũ ở Đời sống và chuyển vị trí Đang học về đúng bài kế tiếp trên 1 lộ trình trọn bộ (Cảm ơn và xin lỗi - HSK 1)
    await user.click(screen.getByRole("button", { name: "Bỏ lượt đang dở" }));
    expect(api).toHaveBeenCalledWith("attempts/att-123/abandon", {});
    expect(screen.getByText(/Đang ở Chặng 3 · HSK 1/)).toBeDefined();
  });

  it("tự động lưu track = all khi người dùng mở Bản đồ lộ trình lần đầu", () => {
    render(
      <RoadmapMap
        stages={stages}
        doneSlugs={[]}
        advancedSlugs={[]}
        persistTrackAll
      />,
    );
    expect(api).toHaveBeenCalledWith("me/settings", { track: "all" }, "PATCH");
  });
});
