// @vitest-environment jsdom
import React from "react";
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogTrigger,
  DialogDescription,
} from "@/components/ui/dialog";
import { ContrastDrill } from "@/features/work/contrast";
import { ReflexDrill } from "@/features/work/reflex";
import { ShadowingPlayer } from "@/features/work/shadowing";
import { SkillTabs } from "@/features/work/skill-tabs";
import { LookupTabs } from "@/components/section-tabs";
import type { ContrastPair } from "@/lib/contrast";
import type { ReflexSentence } from "@/lib/reflex";

vi.mock("@/features/lesson/mandarin", () => ({
  playMandarin: vi.fn(() => () => {}),
  stopMandarin: vi.fn(),
  mandarinClip: vi.fn(() => "/audio/zh-v1/mock.mp3"),
}));

afterEach(() => cleanup());

it("trả focus về nút khi đóng bằng Escape", async () => {
  const user = userEvent.setup();
  render(
    <Dialog>
      <DialogTrigger>Tra nghĩa</DialogTrigger>
      <DialogContent>
        <DialogTitle>工作</DialogTitle>
        <DialogDescription>làm việc</DialogDescription>
      </DialogContent>
    </Dialog>,
  );
  const button = screen.getByRole("button");
  await user.click(button);
  expect(screen.getByRole("dialog")).toBeDefined();
  await user.keyboard("{Escape}");
  expect(screen.queryByRole("dialog")).toBeNull();
  expect(document.activeElement).toBe(button);
});

describe("Tối ưu thao tác nút bấm và phím tắt trên màn luyện tập", () => {
  const samplePairs: ContrastPair[] = [
    {
      id: "ma-1-4",
      category: "tone",
      focus: "Thanh 1 ↔ Thanh 4",
      tip: "Thanh 1 cao đều, thanh 4 xuống dứt khoát.",
      a: { simplified: "妈", pinyin: "mā", meaningVi: "mẹ" },
      b: { simplified: "骂", pinyin: "mà", meaningVi: "mắng" },
    },
    {
      id: "ba-pa",
      category: "aspiration",
      focus: "b ↔ p",
      tip: "p bật hơi mạnh hơn b.",
      a: { simplified: "八", pinyin: "bā", meaningVi: "tám" },
      b: { simplified: "怕", pinyin: "pà", meaningVi: "sợ" },
    },
  ];

  const sampleSentences: ReflexSentence[] = [
    {
      text: "你好！",
      pinyin: "nǐ hǎo!",
      translationVi: "Xin chào!",
      track: "daily",
      lessonTitle: "Chào hỏi",
    },
    {
      text: "谢谢你。",
      pinyin: "xiè xie nǐ.",
      translationVi: "Cảm ơn bạn.",
      track: "daily",
      lessonTitle: "Cảm ơn",
    },
    {
      text: "请问洗手间在哪儿？",
      pinyin: "qǐng wèn xǐ shǒu jiān zài nǎr?",
      translationVi: "Xin hỏi nhà vệ sinh ở đâu?",
      track: "daily",
      lessonTitle: "Hỏi đường",
    },
    {
      text: "我明天上班。",
      pinyin: "wǒ míng tiān shàng bān.",
      translationVi: "Ngày mai tôi đi làm.",
      track: "factory",
      lessonTitle: "Ca làm",
    },
  ];

  it("Phân biệt âm ẩn bộ lọc khi đang làm bài và hỗ trợ chọn bằng phím 1/2 + Enter", async () => {
    const user = userEvent.setup();
    render(<ContrastDrill pairs={samplePairs} />);
    expect(
      screen.getByRole("group", { name: "Chọn nhóm âm cần luyện" }),
    ).toBeDefined();

    await user.click(screen.getByRole("button", { name: /Luyện nhanh/ }));
    expect(
      screen.queryByRole("group", { name: "Chọn nhóm âm cần luyện" }),
    ).toBeNull();
    expect(screen.getByText(/Câu 1 \/ 2/)).toBeDefined();

    await user.keyboard("1");
    expect(screen.getByRole("button", { name: /Câu tiếp/ })).toBeDefined();

    await user.keyboard("{Enter}");
    expect(screen.getByText(/Câu 2 \//)).toBeDefined();

    await user.click(screen.getByRole("button", { name: "Đổi nhóm" }));
    expect(
      screen.getByRole("group", { name: "Chọn nhóm âm cần luyện" }),
    ).toBeDefined();
  });

  it("Phản xạ 5 giây hỗ trợ chọn đáp án nhanh bằng phím 1–4 và chuyển câu bằng Enter", async () => {
    const user = userEvent.setup();
    render(<ReflexDrill sentences={sampleSentences} />);
    await user.click(
      screen.getByRole("button", { name: /Bắt đầu luyện phản xạ/ }),
    );
    expect(screen.getByText(/Câu 1 \//)).toBeDefined();

    await user.keyboard("1");
    expect(screen.getByRole("button", { name: /Câu tiếp/ })).toBeDefined();

    await user.keyboard("{Enter}");
    expect(screen.getByText(/Câu 2 \//)).toBeDefined();
  });

  it("Nghe rảnh tay thu gọn tùy chỉnh phụ vào ngăn xổ gọn mặc định", () => {
    const { container } = render(
      <ShadowingPlayer
        title="Chào hỏi"
        items={sampleSentences.map((s) => ({
          text: s.text,
          pinyin: s.pinyin,
          translationVi: s.translationVi,
          lessonTitle: s.lessonTitle,
        }))}
      />,
    );
    const details = container.querySelector("details");
    expect(details).not.toBeNull();
    expect(details?.open).toBe(false);
    expect(
      screen.getByRole("button", { name: /Bắt đầu nghe rảnh tay/ }),
    ).toBeDefined();
  });

  it("SkillTabs mở thẳng đúng tab truyền qua initialTab và LookupTabs đánh dấu trang hiện hành", () => {
    render(
      <>
        <LookupTabs active="hanzi" />
        <SkillTabs
          label="Luyện nghe"
          initialTab="reflex"
          tabs={[
            { id: "lesson", label: "Theo bài", content: <div>Theo bài</div> },
            {
              id: "reflex",
              label: "Phản xạ 5s",
              content: <div>Nội dung 5s</div>,
            },
          ]}
        />
      </>,
    );
    expect(
      screen
        .getByRole("link", { name: "Chữ Hán & Bộ thủ" })
        .getAttribute("aria-current"),
    ).toBe("page");
    expect(screen.getByText("Nội dung 5s")).toBeDefined();
  });
});
