import React, { useEffect, useState } from "react";
import { View } from "react-native";
import Icon from "@expo/vector-icons/Feather";
import { catalog, tracks, unlocked } from "../types/model";
import { useApp } from "../state/app-context";
import {
  B,
  Card,
  Chips,
  Head,
  Item,
  Page,
  Row,
  Sub,
  T,
  Tap,
} from "../components/ui";

export function RoadScreen() {
  const { go, roadTrack, settings, stats: s, p, offline } = useApp();
  const [track, set] = useState(roadTrack || settings?.track || "daily");
  const [touched, setTouched] = useState(Boolean(roadTrack));

  useEffect(() => {
    if (roadTrack) {
      set(roadTrack);
      setTouched(true);
    }
  }, [roadTrack]);

  useEffect(() => {
    if (!touched && settings?.track) {
      set(settings.track);
    }
  }, [settings?.track, touched]);

  const lessons = catalog.filter((x) => x.track === track);

  return (
    <Page refresh={!offline}>
      <Head>Chọn lộ trình</Head>
      <Chips
        active={tracks[track] || tracks.daily}
        items={Object.values(tracks)}
        on={(label) => {
          const found = Object.keys(tracks).find((k) => tracks[k] === label);
          if (found) {
            set(found);
            setTouched(true);
          }
        }}
      />
      <Sub>Nghe, đọc chữ và dùng từ trong câu ở từng bài.</Sub>
      {lessons.map((l, i) => {
        const done = unlocked(s, l.slug);
        return (
          <Tap key={l.slug} onPress={() => go({ page: "lesson", id: l.slug })}>
            <Card style={{ gap: 10 }}>
              <Row>
                <View
                  style={{
                    backgroundColor: done ? p.mint : p.wash,
                    borderRadius: 20,
                    height: 40,
                    width: 40,
                    justifyContent: "center",
                  }}
                >
                  <T bold center color={done ? p.jade : p.accent}>
                    {done ? "✓" : String(i + 1).padStart(2, "0")}
                  </T>
                </View>
                <View style={{ flex: 1 }}>
                  <T size={13} color={p.jade} bold>
                    {l.level ? "HSK " + l.level : tracks[track]} ·{" "}
                    {l.words.length} từ{done ? "  ·  Đã học" : ""}
                  </T>
                  <T bold size={18}>
                    {l.title}
                  </T>
                </View>
                <Icon name="chevron-right" size={21} color={p.muted} />
              </Row>
              <Sub>{l.objective}</Sub>
            </Card>
          </Tap>
        );
      })}
      {!offline && (
        <>
          <Item
            icon="award"
            title="Xác định điểm bắt đầu"
            sub="Kiểm tra 12 câu"
            on={() => go({ page: "exams" })}
          />
          <B
            kind="outline"
            title="Toàn bộ cấp độ và học vượt"
            on={() => go({ page: "web", id: "/learn", arg: "Lộ trình đầy đủ" })}
          />
        </>
      )}
    </Page>
  );
}
