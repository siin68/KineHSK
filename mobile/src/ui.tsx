import React, {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import {
  ActivityIndicator,
  Alert,
  Animated,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
  type TextInputProps,
  type ViewStyle,
  RefreshControl,
} from "react-native";
import Icon from "@expo/vector-icons/Feather";
import { LinearGradient } from "expo-linear-gradient";
import { createAudioPlayer } from "expo-audio";
import * as Speech from "expo-speech";
import clips from "../generated/audio";
import {
  clipId,
  type User,
  type Settings,
  type Stats,
  type Route,
} from "./model";
import { api, HttpError, message } from "./api";
export type Glyph = React.ComponentProps<typeof Icon>["name"];
export const light = {
  bg: "#F8F6F0",
  paper: "#FFFFFF",
  ink: "#182F32",
  muted: "#566C70",
  line: "#E2E6DF",
  accent: "#B63422",
  wash: "#FCE8DF",
  jade: "#076E62",
  mint: "#DBF2EB",
  gold: "#9E6112",
  sand: "#FBEDCD",
  dark: false,
};
export const dark = {
  bg: "#101B21",
  paper: "#1C2B31",
  ink: "#FCF8EE",
  muted: "#B0C4C8",
  line: "#31464B",
  accent: "#FF9A80",
  wash: "#492D2B",
  jade: "#72D7C2",
  mint: "#203F3E",
  gold: "#FFCC78",
  sand: "#433820",
  dark: true,
};
export type State = {
  p: typeof light;
  user: User | null;
  settings?: Settings;
  stats?: Stats;
  saved: string[];
  offline: boolean;
  route: Route;
  go: (to: Route, reset?: boolean) => void;
  back: () => void;
  refresh: () => Promise<void>;
  login: (u: User | null, offline?: boolean) => void;
  theme: () => void;
  favorite: (id: string) => Promise<void>;
  busy: boolean;
  run: (fn: () => Promise<void>) => Promise<void>;
  error: string;
  setError: (s: string) => void;
};
export const Context = createContext<State | null>(null);
export const useApp = () => useContext(Context)!;
export function T({
  children,
  size = 15,
  bold = false,
  color,
  center = false,
  lines,
  style,
}: {
  children: ReactNode;
  size?: number;
  bold?: boolean;
  color?: string;
  center?: boolean;
  lines?: number;
  style?: React.ComponentProps<typeof Text>["style"];
}) {
  const { p } = useApp();
  return (
    <Text
      numberOfLines={lines}
      style={[
        {
          fontSize: size,
          lineHeight: Math.round(size * 1.4),
          fontWeight: bold ? "700" : "400",
          letterSpacing: size > 24 ? -0.7 : 0,
          color: color || p.ink,
          textAlign: center ? "center" : "left",
        },
        style,
      ]}
    >
      {children}
    </Text>
  );
}
export function Sub({
  children,
  center,
}: {
  children: ReactNode;
  center?: boolean;
}) {
  return (
    <T color={useApp().p.muted} size={14} center={center}>
      {children}
    </T>
  );
}
export function Row({
  children,
  wrap = false,
  style,
}: {
  children: ReactNode;
  wrap?: boolean;
  style?: ViewStyle;
}) {
  return (
    <View
      style={[
        {
          flexDirection: "row",
          alignItems: "center",
          gap: 11,
          flexWrap: wrap ? "wrap" : "nowrap",
        },
        style,
      ]}
    >
      {children}
    </View>
  );
}
export function Card({
  children,
  style,
}: {
  children: ReactNode;
  style?: ViewStyle;
}) {
  const { p } = useApp();
  return (
    <View
      style={[
        {
          borderRadius: 22,
          padding: 18,
          backgroundColor: p.paper,
          borderColor: p.line,
          borderWidth: 1,
          gap: 12,
        },
        style,
      ]}
    >
      {children}
    </View>
  );
}
export function Page({
  children,
  refresh,
  style,
}: {
  children: ReactNode;
  refresh?: boolean;
  style?: ViewStyle;
}) {
  const { p, refresh: reload, busy } = useApp();
  return (
    <ScrollView
      keyboardShouldPersistTaps="handled"
      showsVerticalScrollIndicator={false}
      contentContainerStyle={[
        {
          padding: 18,
          paddingTop: 10,
          paddingBottom: 38,
          width: "100%",
          maxWidth: 670,
          alignSelf: "center",
          gap: 16,
        },
        style,
      ]}
      refreshControl={
        refresh ? (
          <RefreshControl
            colors={[p.accent]}
            refreshing={busy}
            onRefresh={() => void reload()}
          />
        ) : undefined
      }
    >
      {children}
    </ScrollView>
  );
}
export function Tap({
  children,
  onPress,
  disabled,
  style,
  label,
}: {
  children: ReactNode;
  onPress: () => void;
  disabled?: boolean;
  style?: ViewStyle;
  label?: string;
}) {
  const scale = useRef(new Animated.Value(1)).current;
  function animate(v: number) {
    Animated.spring(scale, {
      toValue: v,
      useNativeDriver: true,
      speed: 35,
      bounciness: 3,
    }).start();
  }
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      disabled={disabled}
      onPress={onPress}
      onPressIn={() => animate(0.965)}
      onPressOut={() => animate(1)}
      style={({ pressed }) => [
        { opacity: disabled ? 0.46 : pressed ? 0.82 : 1 },
        style,
      ]}
    >
      <Animated.View style={{ transform: [{ scale }] }}>
        {children}
      </Animated.View>
    </Pressable>
  );
}
export function B({
  title,
  on,
  icon,
  kind = "main",
  disabled,
  flex,
}: {
  title: string;
  on: () => void;
  icon?: Glyph;
  kind?: "main" | "soft" | "jade" | "outline" | "ghost";
  disabled?: boolean;
  flex?: number;
}) {
  const { p } = useApp();
  const color =
    kind === "main"
      ? "white"
      : kind === "jade"
        ? p.jade
        : kind === "outline"
          ? p.ink
          : p.accent;
  const inner = (
    <Row
      style={{
        justifyContent: "center",
        minHeight: 48,
        paddingHorizontal: 14,
        paddingVertical: 10,
        gap: 9,
      }}
    >
      {icon && <Icon name={icon} size={18} color={color} />}
      <T center size={15} color={color} bold style={{ flexShrink: 1 }}>
        {title}
      </T>
    </Row>
  );
  return (
    <Tap disabled={disabled} onPress={on} style={{ flex }}>
      {kind === "main" ? (
        <LinearGradient
          colors={["#DF4A31", "#B83121"]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 0.75 }}
          style={{ borderRadius: 16, elevation: disabled ? 0 : 2 }}
        >
          {inner}
        </LinearGradient>
      ) : (
        <View
          style={{
            backgroundColor:
              kind === "soft"
                ? p.wash
                : kind === "jade"
                  ? p.mint
                  : kind === "outline"
                    ? p.paper
                    : "transparent",
            borderRadius: 16,
            borderWidth: kind === "outline" ? 1 : 0,
            borderColor: p.line,
          }}
        >
          {inner}
        </View>
      )}
    </Tap>
  );
}
export function Bubble({
  icon,
  kind = 0,
  label,
  on,
}: {
  icon: Glyph;
  kind?: number;
  label?: string;
  on?: () => void;
}) {
  const { p } = useApp();
  const box = (
    <View
      style={{
        borderRadius: 15,
        backgroundColor: [p.wash, p.mint, p.sand, p.bg][kind],
        width: 44,
        height: 44,
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      <Icon
        name={icon}
        color={[p.accent, p.jade, p.gold, p.ink][kind]}
        size={21}
      />
    </View>
  );
  return on ? (
    <Tap onPress={on} label={label}>
      {box}
    </Tap>
  ) : (
    box
  );
}
export function Item({
  title,
  sub,
  icon,
  on,
  kind = 0,
}: {
  title: string;
  sub?: string;
  icon: Glyph;
  on: () => void;
  kind?: number;
}) {
  const { p } = useApp();
  return (
    <Tap onPress={on}>
      <Row
        style={{
          padding: 13,
          backgroundColor: p.paper,
          borderColor: p.line,
          borderWidth: 1,
          borderRadius: 20,
        }}
      >
        <Bubble icon={icon} kind={kind} />
        <View style={{ flex: 1, gap: 2 }}>
          <T bold size={16}>
            {title}
          </T>
          {sub ? <Sub>{sub}</Sub> : null}
        </View>
        <Icon name="chevron-right" size={19} color={p.muted} />
      </Row>
    </Tap>
  );
}
export function Head({
  children,
  extra,
}: {
  children: ReactNode;
  extra?: ReactNode;
}) {
  return (
    <Row style={{ justifyContent: "space-between" }}>
      <T bold size={20} style={{ flexShrink: 1 }}>
        {children}
      </T>
      {extra}
    </Row>
  );
}
export function Field(props: TextInputProps) {
  const { p } = useApp();
  const [focus, set] = useState(false);
  return (
    <TextInput
      autoCapitalize="none"
      autoCorrect={false}
      placeholderTextColor={p.muted}
      {...props}
      onFocus={() => set(true)}
      onBlur={() => set(false)}
      style={[
        {
          fontSize: 16,
          color: p.ink,
          backgroundColor: p.paper,
          borderWidth: 1.3,
          borderColor: focus ? p.jade : p.line,
          borderRadius: 16,
          paddingHorizontal: 16,
          minHeight: 52,
        },
        props.style,
      ]}
    />
  );
}
export function Chips({
  items,
  active,
  on,
}: {
  items: string[];
  active: string;
  on: (s: string) => void;
}) {
  const { p } = useApp();
  return (
    <ScrollView
      showsHorizontalScrollIndicator={false}
      horizontal
      keyboardShouldPersistTaps="handled"
      contentContainerStyle={{ gap: 8 }}
    >
      {items.map((s) => (
        <Tap key={s} onPress={() => on(s)}>
          <View
            style={{
              paddingHorizontal: 16,
              minHeight: 44,
              justifyContent: "center",
              backgroundColor: s === active ? p.ink : p.paper,
              borderWidth: 1,
              borderRadius: 24,
              borderColor: s === active ? p.ink : p.line,
            }}
          >
            <T bold size={14} color={s === active ? p.bg : p.muted}>
              {s}
            </T>
          </View>
        </Tap>
      ))}
    </ScrollView>
  );
}
export function Bar({ value }: { value: number }) {
  const { p } = useApp();
  return (
    <View style={{ height: 7, borderRadius: 5, backgroundColor: p.line }}>
      <View
        style={{
          height: 7,
          borderRadius: 5,
          width: (Math.round(Math.min(1, Math.max(0, value)) * 100) +
            "%") as `${number}%`,
          backgroundColor: p.jade,
        }}
      />
    </View>
  );
}
export function useLoad<A>(path: string) {
  const { login } = useApp();
  const [state, set] = useState<{ path: string; data?: A; error?: string }>({
    path: "",
  });
  const [epoch, tick] = useState(0);
  useEffect(() => {
    if (!path) return;
    let live = true;
    set({ path });
    api<A>(path)
      .then((data) => {
        if (live) set({ path, data });
      })
      .catch((e) => {
        if (!live) return;
        if (e instanceof HttpError && e.status === 401) login(null);
        else set({ path, error: message(e) });
      });
    return () => {
      live = false;
    };
  }, [path, epoch, login]);
  return {
    ...(state.path === path ? state : {}),
    reload: () => tick((n) => n + 1),
  };
}
export function Wait({
  error,
  reload,
}: {
  error?: string;
  reload?: () => void;
}) {
  const { p } = useApp();
  return (
    <View
      style={{
        padding: 26,
        gap: 14,
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      {error ? (
        <>
          <Sub center>{error}</Sub>
          {reload && <B title="Thử lại" icon="refresh-ccw" on={reload} />}
        </>
      ) : (
        <ActivityIndicator color={p.accent} size="large" />
      )}
    </View>
  );
}
let current: ReturnType<typeof createAudioPlayer> | undefined;
export function silence() {
  current?.remove();
  current = undefined;
  void Speech.stop();
}
export function listen(text: string, rate = 0.9) {
  silence();
  const asset = clips[clipId(text)];
  if (!asset) {
    Speech.speak(text, {
      language: "zh-CN",
      rate,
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
    player.setPlaybackRate(rate);
    player.play();
  } catch {
    Alert.alert("Không phát được mẫu âm thanh.");
  }
}
export function Ear({ text }: { text: string }) {
  const { settings } = useApp();
  return (
    <Bubble
      label={"Nghe " + text}
      icon="volume-2"
      kind={1}
      on={() => listen(text, settings?.audioRate)}
    />
  );
}
export function Hanzi({
  text,
  py,
  size = 50,
}: {
  text: string;
  py?: string;
  size?: number;
}) {
  const { p } = useApp();
  const [flipped, set] = useState(false);
  const angle = useRef(new Animated.Value(0)).current;
  function flip() {
    Animated.timing(angle, {
      toValue: 1,
      duration: 145,
      useNativeDriver: true,
    }).start(() => {
      set((x) => !x);
      angle.setValue(-1);
      Animated.timing(angle, {
        toValue: 0,
        duration: 145,
        useNativeDriver: true,
      }).start();
    });
  }
  const face = (
    <Animated.View
      style={{
        transform: [
          { perspective: 700 },
          {
            rotateY: angle.interpolate({
              inputRange: [-1, 1],
              outputRange: ["-90deg", "90deg"],
            }),
          },
        ],
        minHeight: size * 1.5,
        justifyContent: "center",
      }}
    >
      <T
        center
        bold
        size={flipped ? Math.min(34, size) : size}
        color={flipped ? p.accent : p.ink}
      >
        {flipped ? py : text}
      </T>
    </Animated.View>
  );
  return py ? (
    <Tap onPress={flip}>
      {face}
      <Sub center>
        {flipped ? "Chạm để xem chữ Hán" : "Chạm để lật sang Pinyin"}
      </Sub>
    </Tap>
  ) : (
    face
  );
}
