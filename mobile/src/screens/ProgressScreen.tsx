import React, { useMemo, useState } from "react";
import { View } from "react-native";
import { catalog, labels, tracks, type Stats } from "../types/model";
import { useApp, useLoad } from "../state/app-context";
import { TonePinyin } from "../components/tone-text";
import {
  B,
  Bar,
  Card,
  Chips,
  Ear,
  Head,
  Item,
  Page,
  Row,
  Sub,
  T,
  Tap,
  Wait,
} from "../components/ui";

export function ProgressBody() {
  const { p, go } = useApp();
  const [days, set] = useState("7 ngày");
  const [gridFilter, setGridFilter] = useState("Tất cả");
  const [activeCell, setActiveCell] = useState<{
    simplified: string;
    pinyin: string;
    meaningVi: string;
    status: "new" | "seen" | "mastered";
  } | null>(null);
  const result = useLoad<Stats>("me/progress?days=" + parseInt(days, 10));
  const s = result.data;
  const max = Math.max(1, ...(s?.calendar.map((d) => d.count) || []));

  const gridWords = useMemo(() => {
    const masteredSet = new Set(s?.masteredWords || []);
    const doneSlugs = new Set([...(s?.done || []), ...(s?.advanced || [])]);
    const seen = new Map<
      string,
      {
        simplified: string;
        pinyin: string;
        meaningVi: string;
        track: string;
        status: "new" | "seen" | "mastered";
      }
    >();
    for (const l of catalog) {
      const lessonSeen = doneSlugs.has(l.slug);
      for (const w of l.words) {
        const status: "new" | "seen" | "mastered" = masteredSet.has(
          w.simplified,
        )
          ? "mastered"
          : lessonSeen
            ? "seen"
            : "new";
        const prev = seen.get(w.simplified);
        if (
          !prev ||
          status === "mastered" ||
          (status === "seen" && prev.status === "new")
        ) {
          seen.set(w.simplified, {
            simplified: w.simplified,
            pinyin: w.pinyin,
            meaningVi: w.meaningVi,
            track: l.track,
            status,
          });
        }
      }
    }
    return [...seen.values()];
  }, [s?.done, s?.advanced, s?.masteredWords]);

  const filteredGrid = gridWords.filter((w) => {
    if (gridFilter === "Tất cả") return true;
    const key = Object.keys(tracks).find((k) => tracks[k] === gridFilter);
    return key ? w.track === key : true;
  });

  return (
    <>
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
          <Card style={{ gap: 12 }}>
            <Head>Bản đồ phủ xanh vốn từ</Head>
            <Chips
              items={["Tất cả", "HSK", "Đời sống", "Văn phòng", "Nhà máy"]}
              active={gridFilter}
              on={(val) => {
                setGridFilter(val);
                setActiveCell(null);
              }}
            />
            <Sub>
              Nhớ vững:{" "}
              {filteredGrid.filter((x) => x.status === "mastered").length} · Đã
              gặp: {filteredGrid.filter((x) => x.status === "seen").length} ·
              Tổng {filteredGrid.length} từ. Chạm ô để nghe và xem nghĩa.
            </Sub>
            {activeCell && (
              <View
                style={{
                  padding: 12,
                  borderRadius: 14,
                  backgroundColor: p.bg,
                  borderColor: p.jade,
                  borderWidth: 1,
                }}
              >
                <Row>
                  <View style={{ flex: 1 }}>
                    <Row wrap style={{ gap: 6 }}>
                      <T bold size={20}>
                        {activeCell.simplified}
                      </T>
                      <TonePinyin pinyin={activeCell.pinyin} size={15} />
                    </Row>
                    <Sub>{activeCell.meaningVi}</Sub>
                  </View>
                  <Ear text={activeCell.simplified} />
                </Row>
              </View>
            )}
            <Row wrap style={{ gap: 6 }}>
              {filteredGrid.map((w) => (
                <Tap key={w.simplified} onPress={() => setActiveCell(w)}>
                  <View
                    style={{
                      minWidth: 52,
                      paddingHorizontal: 8,
                      paddingVertical: 7,
                      borderRadius: 10,
                      borderWidth: 1,
                      borderColor:
                        w.status === "mastered"
                          ? p.jade
                          : w.status === "seen"
                            ? p.gold
                            : p.line,
                      backgroundColor:
                        w.status === "mastered"
                          ? p.mint
                          : w.status === "seen"
                            ? p.sand
                            : p.bg,
                      alignItems: "center",
                    }}
                  >
                    <T
                      bold
                      size={15}
                      color={
                        w.status === "mastered"
                          ? p.jade
                          : w.status === "seen"
                            ? p.gold
                            : p.muted
                      }
                    >
                      {w.simplified}
                    </T>
                  </View>
                </Tap>
              ))}
            </Row>
          </Card>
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
    </>
  );
}

export function ProgressScreen() {
  return (
    <Page>
      <ProgressBody />
    </Page>
  );
}
