import React, { useState } from "react";
import { View } from "react-native";
import { api } from "../services/api";
import { useApp } from "../state/app-context";
import { type Sense } from "../types/model";
import { B, Card, Ear, Row, Sub, T, Tap } from "./ui";

export function WordCard({ w }: { w: Sense }) {
  const { p, saved, favorite, go, user, run } = useApp();
  const [open, toggle] = useState(false);
  const [added, add] = useState(false);
  const liked = saved.includes(w.id);

  return (
    <Card style={{ padding: 15, gap: 10 }}>
      <Row>
        <Tap style={{ flex: 1 }} onPress={() => toggle(!open)}>
          <T bold size={23}>
            {w.word.simplified}{" "}
            <T size={16} color={p.jade}>
              {w.pinyin}
            </T>
          </T>
          <T size={15}>{w.meaningVi}</T>
        </Tap>
        <Ear text={w.word.simplified} />
        {!!w.id && user && (
          <Tap
            label={liked ? "Bỏ yêu thích" : "Thêm yêu thích"}
            onPress={() => favorite(w.id)}
          >
            <View
              style={{
                height: 44,
                width: 41,
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <T size={25} color={liked ? p.accent : p.muted}>
                {liked ? "♥" : "♡"}
              </T>
            </View>
          </Tap>
        )}
      </Row>
      {open && (
        <>
          {w.pos && (
            <Sub>
              {w.pos}
              {w.level ? " · HSK " + w.level : ""}
            </Sub>
          )}
          {w.examples.map((e) => (
            <Row key={e.text}>
              <View style={{ flex: 1 }}>
                <T size={18} bold>
                  {e.text}
                </T>
                <Sub>{e.pinyin}</Sub>
                <T>{e.translationVi}</T>
              </View>
              <Ear text={e.text} />
            </Row>
          ))}
          {!!w.id && user && (
            <Row>
              <B
                flex={1}
                kind="jade"
                title={added ? "Đã thêm" : "Thêm vào ôn"}
                disabled={added}
                on={() =>
                  run(async () => {
                    await api("me/notebooks", {
                      action: "enroll",
                      ids: [w.id],
                    });
                    add(true);
                  })
                }
              />
              <B
                kind="outline"
                title="Chi tiết"
                on={() =>
                  go({
                    page: "web",
                    id: "/words/" + encodeURIComponent(w.id),
                    arg: "Chi tiết từ",
                  })
                }
              />
            </Row>
          )}
        </>
      )}
    </Card>
  );
}
