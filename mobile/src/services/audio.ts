import { Alert } from "react-native";
import { createAudioPlayer } from "expo-audio";
import * as Speech from "expo-speech";
import clips from "../../generated/audio";
import { clipId } from "../links";

let current: ReturnType<typeof createAudioPlayer> | undefined;

export function silence() {
  current?.remove();
  current = undefined;
  void Speech.stop();
}

export function listen(text: string, rate = 0.9, onFinish?: () => void) {
  silence();
  const safeRate = Math.min(1.5, Math.max(0.5, rate || 0.9));
  let finished = false;
  const done = () => {
    if (finished) return;
    finished = true;
    onFinish?.();
  };
  const asset = clips[clipId(text)];
  if (!asset) {
    Speech.speak(text, {
      language: "zh-CN",
      rate: safeRate,
      onDone: done,
      onError: () => {
        done();
        Alert.alert(
          "Chưa có giọng đọc",
          "Hãy cài giọng Quan thoại cho thiết bị.",
        );
      },
    });
    return;
  }
  try {
    const player = createAudioPlayer(asset);
    current = player;
    player.addListener("playbackStatusUpdate", (s) => {
      if (s.didJustFinish && current === player) {
        current = undefined;
        player.remove();
        done();
      }
    });
    player.setPlaybackRate(safeRate);
    player.play();
  } catch {
    done();
    Alert.alert("Không phát được mẫu âm thanh.");
  }
}
