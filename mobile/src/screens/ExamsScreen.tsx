import React, { useState } from "react";
import { api } from "../services/api";
import { useApp } from "../state/app-context";
import { B, Chips, Head, Item, Page, Sub } from "../components/ui";

export function ExamsScreen() {
  const { go, run } = useApp();
  const [mode, set] = useState("Thi thử");

  function start(examId: string) {
    void run(async () => {
      const { id } = await api<{ id: string }>("attempts", {
        examId,
        mode:
          mode === "Luyện tự do" && examId !== "placement"
            ? "practice"
            : "exam",
      });
      go({ page: "quiz", id });
    });
  }

  return (
    <Page>
      <Item
        icon="compass"
        title="Xác định điểm bắt đầu"
        sub="12 câu đánh giá đầu vào"
        on={() => start("placement")}
      />
      <Head>Đề luyện tập</Head>
      <Chips items={["Thi thử", "Luyện tự do"]} active={mode} on={set} />
      <Sub>
        {mode === "Thi thử"
          ? "Có giới hạn thời gian. Đáp án được mở sau khi nộp."
          : "Xem giải thích ngay khi trả lời."}
      </Sub>
      <Item
        icon="message-square"
        kind={1}
        title="Giao tiếp cơ bản"
        on={() => start("basic")}
      />
      <Item
        icon="tool"
        kind={2}
        title="Trao đổi trong ca làm"
        on={() => start("work")}
      />
      <B
        kind="outline"
        title="Thông tin và lịch sử thi"
        on={() => go({ page: "web", id: "/exams", arg: "Thi thử" })}
      />
    </Page>
  );
}
