import React, { useState } from "react";
import { View } from "react-native";
import { api } from "../services/api";
import { listen } from "../services/audio";
import { useApp } from "../state/app-context";
import { type Sense } from "../types/model";
import { HighlightedSentence, RadicalStrip, TonePinyin } from "./tone-text";
import { B, Card, Ear, Row, Sub, T, Tap } from "./ui";

export function WordCard({ w }: { w: Sense }) {
  const { p, saved, favorite, go, user, run, settings } = useApp();
  const [open, toggle] = useState(false);
  const [added, add] = useState(false);
  const liked = saved.includes(w.id);

  return (
    <Card style={{ padding: 15, gap: 10 }}>
      <Row>
        <Tap
          style={{ flex: 1 }}
          onPress={() => {
            if (!open) listen(w.word.simplified, settings?.audioRate);
            toggle(!open);
          }}
        >
          <Row wrap style={{ gap: 6 }}>
            <T bold size={23}>
              {w.word.simplified}
            </T>
            <TonePinyin pinyin={w.pinyin} size={16} />
          </Row>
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
          <RadicalStrip word={w.word.simplified} />
          {w.examples.map((e) => (
            <Row key={e.text}>
              <View style={{ flex: 1, gap: 2 }}>
                <HighlightedSentence
                  text={e.text}
                  target={w.word.simplified}
                  size={17}
                />
                <TonePinyin pinyin={e.pinyin} size={14} bold={false} />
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
