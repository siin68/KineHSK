import icon_png from "./generated/icon.png";
import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  AppState,
  Alert,
  BackHandler,
  Image,
  KeyboardAvoidingView,
  Linking,
  Platform,
  StatusBar,
  View,
  useColorScheme,
  ActivityIndicator,
} from "react-native";
import { SafeAreaProvider, SafeAreaView } from "react-native-safe-area-context";
import Icon from "@expo/vector-icons/Feather";
import { api, finishConnect, session, message, HttpError } from "./src/api";
import { type User, type Stats, type Settings, type Route } from "./src/model";
import {
  Context,
  light,
  dark,
  Tap,
  T,
  Row,
  Bubble,
  silence,
  type Glyph,
  useApp,
} from "./src/ui";
import { Auth, Profile, StudyGoals, Web } from "./src/account";
import { Home, Road, Practice, Progress } from "./src/home";
import { Learn, Dictionary, Books, Review } from "./src/study";
import { Quiz, Exams } from "./src/quiz";
import { Game } from "./src/game";
const home: Route = { page: "home" };
const names: Record<Route["page"], string> = {
  home: "KineHSK",
  road: "Lộ trình",
  lesson: "Bài học",
  practice: "Thực hành",
  search: "Tra từ",
  review: "Ôn tập",
  game: "Thắp đèn Pinyin",
  profile: "Cá nhân",
  quiz: "Làm bài",
  books: "Sổ tay",
  progress: "Tiến độ",
  web: "Phòng học",
  goals: "Kế hoạch học",
  exams: "Kiểm tra",
  audio: "Luyện nghe",
};
const tabs: [Route["page"], string, Glyph][] = [
  ["home", "Hôm nay", "home"],
  ["road", "Lộ trình", "map"],
  ["search", "Tra từ", "search"],
  ["practice", "Luyện tập", "headphones"],
  ["profile", "Cá nhân", "user"],
];
const screens = {
  home: Home,
  road: Road,
  lesson: Learn,
  practice: Practice,
  search: Dictionary,
  review: Review,
  game: Game,
  profile: Profile,
  quiz: Quiz,
  books: Books,
  progress: Progress,
  web: Web,
  goals: StudyGoals,
  exams: Exams,
  audio: Practice,
};
function Layout({ start }: { start: boolean }) {
  const { p, user, offline, route, back, go, error, setError, theme, busy } =
    useApp();
  const Screen = screens[route.page];
  const tab = tabs.some((t) => t[0] === route.page);
  const signed = user || offline;
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: p.bg }}>
      <StatusBar barStyle={p.dark ? "light-content" : "dark-content"} />
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        {signed && (
          <Row style={{ paddingHorizontal: 18, paddingVertical: 8 }}>
            {tab ? (
              <Tap onPress={() => go(home, true)} label="Về hôm nay">
                <Image source={icon_png} style={{ width: 37, height: 37 }} />
              </Tap>
            ) : (
              <Bubble icon="arrow-left" kind={3} label="Trở lại" on={back} />
            )}
            <View style={{ flex: 1 }}>
              {route.page === "home" ? (
                <T bold size={22}>
                  Kine
                  <T bold size={22} color={p.accent}>
                    HSK
                  </T>
                </T>
              ) : (
                <T bold size={19} lines={1}>
                  {route.page === "web"
                    ? route.arg || names.web
                    : names[route.page]}
                </T>
              )}
              {offline && (
                <T color={p.muted} size={12}>
                  Học ngoại tuyến
                </T>
              )}
            </View>
            {busy ? (
              <ActivityIndicator color={p.accent} />
            ) : tab && user ? (
              <Bubble
                label="Mở sổ tay"
                icon="bookmark"
                kind={3}
                on={() => go({ page: "books" })}
              />
            ) : null}
            <Bubble
              label="Đổi giao diện"
              icon={p.dark ? "sun" : "moon"}
              kind={3}
              on={theme}
            />
          </Row>
        )}
        {error ? (
          <Tap onPress={() => setError("")}>
            <View style={{ padding: 13, backgroundColor: p.wash }}>
              <T size={14} color={p.accent}>
                {error} ×
              </T>
            </View>
          </Tap>
        ) : null}
        {start ? (
          <View style={{ flex: 1, justifyContent: "center", gap: 12 }}>
            <ActivityIndicator color={p.accent} />
            <T center>Đang mở KineHSK…</T>
          </View>
        ) : !signed ? (
          <Auth />
        ) : (
          <Screen key={route.page + "-" + route.id + "-" + route.arg} />
        )}
        {signed && tab && (
          <Row
            style={{
              paddingTop: 9,
              paddingBottom: 6,
              borderTopColor: p.line,
              borderTopWidth: 1,
              backgroundColor: p.paper,
              gap: 1,
            }}
          >
            {tabs.map(([page, title, icon]) => {
              const selected = route.page === page;
              const color = selected ? p.accent : p.muted;
              return (
                <Tap
                  key={page}
                  style={{ flex: 1 }}
                  onPress={() => go({ page }, true)}
                >
                  <View style={{ alignItems: "center", gap: 3 }}>
                    <View
                      style={{
                        width: 51,
                        height: 31,
                        alignItems: "center",
                        justifyContent: "center",
                        borderRadius: 20,
                        backgroundColor: selected ? p.wash : "transparent",
                      }}
                    >
                      <Icon size={20} name={icon} color={color} />
                    </View>
                    <T size={11} bold={selected} color={color}>
                      {title}
                    </T>
                  </View>
                </Tap>
              );
            })}
          </Row>
        )}
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
export default function App() {
  const os = useColorScheme();
  const [user, setUser] = useState<User | null>(null),
    [offline, setOffline] = useState(false),
    [start, setStart] = useState(true),
    [stats, setStats] = useState<Stats>(),
    [saved, setSaved] = useState<string[]>([]),
    [settings, setSettings] = useState<Settings>(),
    [stack, push] = useState<Route[]>([home]),
    [error, setError] = useState(""),
    [busy, mark] = useState(false),
    [night, override] = useState<boolean>();
  const lock = useRef(false),
    generation = useRef(0);
  const p =
    (night ??
    (settings?.theme && settings.theme !== "system"
      ? settings.theme === "dark"
      : os === "dark"))
      ? dark
      : light;
  const route = stack[stack.length - 1];
  const login = useCallback((u: User | null, local = false) => {
    generation.current++;
    setUser(u);
    setStart(false);
    setOffline(local);
    setSettings(undefined);
    setStats(undefined);
    setSaved([]);
    setError("");
    push([home]);
    silence();
  }, []);
  const refresh = useCallback(async () => {
    if (!user) return;
    const id = ++generation.current;
    try {
      const who = await session();
      if (generation.current !== id) return;
      if (!who || who.id !== user.id) {
        login(null);
        setError("Phiên đã thay đổi. Vui lòng đăng nhập lại.");
        return;
      }
      const [s, list, prefs] = await Promise.all([
        api<Stats>("me/dashboard"),
        api<string[]>("me/saved-words"),
        api<Settings>("me/settings", {}, "PATCH"),
      ]);
      if (generation.current === id) {
        setStats(s);
        setSaved(list);
        setSettings(prefs);
        setError("");
      }
    } catch (e) {
      if (generation.current !== id) return;
      if (e instanceof HttpError && e.status === 401) login(null);
      setError(message(e));
    }
  }, [user, login]);
  useEffect(() => {
    let live = true;
    void (async () => {
      try {
        const uri = await Linking.getInitialURL();
        const active = await session();
        if (!live) return;
        login(active ?? (uri ? await finishConnect(uri) : null) ?? null);
      } catch (e) {
        if (live) {
          setError(message(e));
          setStart(false);
        }
      }
    })();
    return () => {
      live = false;
    };
  }, [login]);
  useEffect(() => {
    void refresh();
    const sub = AppState.addEventListener("change", (s) => {
      if (s === "active") {
        if (!lock.current) void refresh();
      } else silence();
    });
    return () => sub.remove();
  }, [refresh]);
  const go = (r: Route, reset = false) => {
    silence();
    setError("");
    push((prev) => (reset ? [r] : [...prev.slice(-12), r]));
  };
  const back = () => {
    silence();
    setError("");
    push((s) => (s.length > 1 ? s.slice(0, -1) : [home]));
    if (["web", "goals", "game", "quiz", "review"].includes(route.page))
      void refresh();
  };
  useEffect(() => {
    const sub = BackHandler.addEventListener("hardwareBackPress", () => {
      if (stack.length < 2 && route.page === "home") return false;
      back();
      return true;
    });
    return () => sub.remove();
  });
  const run = async (fn: () => Promise<void>) => {
    if (lock.current) return;
    lock.current = true;
    mark(true);
    setError("");
    try {
      await fn();
    } catch (e) {
      if (e instanceof HttpError && e.status === 401 && user) login(null);
      setError(message(e));
    } finally {
      mark(false);
      lock.current = false;
    }
  };
  const favorite = async (id: string) => {
    const has = saved.includes(id);
    const update = async (confirm = false) => {
      await api(
        "me/saved-words/" + encodeURIComponent(id),
        has ? { confirm } : {},
        has ? "DELETE" : "POST",
      );
      setSaved((prev) =>
        has ? prev.filter((x) => x !== id) : [...new Set([...prev, id])],
      );
    };
    await run(async () => {
      try {
        await update();
      } catch (e) {
        if (has && e instanceof HttpError && e.status === 409)
          Alert.alert("Bỏ yêu thích?", message(e), [
            { text: "Hủy" },
            {
              text: "Bỏ thích",
              style: "destructive",
              onPress: () => void run(() => update(true)),
            },
          ]);
        else throw e;
      }
    });
  };
  return (
    <SafeAreaProvider>
      <Context.Provider
        value={{
          p,
          user,
          stats,
          settings,
          saved,
          offline,
          route,
          go,
          back,
          refresh,
          login,
          theme: () => {
            const next = !p.dark;
            override(next);
            if (user)
              void run(async () => {
                const updated = await api<Settings>(
                  "me/settings",
                  { theme: next ? "dark" : "light" },
                  "PATCH",
                );
                setSettings(updated);
                override(undefined);
              });
          },
          favorite,
          busy,
          run,
          error,
          setError,
        }}
      >
        <Layout start={start} />
      </Context.Provider>
    </SafeAreaProvider>
  );
}
