import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { View } from "react-native";
import { createAudioPlayer } from "expo-audio";
import * as Speech from "expo-speech";
import clips from "../../generated/audio";
import { clipId } from "../links";
import { silence } from "../services/audio";
import { catalog, tracks } from "../types/model";
import { useApp } from "../state/app-context";
import { TonePinyin } from "../components/tone-text";
import { B, Bar, Card, Chips, Head, Page, Row, Sub, T } from "../components/ui";

type ShadowItem = {
  text: string;
  pinyin: string;
  translationVi: string;
  lessonTitle: string;
};

type Phase = "idle" | "slow" | "repeat" | "normal";

export function ShadowingScreen() {
  const { p, route, settings } = useApp();
  const initialScope = route.id
    ? catalog.find((l) => l.slug === route.id)?.title || "Tất cả"
    : "Tất cả";
  const [scope, setScope] = useState(initialScope);
  const [mode, setMode] = useState<"Câu mẫu" | "Từ vựng">("Câu mẫu");
  const [playing, setPlaying] = useState(false);
  const [index, setIndex] = useState(0);
  const [phase, setPhase] = useState<Phase>("idle");
  const [pauseSec, setPauseSec] = useState(3);
  const [sleepMin, setSleepMin] = useState(0);
  const [blind, setBlind] = useState(false);
  const [showOpts, setShowOpts] = useState(false);

  const runId = useRef(0);
  const playerRef = useRef<ReturnType<typeof createAudioPlayer> | undefined>(
    undefined,
  );
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const sleepRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const scopeOptions = useMemo(() => {
    const base = ["Tất cả", ...Object.values(tracks)];
    if (route.id) {
      const lesson = catalog.find((l) => l.slug === route.id);
      if (lesson && !base.includes(lesson.title)) {
        return [lesson.title, ...base];
      }
    }
    return base;
  }, [route.id]);

  const items = useMemo<ShadowItem[]>(() => {
    const matched = catalog.filter((l) => {
      if (scope === "Tất cả") return true;
      if (l.title === scope) return true;
      const trackKey = Object.keys(tracks).find((k) => tracks[k] === scope);
      return trackKey ? l.track === trackKey : true;
    });
    const out: ShadowItem[] = [];
    for (const l of matched) {
      if (mode === "Câu mẫu") {
        for (const ex of l.examples) {
          out.push({
            text: ex.text,
            pinyin: ex.pinyin,
            translationVi: ex.translationVi,
            lessonTitle: l.title,
          });
        }
      } else {
        for (const w of l.words) {
          out.push({
            text: w.simplified,
            pinyin: w.pinyin,
            translationVi: w.meaningVi,
            lessonTitle: l.title,
          });
        }
      }
    }
    return out;
  }, [scope, mode]);

  const clearPlayback = useCallback(() => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    playerRef.current?.remove();
    playerRef.current = undefined;
    void Speech.stop();
    silence();
  }, []);

  const stopAll = useCallback(() => {
    runId.current++;
    clearPlayback();
    if (sleepRef.current) {
      clearTimeout(sleepRef.current);
      sleepRef.current = null;
    }
    setPlaying(false);
    setPhase("idle");
  }, [clearPlayback]);

  useEffect(() => stopAll, [stopAll]);

  useEffect(() => {
    if (!playing || !items.length) return;
    const item = items[index % items.length];
    if (!item) return;

    const id = ++runId.current;
    clearPlayback();

    const speak = (
      text: string,
      rate: number,
      next: Phase,
      onDone: () => void,
    ) => {
      if (runId.current !== id) return;
      setPhase(next);
      const asset = clips[clipId(text)];
      if (!asset) {
        Speech.speak(text, {
          language: "zh-CN",
          rate,
          onDone: () => {
            if (runId.current === id) onDone();
          },
          onError: () => {
            if (runId.current === id) onDone();
          },
        });
        return;
      }
      try {
        const player = createAudioPlayer(asset);
        playerRef.current = player;
        let finished = false;
        const finish = () => {
          if (finished) return;
          finished = true;
          if (playerRef.current === player) {
            playerRef.current = undefined;
            player.remove();
          }
          if (runId.current === id) onDone();
        };
        player.addListener("playbackStatusUpdate", (s) => {
          if (s.didJustFinish) finish();
        });
        player.setPlaybackRate(rate);
        player.play();
      } catch {
        if (runId.current === id) onDone();
      }
    };

    speak(item.text, 0.75, "slow", () => {
      setPhase("repeat");
      timerRef.current = setTimeout(() => {
        speak(
          item.text,
          Math.max(0.9, settings?.audioRate || 1),
          "normal",
          () => {
            timerRef.current = setTimeout(() => {
              if (runId.current === id) {
                setIndex((prev) => (prev + 1) % items.length);
              }
            }, 900);
          },
        );
      }, pauseSec * 1000);
    });

    return () => {
      runId.current++;
      clearPlayback();
    };
  }, [playing, index, items, pauseSec, settings?.audioRate, clearPlayback]);

  useEffect(() => {
    if (sleepRef.current) {
      clearTimeout(sleepRef.current);
      sleepRef.current = null;
    }
    if (playing && sleepMin > 0) {
      sleepRef.current = setTimeout(() => {
        stopAll();
      }, sleepMin * 60_000);
    }
    return () => {
      if (sleepRef.current) {
        clearTimeout(sleepRef.current);
        sleepRef.current = null;
      }
    };
  }, [playing, sleepMin, stopAll]);

  const current = items[index % Math.max(1, items.length)];
  const phaseText: Record<Phase, string> = {
    idle: "Sẵn sàng nghe rảnh tay (chạy cả ngoại tuyến)",
    slow: "1. Đang đọc chậm (0.75×)",
    repeat: `2. Đến lượt bạn nhại theo (${pauseSec} giây)`,
    normal: "3. Đọc tốc độ chuẩn",
  };

  return (
    <Page>
      <Head>Nghe rảnh tay & Nhại theo</Head>
      <Chips
        items={scopeOptions}
        active={scope}
        on={(val) => {
          stopAll();
          setScope(val);
          setIndex(0);
        }}
      />
      <Chips
        items={["Câu mẫu", "Từ vựng"]}
        active={mode}
        on={(val) => {
          stopAll();
          setMode(val as "Câu mẫu" | "Từ vựng");
          setIndex(0);
        }}
      />

      {current && (
        <Card style={{ padding: 20, gap: 14 }}>
          <View
            style={{
              alignSelf: "center",
              paddingHorizontal: 12,
              paddingVertical: 5,
              borderRadius: 999,
              backgroundColor: phase === "repeat" ? p.sand : p.mint,
            }}
          >
            <T bold size={13} color={phase === "repeat" ? p.gold : p.jade}>
              {phaseText[phase]}
            </T>
          </View>
          {blind ? (
            <Sub center>
              Đang bật chế độ Nghe mù — tập trung hoàn toàn vào âm thanh.
            </Sub>
          ) : (
            <>
              <T center bold size={current.text.length > 8 ? 24 : 34}>
                {current.text}
              </T>
              <TonePinyin pinyin={current.pinyin} size={18} center />
              <T center size={16} color={p.muted}>
                {current.translationVi}
              </T>
            </>
          )}
          <Sub center>
            {(index % items.length) + 1} / {items.length} ·{" "}
            {current.lessonTitle}
          </Sub>
          <Bar
            value={((index % items.length) + 1) / Math.max(1, items.length)}
          />

          <Row>
            <B
              kind="outline"
              icon="skip-back"
              title=""
              on={() =>
                setIndex((prev) => (prev - 1 + items.length) % items.length)
              }
            />
            <B
              flex={1}
              icon={playing ? "pause" : "play"}
              title={playing ? "Tạm dừng" : "Bắt đầu nghe"}
              on={() => (playing ? stopAll() : setPlaying(true))}
            />
            <B
              kind="outline"
              icon="skip-forward"
              title=""
              on={() => setIndex((prev) => (prev + 1) % items.length)}
            />
          </Row>
        </Card>
      )}

      <B
        kind="ghost"
        icon={showOpts ? "chevron-up" : "sliders"}
        title={
          showOpts
            ? "Ẩn tùy chỉnh phát"
            : `Tùy chỉnh · Nghỉ ${pauseSec}s${sleepMin ? ` · ${sleepMin}p` : ""}${blind ? " · Nghe mù" : ""}`
        }
        on={() => setShowOpts(!showOpts)}
      />
      {showOpts && (
        <Card>
          <T bold>Thời gian nghỉ để bạn nhại theo</T>
          <Chips
            items={["2 giây", "3 giây", "5 giây"]}
            active={pauseSec + " giây"}
            on={(val) => setPauseSec(parseInt(val, 10))}
          />
          <T bold>Hẹn giờ tự tắt</T>
          <Chips
            items={["Không hẹn", "10 phút", "15 phút", "30 phút"]}
            active={sleepMin ? sleepMin + " phút" : "Không hẹn"}
            on={(val) =>
              setSleepMin(val === "Không hẹn" ? 0 : parseInt(val, 10))
            }
          />
          <B
            kind={blind ? "soft" : "outline"}
            icon={blind ? "eye-off" : "eye"}
            title={blind ? "Đang ẩn chữ (Nghe mù)" : "Bật chế độ Nghe mù"}
            on={() => setBlind(!blind)}
          />
        </Card>
      )}
    </Page>
  );
}
