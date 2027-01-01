import React, { useState } from "react";
import { api } from "../services/api";
import { tracks } from "../types/model";
import { useApp } from "../state/app-context";
import { B, Chips, Head, Page, Row, Sub, T, Tap } from "../components/ui";

export function StudyGoalsScreen() {
  const { settings: s } = useApp();
  return (
    <StudyGoalsForm
      key={
        s
          ? `${s.track}-${s.dailyGoalMinutes}-${s.audioRate}-${(s.goals || []).join(",")}`
          : "init"
      }
    />
  );
}

function StudyGoalsForm() {
  const { settings: s, run, refresh, back, p, go } = useApp();
  const [goals, set] = useState(s?.goals?.length ? s.goals : ["Giao tiếp"]);
  const [goal, minutes] = useState(s?.dailyGoalMinutes || 15);
  const [track, choose] = useState(s?.track || "all");
  const [rate, speed] = useState(s?.audioRate || 0.9);

  return (
    <Page>
      <Head>Bạn học tiếng Trung để…</Head>
      <Sub>Chọn một hoặc nhiều mục tiêu. Bạn luôn có thể thay đổi sau.</Sub>
      <Row wrap>
        {["Giao tiếp", "Thi HSK", "Đi làm", "Nhà máy"].map((x) => (
          <B
            title={x}
            key={x}
            kind={goals.includes(x) ? "jade" : "outline"}
            icon={goals.includes(x) ? "check-circle" : "circle"}
            on={() => {
              set(
                goals.includes(x)
                  ? goals.filter((y) => y !== x)
                  : [...goals, x],
              );
            }}
          />
        ))}
      </Row>
      <Head>Thời gian mỗi ngày</Head>
      <Chips
        items={[10, 15, 30, 45].map((x) => x + " phút")}
        active={goal + " phút"}
        on={(x) => {
          minutes(parseInt(x, 10));
        }}
      />
      <Head>Nội dung ưu tiên</Head>
      <Sub>Nghe phát âm và nhận diện chữ Hán ngay trong từng bài.</Sub>
      <Row wrap>
        <B
          title="1 lộ trình trọn bộ"
          icon="map"
          kind={track === "all" ? "soft" : "outline"}
          on={() => {
            choose("all");
          }}
        />
        {Object.entries(tracks).map(([k, x]) => (
          <B
            key={k}
            title={x}
            kind={track === k ? "soft" : "outline"}
            on={() => {
              choose(k);
            }}
          />
        ))}
      </Row>
      <Head>Tốc độ nghe mẫu</Head>
      <Chips
        items={["0.7", "0.8", "0.9", "1", "1.1", "1.2"]}
        active={String(rate)}
        on={(x) => {
          speed(+x);
        }}
      />
      <B
        title="Lưu kế hoạch"
        icon="check"
        disabled={!goals.length}
        on={() =>
          run(async () => {
            await api(
              "me/settings",
              {
                goals,
                dailyGoalMinutes: goal,
                track,
                audioRate: rate,
                onboarding: 4,
              },
              "PATCH",
            );
            await refresh();
            back();
          })
        }
      />
      <Tap
        onPress={() => go({ page: "web", id: "/onboarding", arg: "Thiết lập" })}
      >
        <T center color={p.accent} bold>
          Thiết lập và đánh giá đầu vào đầy đủ
        </T>
      </Tap>
    </Page>
  );
}
