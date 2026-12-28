import appConfig from "./app.json";
import iconPng from "./generated/icon.png";
import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  AppState,
  BackHandler,
  Image,
  KeyboardAvoidingView,
  Linking,
  Platform,
  StatusBar,
  View,
  useColorScheme,
} from "react-native";
import { SafeAreaProvider, SafeAreaView } from "react-native-safe-area-context";
import Icon from "@expo/vector-icons/Feather";
import {
  api,
  finishConnect,
  HttpError,
  loadSettings,
  message,
  mobileInfo,
  session,
} from "./src/services/api";
import { silence } from "./src/services/audio";
import {
  type MobileRelease,
  type Route,
  type Settings,
  type StackPage,
  type Stats,
  type TabPage,
  type User,
} from "./src/types/model";
import { dark, light } from "./src/state/theme";
import { AppContext, useApp } from "./src/state/app-context";
import { Bubble, Row, T, Tap, type Glyph } from "./src/components/ui";
import { AuthScreen } from "./src/screens/AuthScreen";
import { HomeScreen } from "./src/screens/HomeScreen";
import { RoadScreen } from "./src/screens/RoadScreen";
import { DictionaryScreen } from "./src/screens/DictionaryScreen";
import { PracticeScreen } from "./src/screens/PracticeScreen";
import { ProfileScreen } from "./src/screens/ProfileScreen";
import { LessonScreen } from "./src/screens/LessonScreen";
import { ReviewScreen } from "./src/screens/ReviewScreen";
import { NotebookScreen } from "./src/screens/NotebookScreen";
import { QuizScreen } from "./src/screens/QuizScreen";
import { ExamsScreen } from "./src/screens/ExamsScreen";
import { GameScreen } from "./src/screens/GameScreen";
import { ProgressScreen } from "./src/screens/ProgressScreen";
import { StudyGoalsScreen } from "./src/screens/StudyGoalsScreen";
import { WebScreen } from "./src/screens/WebScreen";
import { AdvanceScreen } from "./src/screens/AdvanceScreen";
import { ContrastScreen } from "./src/screens/ContrastScreen";
import { ShadowingScreen } from "./src/screens/ShadowingScreen";
import { FamiliesScreen } from "./src/screens/FamiliesScreen";
import { ReaderScreen } from "./src/screens/ReaderScreen";
import { ReflexScreen } from "./src/screens/ReflexScreen";
import { DialogueScreen } from "./src/screens/DialogueScreen";

const home: Route = { page: "home" };

const names: Record<Route["page"], string> = {
  home: "KineHSK",
  road: "Lộ trình",
  lesson: "Bài học",
  practice: "Ôn & Luyện",
  search: "Tra cứu",
  review: "Ôn tập",
  game: "Thắp đèn Pinyin",
  profile: "Tôi",
  quiz: "Làm bài",
  books: "Sổ tay",
  progress: "Tiến độ",
  web: "Phòng học",
  goals: "Kế hoạch học",
  exams: "Kiểm tra",
  advance: "Học vượt",
  contrast: "Phân biệt âm",
  shadowing: "Nghe rảnh tay",
  families: "Họ chữ bộ thủ",
  reader: "Phòng Đọc",
  reflex: "Phản xạ 5 giây",
  dialogue: "Luyện giao tiếp",
};

const tabs: [TabPage, string, Glyph][] = [
  ["home", "Học", "compass"],
  ["practice", "Ôn & Luyện", "layers"],
  ["search", "Tra cứu", "search"],
  ["profile", "Tôi", "user"],
];

const tabScreens: Record<TabPage, React.ComponentType> = {
  home: HomeScreen,
  practice: PracticeScreen,
  search: DictionaryScreen,
  profile: ProfileScreen,
};

const stackScreens: Record<StackPage, React.ComponentType> = {
  road: RoadScreen,
  lesson: LessonScreen,
  review: ReviewScreen,
  game: GameScreen,
  quiz: QuizScreen,
  books: NotebookScreen,
  progress: ProgressScreen,
  web: WebScreen,
  goals: StudyGoalsScreen,
  exams: ExamsScreen,
  advance: AdvanceScreen,
  contrast: ContrastScreen,
  shadowing: ShadowingScreen,
  families: FamiliesScreen,
  reader: ReaderScreen,
  reflex: ReflexScreen,
  dialogue: DialogueScreen,
};

function isTabPage(page: Route["page"]): page is TabPage {
  return page in tabScreens;
}

function Layout({
  start,
  sessionKey,
  visitedTabs,
}: {
  start: boolean;
  sessionKey: number;
  visitedTabs: TabPage[];
}) {
  const {
    p,
    user,
    stats,
    latestRelease,
    offline,
    route,
    back,
    leaveWeb,
    go,
    error,
    setError,
    theme,
    busy,
  } = useApp();
  const onTab = isTabPage(route.page);
  const signed = user || offline;
  const hasUpdate =
    Platform.OS === "android" &&
    latestRelease !== null &&
    latestRelease.versionCode > appConfig.expo.android.versionCode;
  const StackScreen = onTab ? null : stackScreens[route.page as StackPage];

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: p.bg }}>
      <StatusBar barStyle={p.dark ? "light-content" : "dark-content"} />
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        {signed && (
          <Row style={{ paddingHorizontal: 18, paddingVertical: 8 }}>
            {onTab ? (
              <Tap onPress={() => go(home, true)} label="Về hôm nay">
                <Image source={iconPng} style={{ width: 37, height: 37 }} />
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
            {route.page === "web" ? (
              <Bubble icon="x" kind={3} label="Đóng trang web" on={leaveWeb} />
            ) : busy ? (
              <ActivityIndicator color={p.accent} />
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
          <AuthScreen />
        ) : (
          <View key={sessionKey} style={{ flex: 1 }}>
            {/* Keep visited primary tabs mounted to preserve search inputs and scroll state. */}
            {visitedTabs.map((tabPage) => {
              const TabComponent = tabScreens[tabPage];
              const active = onTab && route.page === tabPage;
              return (
                <View
                  key={tabPage}
                  style={{ flex: 1, display: active ? "flex" : "none" }}
                >
                  <TabComponent />
                </View>
              );
            })}
            {StackScreen && (
              <View style={{ flex: 1 }}>
                <StackScreen
                  key={
                    route.page +
                    "-" +
                    (route.id || "") +
                    "-" +
                    (route.arg || "")
                  }
                />
              </View>
            )}
          </View>
        )}
        {signed && onTab && (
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
              const dueCount = page === "practice" ? stats?.due || 0 : 0;
              const showUpdateDot = page === "profile" && hasUpdate;
              return (
                <Tap
                  key={page}
                  style={{ flex: 1 }}
                  onPress={() => go({ page }, true)}
                >
                  <View style={{ alignItems: "center", gap: 3 }}>
                    <View
                      style={{
                        width: 56,
                        height: 32,
                        alignItems: "center",
                        justifyContent: "center",
                        borderRadius: 20,
                        backgroundColor: selected ? p.wash : "transparent",
                      }}
                    >
                      <Icon size={20} name={icon} color={color} />
                      {showUpdateDot && (
                        <View
                          style={{
                            position: "absolute",
                            top: 4,
                            right: 14,
                            width: 9,
                            height: 9,
                            borderRadius: 5,
                            backgroundColor: p.jade,
                            borderWidth: 1.5,
                            borderColor: p.paper,
                          }}
                        />
                      )}
                      {dueCount > 0 && (
                        <View
                          style={{
                            position: "absolute",
                            top: -2,
                            right: 4,
                            minWidth: 18,
                            height: 18,
                            paddingHorizontal: 4,
                            borderRadius: 9,
                            backgroundColor: p.accent,
                            alignItems: "center",
                            justifyContent: "center",
                          }}
                        >
                          <T size={10} bold color="white">
                            {dueCount > 99 ? "99+" : dueCount}
                          </T>
                        </View>
                      )}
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
  const [user, setUser] = useState<User | null>(null);
  const [offline, setOffline] = useState(false);
  const [start, setStart] = useState(true);
  const [stats, setStats] = useState<Stats>();
  const [saved, setSaved] = useState<string[]>([]);
  const [settings, setSettings] = useState<Settings>();
  const [latestRelease, setLatestRelease] = useState<MobileRelease | null>(
    null,
  );
  const [stack, push] = useState<Route[]>([home]);
  const [visitedTabs, setVisitedTabs] = useState<TabPage[]>(["home"]);
  const [sessionKey, bumpSession] = useState(0);
  const [roadTrack, setRoadTrack] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [busy, mark] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [night, override] = useState<boolean>();

  const lock = useRef(false);
  const generation = useRef(0);
  const webBackRef = useRef<(() => boolean) | null>(null);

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
    setRoadTrack(null);
    setError("");
    push([home]);
    setVisitedTabs(["home"]);
    bumpSession((k) => k + 1);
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
        loadSettings(),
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

  const checkUpdate = useCallback(async (): Promise<MobileRelease | null> => {
    const info = await mobileInfo();
    const latest = info?.latest ?? null;
    if (latest) setLatestRelease(latest);
    return latest;
  }, []);

  const pullRefresh = useCallback(async () => {
    if (!user) return;
    setRefreshing(true);
    try {
      await Promise.all([refresh(), checkUpdate().catch(() => null)]);
    } finally {
      setRefreshing(false);
    }
  }, [user, refresh, checkUpdate]);

  // Handle initial deep link and active-session deep links (e.g. Google connect callback).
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

    void mobileInfo()
      .then((info) => {
        if (live && info?.latest) setLatestRelease(info.latest);
      })
      .catch(() => {});

    const urlSub = Linking.addEventListener("url", ({ url }) => {
      void finishConnect(url)
        .then((u) => {
          if (live && u) login(u);
        })
        .catch((e) => {
          if (live) setError(message(e));
        });
    });

    return () => {
      live = false;
      urlSub.remove();
    };
  }, [login]);

  useEffect(() => {
    void refresh();
    const sub = AppState.addEventListener("change", (s) => {
      if (s === "active") {
        if (!lock.current) void refresh();
        void checkUpdate().catch(() => {});
      } else silence();
    });
    return () => sub.remove();
  }, [refresh, checkUpdate]);

  const go = useCallback((r: Route, reset = false) => {
    silence();
    setError("");
    if (isTabPage(r.page)) {
      const targetTab = r.page;
      setVisitedTabs((prev) =>
        prev.includes(targetTab) ? prev : [...prev, targetTab],
      );
    }
    push((prev) => (reset ? [r] : [...prev.slice(-12), r]));
  }, []);

  const leaveWeb = useCallback(() => {
    silence();
    setError("");
    push((s) => (s.length > 1 ? s.slice(0, -1) : [home]));
    void refresh();
  }, [refresh]);

  const back = useCallback(() => {
    if (route.page === "web" && webBackRef.current?.()) {
      return;
    }
    silence();
    setError("");
    push((s) => (s.length > 1 ? s.slice(0, -1) : [home]));
    if (
      ["web", "goals", "game", "quiz", "review", "advance"].includes(route.page)
    )
      void refresh();
  }, [route.page, refresh]);

  const registerWebBack = useCallback((fn: (() => boolean) | null) => {
    webBackRef.current = fn;
  }, []);

  useEffect(() => {
    const sub = BackHandler.addEventListener("hardwareBackPress", () => {
      if (route.page === "web" && webBackRef.current?.()) return true;
      if (stack.length < 2 && route.page === "home") return false;
      back();
      return true;
    });
    return () => sub.remove();
  }, [stack.length, route.page, back]);

  const run = useCallback(
    async (fn: () => Promise<void>) => {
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
    },
    [user, login],
  );

  const favorite = useCallback(
    async (id: string) => {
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
    },
    [saved, run],
  );

  const toggleTheme = useCallback(() => {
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
  }, [p.dark, user, run]);

  return (
    <SafeAreaProvider>
      <AppContext.Provider
        value={{
          p,
          user,
          stats,
          settings,
          latestRelease,
          checkUpdate,
          saved,
          offline,
          route,
          roadTrack,
          selectRoadTrack: setRoadTrack,
          go,
          back,
          leaveWeb,
          registerWebBack,
          refresh,
          pullRefresh,
          refreshing,
          login,
          theme: toggleTheme,
          favorite,
          busy,
          run,
          error,
          setError,
        }}
      >
        <Layout
          start={start}
          sessionKey={sessionKey}
          visitedTabs={visitedTabs}
        />
      </AppContext.Provider>
    </SafeAreaProvider>
  );
}
