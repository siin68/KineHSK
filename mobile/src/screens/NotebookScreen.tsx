import React, { useEffect, useState } from "react";
import { View } from "react-native";
import Icon from "@expo/vector-icons/Feather";
import { api, HttpError, loadNotebook, message, uid } from "../services/api";
import { type Personal, type PickWord } from "../types/model";
import { useApp } from "../state/app-context";
import {
  B,
  Card,
  Chips,
  Ear,
  Field,
  Item,
  Page,
  Row,
  Sub,
  T,
  Tap,
  Wait,
} from "../components/ui";

type Entry = PickWord & {
  hanzi: string;
  py: string;
  detail: string;
  tone?: boolean;
};

export function NotebookBody() {
  const { p, route, run, go, busy, login } = useApp();
  const [personal, set] = useState<Personal>();
  const [error, setError] = useState<string>();
  const [epoch, tick] = useState(0);
  const initialTab =
    route.arg === "Sai âm" || route.arg === "Gõ sai" ? route.arg : "Yêu thích";
  const [tab, choose] = useState(initialTab);
  const [picks, select] = useState<Entry[]>([]);
  const [text, filter] = useState("");

  useEffect(() => {
    let live = true;
    setError(undefined);
    void loadNotebook()
      .then((data) => {
        if (live) set(data);
      })
      .catch((e) => {
        if (!live) return;
        if (e instanceof HttpError && e.status === 401) {
          login(null);
          return;
        }
        setError(message(e));
      });
    return () => {
      live = false;
    };
  }, [epoch, login]);

  const words = personal?.words || [];
  const rows: Entry[] =
    tab === "Yêu thích"
      ? words.map(({ sense, note }) => ({
          id: sense.id,
          source: "favorite",
          hanzi: sense.word.simplified,
          py: sense.pinyin,
          detail: sense.meaningVi + (note ? " · " + note : ""),
        }))
      : tab === "Sai âm"
        ? (personal?.pronunciation || [])
            .filter((x) => x.streak < 2)
            .map((x) => ({
              id: x.id,
              source: "speech",
              hanzi: x.hanzi,
              py: x.pinyin,
              detail:
                x.misses + " lần cần sửa · " + x.toneMisses + " lỗi thanh",
            }))
        : (personal?.typingMistakes || [])
            .filter((x) => !x.resolvedAt)
            .map((x) => {
              const id = x.card?.id || x.cardId;
              const word = words.find((w) => w.sense.id === id)?.sense;
              const speech = personal?.pronunciation.find((w) => w.id === id);
              return {
                source: "typing",
                id,
                tone: x.needsTone,
                hanzi:
                  x.card?.word.simplified ||
                  word?.word.simplified ||
                  speech?.hanzi ||
                  "Từ cần ôn",
                py: x.card?.pinyin || word?.pinyin || speech?.pinyin || "",
                detail:
                  x.wrong +
                  " sai · " +
                  x.skips +
                  " bỏ qua" +
                  (x.needsTone ? " · luyện thanh" : ""),
              };
            });

  const filtered = rows.filter((x) =>
    (x.hanzi + x.py + x.detail).toLowerCase().includes(text.toLowerCase()),
  );
  const contains = (x: Entry) =>
    picks.some((a) => a.id === x.id && a.source === x.source);

  return (
    <>
      <Chips
        items={["Yêu thích", "Sai âm", "Gõ sai"]}
        active={tab}
        on={(x) => {
          choose(x);
          filter("");
        }}
      />
      <Field
        placeholder="Lọc từ trong sổ tay"
        value={text}
        onChangeText={filter}
      />
      <B
        title={"Chơi Pinyin · " + picks.length + " từ"}
        icon="play"
        disabled={!picks.length || busy}
        on={() =>
          run(async () => {
            const setRes = await api<{ setId: string }>("me/pinyin", {
              action: "select",
              requestId: uid(),
              picks: picks.map(({ id, source }) => ({ id, source })),
            });
            go({
              page: "game",
              id: setRes.setId,
              arg: picks.some((x) => x.tone) ? "tones" : "mix",
            });
          })
        }
      />
      {!personal ? (
        <Wait error={error} reload={() => tick((n) => n + 1)} />
      ) : !filtered.length ? (
        <Card>
          <Sub center>
            {tab === "Yêu thích"
              ? "Chạm trái tim ở thẻ từ để lưu lại."
              : "Chưa có từ nào cần luyện ở đây."}
          </Sub>
        </Card>
      ) : (
        <>
          <Row>
            <B
              kind="outline"
              flex={1}
              title="Chọn tất cả"
              on={() =>
                select(
                  [...picks, ...filtered.filter((x) => !contains(x))].slice(
                    0,
                    500,
                  ),
                )
              }
            />
            <B kind="ghost" title="Bỏ chọn" on={() => select([])} />
          </Row>
          {filtered.map((x) => (
            <Card key={x.source + x.id} style={{ padding: 14 }}>
              <Row>
                <Tap
                  style={{ flex: 1 }}
                  onPress={() =>
                    select(
                      contains(x)
                        ? picks.filter(
                            (a) => a.id !== x.id || a.source !== x.source,
                          )
                        : [...picks, x].slice(0, 500),
                    )
                  }
                >
                  <Row>
                    <Icon
                      name={contains(x) ? "check-square" : "square"}
                      size={21}
                      color={p.jade}
                    />
                    <View style={{ flex: 1 }}>
                      <T bold size={18}>
                        {x.hanzi} <T color={p.jade}>{x.py}</T>
                      </T>
                      <Sub>{x.detail}</Sub>
                    </View>
                  </Row>
                </Tap>
                {x.py ? <Ear text={x.hanzi} /> : null}
              </Row>
            </Card>
          ))}
        </>
      )}
      <Item
        title="Sửa ghi chú, tạo bộ và luyện lại"
        icon="edit-2"
        on={() =>
          go({
            page: "web",
            id:
              "/notebook" +
              (tab === "Sai âm"
                ? "?tab=speech"
                : tab === "Gõ sai"
                  ? "?tab=typing"
                  : ""),
            arg: "Quản lý Sổ tay",
          })
        }
      />
    </>
  );
}

export function NotebookScreen() {
  return (
    <Page>
      <NotebookBody />
    </Page>
  );
}
