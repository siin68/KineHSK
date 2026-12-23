import React, { useState } from "react";
import { View } from "react-native";
import { api } from "../services/api";
import { catalog, localLesson, type Lesson } from "../types/model";
import { useApp, useLoad } from "../state/app-context";
import { WordCard } from "../components/word-card";
import {
  B,
  Bar,
  Card,
  Chips,
  Ear,
  Hanzi,
  Head,
  Item,
  Page,
  Row,
  Sub,
  T,
  Wait,
} from "../components/ui";

export function LessonScreen() {
  const { route, offline, p, go, run, saved, favorite, busy } = useApp();
  const slug = route.id || catalog[0].slug;
  const result = useLoad<Lesson>(
    offline ? "" : "lessons/" + encodeURIComponent(slug),
  );
  const [part, select] = useState("Thẻ học");
  const [i, set] = useState(0);
  const local = offline || !!result.error;
  const l =
    local && catalog.some((x) => x.slug === slug)
      ? localLesson(slug)
      : result.data;

  if (!l) return <Wait error={result.error} reload={result.reload} />;

  const w = l.senses[i] || l.senses[0];
  const begin = (mode: string) =>
    run(async () => {
      const { id } = await api<{ id: string }>("attempts", {
        lessonId: l.lessonId,
        mode,
      });
      go({ page: "quiz", id });
    });

  return (
    <Page>
      <Head>{l.title}</Head>
      {local && !offline && (
        <Item
          title="Đang xem bộ bài trên máy"
          sub="Kết nối lại để lưu tiến độ"
          icon="refresh-cw"
          on={result.reload}
        />
      )}
      <Chips
        items={["Thẻ học", "Từ vựng", "Dùng trong câu"]}
        active={part}
        on={select}
      />
      {part === "Thẻ học" && w && (
        <Card style={{ padding: 20, gap: 18 }}>
          <Row style={{ justifyContent: "space-between" }}>
            <T color={p.jade} bold>
              TỪ {i + 1} / {l.senses.length}
            </T>
            <Ear text={w.word.simplified} />
          </Row>
          <Hanzi
            key={i}
            text={w.word.simplified}
            py={w.pinyin}
            size={w.word.simplified.length > 4 ? 40 : 61}
          />
          <T center bold size={21}>
            {w.meaningVi}
          </T>
          {w.examples[0] && (
            <View
              style={{ backgroundColor: p.bg, padding: 13, borderRadius: 16 }}
            >
              <Row>
                <View style={{ flex: 1 }}>
                  <T bold size={18}>
                    {w.examples[0].text}
                  </T>
                  <Sub>{w.examples[0].pinyin}</Sub>
                  <T size={14}>{w.examples[0].translationVi}</T>
                </View>
                <Ear text={w.examples[0].text} />
              </Row>
            </View>
          )}
          <Bar value={(i + 1) / Math.max(1, l.senses.length)} />
          <Row>
            <B
              title="Trước"
              disabled={!i}
              kind="outline"
              on={() => set(i - 1)}
            />
            {w.id ? (
              <B
                icon="heart"
                kind={saved.includes(w.id) ? "soft" : "outline"}
                title={saved.includes(w.id) ? "Đã lưu" : "Lưu"}
                on={() => favorite(w.id)}
              />
            ) : null}
            <B
              flex={1}
              title={i === l.senses.length - 1 ? "Xem câu" : "Tiếp →"}
              on={() =>
                i === l.senses.length - 1
                  ? select("Dùng trong câu")
                  : set(i + 1)
              }
            />
          </Row>
        </Card>
      )}
      {part === "Từ vựng" && (
        <>
          <Sub>Chạm vào từ để xem cách dùng.</Sub>
          {l.senses.map((s, j) => (
            <WordCard key={s.id || j} w={s} />
          ))}
        </>
      )}
      {part === "Dùng trong câu" && (
        <>
          <Card style={{ backgroundColor: p.mint }}>
            <T bold color={p.jade}>
              Cấu trúc cần nhớ
            </T>
            <T>{l.body.grammar}</T>
          </Card>
          {l.body.examples.map((x, j) => (
            <Card key={j}>
              <Row>
                <View style={{ flex: 1, gap: 4 }}>
                  <T size={20} bold>
                    {x.text}
                  </T>
                  <Sub>{x.pinyin}</Sub>
                  <T>{x.translationVi}</T>
                </View>
                <Ear text={x.text} />
              </Row>
            </Card>
          ))}
        </>
      )}
      {!local && (
        <>
          <B
            title="Làm bài tập"
            icon="edit"
            disabled={busy}
            on={() => begin("lesson")}
          />
          <Row>
            <B
              flex={1}
              title="Luyện nghe"
              kind="jade"
              icon="headphones"
              on={() => begin("listen")}
            />
            <B
              flex={1}
              title="Đọc hiểu"
              kind="outline"
              icon="book-open"
              on={() => begin("read")}
            />
          </Row>
          <Item
            title="Nhớ từ, nói câu"
            icon="mic"
            sub="Điền từ, tự nói và đối chiếu"
            kind={1}
            on={() =>
              go({ page: "web", id: "/memory/" + slug, arg: "Nhớ từ, nói câu" })
            }
          />
          <Item
            title="Kiểm tra học vượt"
            icon="fast-forward"
            sub="Vượt qua cấp hiện tại bằng bài kiểm tra nhanh"
            on={() => go({ page: "advance", id: slug })}
          />
        </>
      )}
    </Page>
  );
}
