import React, { useEffect, useState } from "react";
import { api } from "../services/api";
import { tracks } from "../types/model";
import { useApp } from "../state/app-context";
import { B, Chips, Head, Page, Row, Sub, T, Tap } from "../components/ui";

export function StudyGoalsScreen() {
  const { settings: s, run, refresh, back, p, go } = useApp();
  const [dirty, markDirty] = useState(false);
  const [goals, set] = useState(s?.goals || ["Giao tiếp"]);
  const [goal, minutes] = useState(s?.dailyGoalMinutes || 15);
  const [track, choose] = useState(s?.track || "daily");
  const [rate, speed] = useState(s?.audioRate || 0.9);

  useEffect(() => {
    if (!s || dirty) return;
    set(s.goals?.length ? s.goals : ["Giao tiếp"]);
    minutes(s.dailyGoalMinutes || 15);
    choose(s.track || "daily");
    speed(s.audioRate || 0.9);
  }, [s, dirty]);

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
              markDirty(true);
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
          markDirty(true);
          minutes(parseInt(x, 10));
        }}
      />
      <Head>Nội dung ưu tiên</Head>
      <Sub>Nghe phát âm và nhận diện chữ Hán ngay trong từng bài.</Sub>
      <Row wrap>
        {Object.entries(tracks)
          .slice(0, 4)
          .map(([k, x]) => (
            <B
              key={k}
              title={x}
              kind={track === k ? "soft" : "outline"}
              on={() => {
                markDirty(true);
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
          markDirty(true);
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
