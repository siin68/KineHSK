import React, { useState } from "react";
import { View } from "react-native";
import { labels, type Stats } from "../types/model";
import { useApp, useLoad } from "../state/app-context";
import {
  B,
  Bar,
  Card,
  Chips,
  Head,
  Item,
  Page,
  Row,
  Sub,
  T,
  Wait,
} from "../components/ui";

export function ProgressScreen() {
  const { p, go } = useApp();
  const [days, set] = useState("7 ngày");
  const result = useLoad<Stats>("me/progress?days=" + parseInt(days, 10));
  const s = result.data;
  const max = Math.max(1, ...(s?.calendar.map((d) => d.count) || []));

  return (
    <Page>
      <Chips items={["7 ngày", "30 ngày", "90 ngày"]} active={days} on={set} />
      {!s ? (
        <Wait error={result.error} reload={result.reload} />
      ) : (
        <>
          <Card>
            <Head>Nhịp học</Head>
            <Row
              style={{
                height: 110,
                alignItems: "flex-end",
                gap: days === "7 ngày" ? 8 : 1,
              }}
            >
              {s.calendar.map((d) => (
                <View
                  accessibilityLabel={d.date + " · " + d.count + " lượt"}
                  key={d.date}
                  style={{ flex: 1, alignItems: "center", gap: 4 }}
                >
                  {days === "7 ngày" && <Sub>{d.count}</Sub>}
                  <View
                    style={{
                      backgroundColor: d.count ? p.jade : p.line,
                      width: "100%",
                      height: Math.max(4, (60 * d.count) / max),
                      borderRadius: 5,
                    }}
                  />
                  {days === "7 ngày" && <Sub>{d.date.slice(-2)}</Sub>}
                </View>
              ))}
            </Row>
            <Sub>
              {s.calendar.reduce((a, x) => a + x.count, 0)} hoạt động trong{" "}
              {days} gần nhất
            </Sub>
          </Card>
          <Row wrap>
            {[
              [s.streak, "Ngày liên tiếp"],
              [s.done.length, "Bài hoàn thành"],
              [s.encountered, "Từ đã gặp"],
              [s.mastered, "Từ nhớ vững"],
            ].map(([n, l]) => (
              <Card key={l} style={{ width: "48%", gap: 1 }}>
                <T bold size={25} color={p.jade}>
                  {n}
                </T>
                <Sub>{l}</Sub>
              </Card>
            ))}
          </Row>
          {Object.entries(s.skills).length > 0 && (
            <Card>
              <Head>Đúng ngay lần đầu</Head>
              {Object.entries(s.skills).map(([key, x]) => (
                <View key={key} style={{ gap: 5 }}>
                  <Row style={{ justifyContent: "space-between" }}>
                    <T>{labels[key] || key}</T>
                    <T bold>
                      {x.correct}/{x.total}
                    </T>
                  </Row>
                  <Bar value={x.total ? x.correct / x.total : 0} />
                </View>
              ))}
            </Card>
          )}
          <Head>Kết quả gần đây</Head>
          {!s.history.length && (
            <Sub>Hoàn thành bài đầu tiên để xem kết quả ở đây.</Sub>
          )}
          {s.history.map((h) => (
            <Item
              key={h.id}
              icon="check-circle"
              kind={1}
              title={h.lesson?.title || h.exam?.title || "Bài học"}
              sub={
                new Date(h.submittedAt).toLocaleDateString("vi-VN") +
                " · " +
                (h.score ?? "—") +
                " điểm"
              }
              on={() => go({ page: "quiz", id: h.id })}
            />
          ))}
          <B
            title="Báo cáo đầy đủ"
            kind="outline"
            on={() => go({ page: "web", id: "/progress", arg: "Báo cáo" })}
          />
        </>
      )}
    </Page>
  );
}
