import lanternNightImg from "../../generated/lantern-night.webp";
import React from "react";
import { ImageBackground } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { useApp } from "../state/app-context";
import { T, Tap } from "./ui";

export function GameBanner() {
  const { go } = useApp();
  return (
    <Tap onPress={() => go({ page: "game" })}>
      <ImageBackground
        source={lanternNightImg}
        imageStyle={{ borderRadius: 22 }}
        style={{ borderRadius: 22, overflow: "hidden" }}
      >
        <LinearGradient
          colors={["#0C2045F5", "#0B234E25"]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 0 }}
          style={{
            padding: 19,
            gap: 4,
            minHeight: 115,
            justifyContent: "center",
          }}
        >
          <T color="#FFE0A2" bold size={12} style={{ letterSpacing: 1.5 }}>
            TRÒ CHƠI
          </T>
          <T bold size={21} color="white">
            Thắp đèn Pinyin
          </T>
          <T color="#F9EEE2" size={14}>
            Gõ nhanh, nhớ lâu →
          </T>
        </LinearGradient>
      </ImageBackground>
    </Tap>
  );
}
