import lanternNightImg from "../../generated/lantern-night.webp";
import React, { useCallback, useEffect, useRef, useState } from "react";
import { AppState, ImageBackground, Keyboard, View } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { api, uid } from "../services/api";
import { type Sense } from "../types/model";
import { useApp, useLoad } from "../state/app-context";
import { PinyinPad } from "../components/pinyin-pad";
import { TonePinyin } from "../components/tone-text";
import {
  B,
  Bar,
  Card,
  Chips,
  Ear,
  Field,
  Head,
  Page,
  Row,
  Sub,
  T,
  Wait,
} from "../components/ui";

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
const MAX_INPUT = 96;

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

export function GameScreen() {
  const { p, route, run, busy, go, refresh, setError } = useApp();
  const lobby = useLoad<Lobby>(url);
  const [seconds, set] = useState(60);
  const [tones, toggle] = useState(route.arg === "tones");
  // Default to the built-in Latin pad so Vietnamese Telex IME does not mangle Pinyin letters.
  const [latinPad, setLatinPad] = useState(true);
  const [round, show] = useState<Round>();
  const [input, type] = useState("");
  const [left, time] = useState(0);
  const [deck, cards] = useState<{ versionId: string; cards: Sense[] }>();
  const [waiting, wait] = useState(false);
  const startKey = useRef<string | undefined>(undefined);
  const request = useRef<{ key: string; id: string } | undefined>(undefined);
  const current = round?.prompt;

  const present = useCallback(
    (r: Round) => {
      time(r.remaining);
      show(r);
      type("");
      wait(false);
      if (!r.prompt) {
        Keyboard.dismiss();
        void refresh();
      }
    },
    [refresh],
  );

  const sync = useCallback(
    async (id: string) => {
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
    },
    [setError],
  );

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
  }, [round, sync]);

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

  function appendKey(char: string) {
    if (!left || busy) return;
    type((prev) => (prev.length < MAX_INPUT ? prev + char : prev));
  }

  function backspace() {
    if (!left || busy) return;
    type((prev) => prev.slice(0, -1));
  }

  if (round && current)
    return (
      <Page style={{ gap: 12 }}>
        <Row style={{ justifyContent: "space-between" }}>
          <T bold color={p.accent} size={22}>
            {Math.ceil(left / 1000)} giây
          </T>
          <T bold>{round.score} điểm</T>
          <Sub>Chuỗi {round.streak}</Sub>
        </Row>
        <Bar value={left / 1000 / Math.max(1, round.seconds)} />
        <Card style={{ padding: 15, gap: 10 }}>
          <Sub center>
            {current.characterOnly ? "Đọc chữ" : "Gõ Pinyin"} ·{" "}
            {current.syllables} âm tiết
          </Sub>
          <T bold center size={25}>
            {current.meaning}
          </T>
          {latinPad ? (
            <View
              style={{
                minHeight: 52,
                borderRadius: 16,
                borderWidth: 1.5,
                borderColor: input ? p.jade : p.line,
                backgroundColor: p.bg,
                justifyContent: "center",
                paddingHorizontal: 16,
              }}
            >
              <T
                center
                bold={!!input}
                size={input ? 22 : 15}
                color={input ? p.ink : p.muted}
              >
                {input ||
                  (round.tones
                    ? "Gõ Pinyin kèm số thanh (1–5)"
                    : "Gõ Pinyin không dấu")}
              </T>
            </View>
          ) : (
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
              maxLength={MAX_INPUT}
              style={{ fontSize: 21, textAlign: "center" }}
            />
          )}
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
        {latinPad && (
          <PinyinPad
            tones={round.tones}
            disabled={!left || busy}
            onKey={appendKey}
            onBackspace={backspace}
          />
        )}
        <B
          kind="ghost"
          icon="type"
          title={latinPad ? "Chuyển sang bàn phím máy" : "Dùng bàn phím Latin"}
          on={() => {
            if (!latinPad) Keyboard.dismiss();
            setLatinPad(!latinPad);
          }}
        />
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
        {round.answers.map((x, idx) => (
          <Answer key={idx} entry={x} />
        ))}
      </Page>
    );

  if (deck) {
    return (
      <Page>
        <Head>5 từ làm quen nhanh</Head>
        <Sub>Chạm loa để nghe thử rồi bấm 1 nút vào chơi ngay.</Sub>
        {deck.cards.map((w) => (
          <Card key={w.id} style={{ padding: 14 }}>
            <Row>
              <View style={{ flex: 1 }}>
                <Row wrap style={{ gap: 8 }}>
                  <T bold size={22}>
                    {w.word.simplified}
                  </T>
                  <TonePinyin pinyin={w.pinyin} size={16} />
                </Row>
                <Sub>{w.meaningVi}</Sub>
              </View>
              <Ear text={w.word.simplified} />
            </Row>
          </Card>
        ))}
        <B
          title="Chơi ngay với 5 từ này"
          icon="play"
          disabled={busy}
          on={() =>
            void run(async () => {
              await api(url, {
                action: "study",
                requestId: uid(),
                versionId: deck.versionId,
                ids: deck.cards.map((card) => card.id),
              });
              cards(undefined);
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
            })
          }
        />
        <B kind="ghost" title="Quay lại" on={() => cards(undefined)} />
      </Page>
    );
  }

  const data = lobby.data;
  if (!data) return <Wait error={lobby.error} reload={lobby.reload} />;

  const recent = data.recent;
  const record = data.records.find(
    (x) => x.tones === tones && x.seconds === seconds,
  );

  return (
    <Page>
      <ImageBackground
        source={lanternNightImg}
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
            set(parseInt(x, 10));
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
            ? "Gõ ni3hao3 cho 你好. Dùng v thay cho ü. Bàn phím Latin chống lỗi bộ gõ Telex đã bật sẵn."
            : "Gõ nihao cho 你好. Dùng v thay cho ü. Bàn phím Latin chống lỗi bộ gõ Telex đã bật sẵn."}
        </Sub>
        {data.count || route.id ? (
          <B title="Bắt đầu chơi" icon="play" disabled={busy} on={start} />
        ) : (
          <B
            title="Học nhanh 5 từ để chơi"
            on={() =>
              run(async () => {
                cards(await api(url + "/starter"));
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
        title="Mở phiên bản web đầy đủ"
        kind="ghost"
        on={() => go({ page: "web", id: "/games/pinyin", arg: "Pinyin" })}
      />
    </Page>
  );
}
