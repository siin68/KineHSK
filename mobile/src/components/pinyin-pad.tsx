import React from "react";
import { Pressable, View } from "react-native";
import Icon from "@expo/vector-icons/Feather";
import { useApp } from "../state/app-context";
import { T } from "./ui";

const BASE_ROWS = ["qwertyuiop", "asdfghjkl", "zxcvbnm"] as const;

export function PinyinPad({
  tones,
  disabled,
  onKey,
  onBackspace,
}: {
  tones: boolean;
  disabled?: boolean;
  onKey: (char: string) => void;
  onBackspace: () => void;
}) {
  const { p } = useApp();
  const rows = tones ? (["12345", ...BASE_ROWS] as const) : BASE_ROWS;

  return (
    <View
      accessibilityRole="none"
      accessibilityLabel="Bàn phím Latin Pinyin"
      style={{
        gap: 6,
        padding: 8,
        borderRadius: 18,
        backgroundColor: p.paper,
        borderColor: p.line,
        borderWidth: 1,
      }}
    >
      {rows.map((row) => {
        const isNumberRow = row === "12345";
        const isBottomRow = row === "zxcvbnm";
        return (
          <View
            key={row}
            style={{
              flexDirection: "row",
              justifyContent: "center",
              gap: 4,
              paddingHorizontal: row === "asdfghjkl" ? 10 : 0,
            }}
          >
            {Array.from(row, (key) => (
              <Pressable
                key={key}
                disabled={disabled}
                accessibilityRole="button"
                accessibilityLabel={"Phím " + key}
                onPress={() => onKey(key)}
                style={({ pressed }) => ({
                  flex: 1,
                  minHeight: isNumberRow ? 40 : 44,
                  borderRadius: 10,
                  alignItems: "center",
                  justifyContent: "center",
                  backgroundColor: pressed
                    ? isNumberRow
                      ? p.jade
                      : p.wash
                    : isNumberRow
                      ? p.mint
                      : p.bg,
                  borderWidth: 1,
                  borderColor: isNumberRow ? p.jade : p.line,
                  opacity: disabled ? 0.45 : 1,
                })}
              >
                <T
                  bold
                  size={isNumberRow ? 16 : 17}
                  color={isNumberRow ? p.jade : p.ink}
                >
                  {key}
                </T>
              </Pressable>
            ))}
            {isBottomRow && (
              <Pressable
                disabled={disabled}
                accessibilityRole="button"
                accessibilityLabel="Xóa ký tự"
                onPress={onBackspace}
                style={({ pressed }) => ({
                  flex: 1.5,
                  minHeight: 44,
                  borderRadius: 10,
                  alignItems: "center",
                  justifyContent: "center",
                  backgroundColor: pressed ? p.accent : p.wash,
                  borderWidth: 1,
                  borderColor: p.line,
                  opacity: disabled ? 0.45 : 1,
                })}
              >
                <Icon name="delete" size={18} color={p.accent} />
              </Pressable>
            )}
          </View>
        );
      })}
    </View>
  );
}
