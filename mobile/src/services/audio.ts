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

export function listen(text: string, rate = 0.9) {
  silence();
  const safeRate = Math.min(1.5, Math.max(0.5, rate || 0.9));
  const asset = clips[clipId(text)];
  if (!asset) {
    Speech.speak(text, {
      language: "zh-CN",
      rate: safeRate,
      onError: () =>
        Alert.alert(
          "Chưa có giọng đọc",
          "Hãy cài giọng Quan thoại cho thiết bị.",
        ),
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
      }
    });
    player.setPlaybackRate(safeRate);
    player.play();
  } catch {
    Alert.alert("Không phát được mẫu âm thanh.");
  }
}
