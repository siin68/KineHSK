// @vitest-environment jsdom
import React from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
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
import { Conversation } from "@/features/work/conversation";
import { ReflexDrill } from "@/features/work/reflex";
import { ShadowingPlayer } from "@/features/work/shadowing";
import { SkillTabs } from "@/features/work/skill-tabs";
import { Recall } from "@/features/lesson/recall";
import { LookupTabs } from "@/components/section-tabs";
import type { ContrastPair } from "@/lib/contrast";
import type { SpeakingSituation } from "@/lib/dialogue";
import type { ReflexSentence } from "@/lib/reflex";

vi.mock("@/features/lesson/mandarin", () => ({
  playMandarin: vi.fn(() => () => {}),
  stopMandarin: vi.fn(),
  mandarinClip: vi.fn(() => "/audio/zh-v1/mock.mp3"),
}));

vi.mock("@/lib/client", () => ({
  api: vi.fn((path: string) =>
    Promise.resolve(path === "me/saved-words" ? [] : {}),
  ),
  notify: vi.fn(),
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }),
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

  it("Luyện giao tiếp hỗ trợ đóng vai chat (tự nói / chọn câu đáp) và chế độ tình huống", async () => {
    const user = userEvent.setup();
    const lines = [
      { text: "你好！", pinyin: "nǐ hǎo!", translationVi: "Xin chào!" },
      {
        text: "你好，我叫安。",
        pinyin: "nǐ hǎo, wǒ jiào Ān.",
        translationVi: "Chào bạn, tôi tên An.",
      },
      {
        text: "很高兴认识你。",
        pinyin: "hěn gāoxìng rènshi nǐ.",
        translationVi: "Rất vui được làm quen với bạn.",
      },
      {
        text: "我也很高兴认识你。",
        pinyin: "wǒ yě hěn gāoxìng rènshi nǐ.",
        translationVi: "Tôi cũng rất vui được làm quen.",
      },
    ];
    const situations: SpeakingSituation[] = [
      {
        slug: "chao-hoi",
        lessonTitle: "Chào hỏi",
        track: "daily",
        term: "我",
        task: "Giới thiệu tên của mình với bạn mới.",
        frame: "我叫…。",
        pinyin: "Wǒ jiào…",
        tip: "Thay chỗ trống bằng tên bạn.",
        sample: lines[1],
      },
      {
        slug: "ca-lam",
        lessonTitle: "Ca làm",
        track: "factory",
        term: "班",
        task: "Hỏi đồng nghiệp hôm nay làm ca nào.",
        frame: "你今天上什么班？",
        pinyin: "Nǐ jīntiān shàng shénme bān?",
        tip: "Thêm tên ca làm việc nếu cần.",
      },
    ];

    render(
      <Conversation
        id="dialogues-chao-hoi"
        lessonTitle="Chào hỏi"
        track="daily"
        lines={lines}
        versionId="v1"
        allLines={[
          ...lines.map((l) => ({ ...l, track: "daily" })),
          {
            text: "谢谢你。",
            pinyin: "xiè xie nǐ.",
            translationVi: "Cảm ơn bạn.",
            track: "daily",
          },
          {
            text: "不客气。",
            pinyin: "bú kè qi.",
            translationVi: "Không có gì.",
            track: "daily",
          },
        ]}
        situations={situations}
      />,
    );

    // Partner opens first in default Vai B
    expect(screen.getByText("你好！")).toBeDefined();
    expect(screen.getByText(/Chào bạn, tôi tên An\./)).toBeDefined();

    // Switch to Chọn câu đáp and pick the right answer
    await user.click(screen.getByRole("button", { name: "Chọn câu đáp" }));
    const rightBtn = screen.getByRole("button", { name: /你好，我叫安。/ });
    await user.click(rightBtn);
    expect(screen.getByText("你好，我叫安。")).toBeDefined();

    // Switch to Situations mode and reveal frame
    await user.click(screen.getByRole("button", { name: /2 tình huống/ }));
    expect(
      screen.getByText("Giới thiệu tên của mình với bạn mới."),
    ).toBeDefined();
    await user.click(
      screen.getByRole("button", { name: /Xem khung câu & mẹo nói/ }),
    );
    expect(screen.getByText("我叫…。")).toBeDefined();
  });

  it("Thẻ từ vựng trên Web cho phép chuyển sang Xem nhanh không cần bấm Hiện nghĩa", async () => {
    const user = userEvent.setup();
    const qc = new QueryClient();
    render(
      <QueryClientProvider client={qc}>
        <Recall
          showPinyin
          cards={[
            {
              id: "s1",
              word: { simplified: "你好" },
              pinyin: "nǐ hǎo",
              meaningVi: "xin chào",
              pos: "thán từ",
            },
            {
              id: "s2",
              word: { simplified: "谢谢" },
              pinyin: "xiè xie",
              meaningVi: "cảm ơn",
              pos: "động từ",
            },
          ]}
        />
      </QueryClientProvider>,
    );

    // Default Thẻ lật: front shows ONLY Hanzi (no Pinyin, no meaning), no separate Hiện nghĩa button
    expect(screen.getByText("你好")).toBeDefined();
    expect(screen.queryByText("nǐ")).toBeNull();
    expect(screen.queryByText("xin chào")).toBeNull();
    const cardReveal = screen.getByRole("button", { name: "Hiện nghĩa" });
    const backBtn = screen.getByRole("button", { name: "Quay lại từ trước" });
    expect((backBtn as HTMLButtonElement).disabled).toBe(true);

    // Tap card -> flips to Pinyin + meaning; tap again -> flips back to Hanzi only (lật đi lật lại)
    await user.click(cardReveal);
    expect(screen.getByText("nǐ")).toBeDefined();
    expect(screen.getByText("hǎo")).toBeDefined();
    expect(screen.getByText("xin chào")).toBeDefined();
    await user.click(screen.getByRole("button", { name: "Lật lại mặt trước" }));
    expect(screen.queryByText("nǐ")).toBeNull();
    expect(screen.queryByText("xin chào")).toBeNull();

    // Advance with Đã nhớ -> word 2, then Quay lại -> restores word 1 cleanly
    await user.click(screen.getByRole("button", { name: /Đã nhớ/ }));
    expect(screen.getByText("谢谢")).toBeDefined();
    await user.click(screen.getByRole("button", { name: "Quay lại từ trước" }));
    expect(screen.getByText("你好")).toBeDefined();

    // Switching to Xem nhanh immediately shows meaning and 1-tap next button
    await user.click(screen.getByRole("button", { name: "Xem nhanh" }));
    expect(screen.getByText("xin chào")).toBeDefined();
    expect(screen.queryByRole("button", { name: "Hiện nghĩa" })).toBeNull();
    await user.click(screen.getByRole("button", { name: /Từ tiếp/ }));
    expect(screen.getByText("cảm ơn")).toBeDefined();
  });
});
