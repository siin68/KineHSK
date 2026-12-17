import lantern_night_png from "../generated/lantern-night.png";
import React, { useEffect, useRef, useState } from "react";
import { AppState, ImageBackground, Keyboard, View } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { api, uid } from "./api";
import { type Sense } from "./model";
import {
  B,
  Bar,
  Card,
  Chips,
  Ear,
  Field,
  Hanzi,
  Head,
  Page,
  Row,
  Sub,
  T,
  Wait,
  useApp,
  useLoad,
} from "./ui";
type Turn = {
  id: string;
  hanzi: string;
  pinyin: string;
  keys: string;
  meaning: string;
  points: number;
  status: "correct" | "wrong" | "skip" | "tone";
};
type Round = {
  id: string;
  setId?: string;
  score: number;
  correct: number;
  streak: number;
  tones: boolean;
  seconds: number;
  version: number;
  remaining: number;
  prompt: {
    meaning: string;
    syllables: number;
    characterOnly?: boolean;
  } | null;
  last: Turn | null;
  answers: Turn[];
};
type Lobby = {
  count: number;
  records: { seconds: number; tones: boolean; score: number }[];
  recent: Round | null;
};
const url = "me/pinyin";
function Answer({ entry: x }: { entry: Turn }) {
  const { p } = useApp();
  return (
    <Card
      style={{
        padding: 13,
        backgroundColor: x.status === "correct" ? p.mint : p.wash,
      }}
    >
      <Row>
        <View style={{ flex: 1 }}>
          <T bold color={x.status === "correct" ? p.jade : p.accent}>
            {
              {
                correct: "Đúng +" + x.points,
                wrong: "Cần gõ lại",
                skip: "Bỏ qua",
                tone: "Sai thanh",
              }[x.status]
            }
          </T>
          <T size={18} bold>
            {x.hanzi} · {x.pinyin}
          </T>
          <T size={14}>
            {x.meaning} · Gõ {x.keys}
          </T>
        </View>
        <Ear text={x.hanzi} />
      </Row>
    </Card>
  );
}
export function Game() {
  const { p, route, run, busy, go, refresh, setError } = useApp();
  const lobby = useLoad<Lobby>(url);
  const [seconds, set] = useState(60),
    [tones, toggle] = useState(route.arg === "tones"),
    [round, show] = useState<Round>(),
    [input, type] = useState(""),
    [left, time] = useState(0);
  const [deck, cards] = useState<{ versionId: string; cards: Sense[] }>(),
    [i, step] = useState(0);
  const [waiting, wait] = useState(false);
  const startKey = useRef<string | undefined>(undefined),
    request = useRef<{ key: string; id: string } | undefined>(undefined);
  const current = round?.prompt;
  function present(r: Round) {
    time(r.remaining);
    show(r);
    type("");
    wait(false);
    if (!r.prompt) {
      Keyboard.dismiss();
      void refresh();
    }
  }
  async function sync(id: string) {
    try {
      const r = await api<Round>(url + "/" + id);
      show((prev) => {
        if (prev?.id !== id || prev.version > r.version) return prev;
        return r;
      });
      time(r.remaining);
      wait(false);
    } catch {
      wait(true);
      setError("Chưa tải được kết quả. Hãy thử lại.");
    }
  }
  useEffect(() => {
    if (!round?.prompt) return;
    const end = Date.now() + round.remaining;
    const clock = setInterval(() => {
      const n = Math.max(0, end - Date.now());
      time(n);
      if (!n) {
        clearInterval(clock);
        void sync(round.id);
      }
    }, 200);
    const sub = AppState.addEventListener("change", (s) => {
      if (s === "active") void sync(round.id);
    });
    return () => {
      clearInterval(clock);
      sub.remove();
    };
  }, [round]);
  function start() {
    void run(async () => {
      startKey.current ??= uid();
      const r = await api<Round>(url, {
        action: "start",
        seconds,
        tones,
        requestId: startKey.current,
        setId: route.id,
      });
      startKey.current = undefined;
      present(r);
    });
  }
  function send(guess: string | null) {
    if (!round || !left || busy || guess === "") return;
    const key = JSON.stringify([round.id, round.version, guess]);
    if (request.current?.key !== key) request.current = { key, id: uid() };
    const requestId = request.current.id;
    void run(async () => {
      const r = await api<Round>(url, {
        action: "answer",
        roundId: round.id,
        expectedVersion: round.version,
        guess,
        requestId,
      });
      present(r);
    });
  }
  if (round && current)
    return (
      <Page>
        <Row style={{ justifyContent: "space-between" }}>
          <T bold color={p.accent} size={22}>
            {Math.ceil(left / 1000)} giây
          </T>
          <T bold>{round.score} điểm</T>
          <Sub>Chuỗi {round.streak}</Sub>
        </Row>
        <Bar value={left / 1000 / round.seconds} />
        <Card>
          <Sub center>
            {current.characterOnly ? "Đọc chữ" : "Gõ Pinyin"} ·{" "}
            {current.syllables} âm tiết
          </Sub>
          <T bold center size={25}>
            {current.meaning}
          </T>
          <Field
            value={input}
            onChangeText={type}
            autoFocus
            blurOnSubmit={false}
            returnKeyType="send"
            onSubmitEditing={() => send(input.trim())}
            placeholder={
              round.tones ? "Gõ Pinyin kèm số thanh" : "Gõ Pinyin không dấu"
            }
            maxLength={96}
            style={{ fontSize: 21, textAlign: "center" }}
          />
          <Row>
            <B
              title="Bỏ qua"
              kind="outline"
              disabled={!left || busy}
              on={() => send(null)}
            />
            <B
              flex={1}
              title="Gửi"
              icon="arrow-right"
              disabled={!left || !input.trim() || busy}
              on={() => send(input.trim())}
            />
          </Row>
        </Card>
        {round.last && <Answer entry={round.last} />}
        {(waiting || !left) && (
          <B title="Xem kết quả" on={() => void sync(round.id)} />
        )}
      </Page>
    );
  if (round)
    return (
      <Page>
        <Card>
          <Head>Kết quả lượt chơi</Head>
          <T size={38} bold center color={p.jade}>
            {round.score} điểm
          </T>
          <Sub center>
            {round.correct}/{round.version} từ đúng · Từ sai và bỏ qua được lưu
            vào Sổ tay
          </Sub>
          <B title="Chơi lại" icon="repeat" on={start} />
          <B
            title="Chọn lại từ trong Sổ tay"
            kind="jade"
            on={() => go({ page: "books" })}
          />
          <B
            title="Về sảnh"
            kind="outline"
            on={() => {
              show(undefined);
              lobby.reload();
            }}
          />
        </Card>
        {round.answers.map((x, i) => (
          <Answer key={i} entry={x} />
        ))}
      </Page>
    );
  if (deck) {
    const w = deck.cards[i];
    return (
      <Page>
        <Head>
          Học nhanh · {i + 1}/{deck.cards.length}
        </Head>
        <Card>
          <Hanzi key={i} text={w.word.simplified} py={w.pinyin} />
          <T bold size={20} center>
            {w.meaningVi}
          </T>
          <Row style={{ justifyContent: "center" }}>
            <Ear text={w.word.simplified} />
            <T>{w.pinyin}</T>
          </Row>
          <B
            title={
              i === deck.cards.length - 1
                ? "Lưu từ và chơi"
                : "Đã nhớ, từ tiếp theo"
            }
            on={() => {
              if (i + 1 < deck.cards.length) {
                step(i + 1);
                return;
              }
              void run(async () => {
                await api(url, {
                  action: "study",
                  requestId: uid(),
                  versionId: deck.versionId,
                  ids: deck.cards.map((w) => w.id),
                });
                cards(undefined);
                lobby.reload();
              });
            }}
          />
        </Card>
      </Page>
    );
  }
  const data = lobby.data;
  if (!data) return <Wait {...lobby} />;
  const recent = data.recent,
    record = data.records.find(
      (x) => x.tones === tones && x.seconds === seconds,
    );
  return (
    <Page>
      <ImageBackground
        source={lantern_night_png}
        style={{ overflow: "hidden", borderRadius: 22 }}
      >
        <LinearGradient
          colors={["#11214A40", "#0D1F46EF"]}
          style={{ padding: 20, paddingTop: 70, gap: 6 }}
        >
          <T color="#FFE2A5" bold size={24}>
            {route.id ? "Bộ từ đã chọn" : data.count + " từ đã học"}
          </T>
          <T color="#fff">Kỷ lục chế độ này · {record?.score ?? 0} điểm</T>
        </LinearGradient>
      </ImageBackground>
      {recent?.prompt && (
        <B
          title="Tiếp tục lượt đang chơi"
          kind="jade"
          on={() =>
            run(async () => present(await api<Round>(url + "/" + recent.id)))
          }
        />
      )}
      <Card>
        <Head>Thời gian</Head>
        <Chips
          items={["30 giây", "60 giây", "120 giây"]}
          active={seconds + " giây"}
          on={(x) => {
            startKey.current = undefined;
            set(parseInt(x));
          }}
        />
        <Head>Kiểu gõ</Head>
        <Chips
          items={["Không dấu", "Số thanh"]}
          active={tones ? "Số thanh" : "Không dấu"}
          on={(x) => {
            startKey.current = undefined;
            toggle(x === "Số thanh");
          }}
        />
        <Sub>
          {tones
            ? "Gõ ni3hao3 cho 你好. Dùng v thay cho ü."
            : "Gõ nihao cho 你好. Dùng v thay cho ü."}
        </Sub>
        {data.count || route.id ? (
          <B title="Bắt đầu chơi" icon="play" disabled={busy} on={start} />
        ) : (
          <B
            title="Học nhanh 5 từ để chơi"
            on={() =>
              run(async () => {
                cards(await api(url + "/starter"));
                step(0);
              })
            }
          />
        )}
      </Card>
      <B
        title="Chọn từ trong Sổ tay"
        kind="outline"
        icon="bookmark"
        on={() => go({ page: "books" })}
      />
      <B
        title="Bàn phím Pinyin và chế độ đầy đủ"
        kind="ghost"
        on={() => go({ page: "web", id: "/games/pinyin", arg: "Pinyin" })}
      />
    </Page>
  );
}
