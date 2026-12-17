import song_li_png from "../generated/song-li.png";
import icon_png from "../generated/icon.png";
import React, { useState } from "react";
import {
  Alert,
  Image,
  ImageBackground,
  Linking,
  Text,
  View,
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { WebView } from "react-native-webview";
import {
  api,
  browserLogin,
  host,
  login as signIn,
  logout,
  session,
} from "./api";
import { safePath, tracks } from "./model";
import {
  B,
  Bubble,
  Card,
  Chips,
  Field,
  Head,
  Item,
  Page,
  Row,
  Sub,
  T,
  Tap,
  Wait,
  useApp,
} from "./ui";

export function Auth() {
  const { p, login, theme, run, busy } = useApp();
  const [mode, change] = useState<"login" | "register" | "recovery">("login");
  const [email, emailTo] = useState(""),
    [password, passTo] = useState(""),
    [name, nameTo] = useState(""),
    [code, codeTo] = useState(""),
    [receipt, save] = useState(""),
    [visible, show] = useState(false);
  const creating = mode === "register",
    recover = mode === "recovery";
  const submit = () =>
    run(async () => {
      if (!receipt && mode !== "login") {
        const { code: newCode } = await api<{ code: string }>(
          mode,
          creating
            ? { name, email: email.trim(), password }
            : { email: email.trim(), password, code },
        );
        save(newCode);
        return;
      }
      login(await signIn({ email: email.trim(), password }));
    });
  return (
    <Page style={{ padding: 0, paddingTop: 0, gap: 0 }}>
      <ImageBackground
        source={song_li_png}
        style={{ height: 212, justifyContent: "space-between", padding: 22 }}
      >
        <LinearGradient
          colors={["#FFF4DEDE", "#FFF4DE00"]}
          start={{ x: 0, y: 0 }}
          end={{ x: 0.87, y: 0.3 }}
          style={{ position: "absolute", inset: 0 }}
        />
        <Row style={{ justifyContent: "space-between" }}>
          <Row>
            <Image source={icon_png} style={{ height: 40, width: 40 }} />
            <T size={23} color="#192F31" bold>
              Kine
              <T size={23} bold color="#BE3825">
                HSK
              </T>
            </T>
          </Row>
          <Bubble
            icon={p.dark ? "sun" : "moon"}
            label="Đổi giao diện"
            kind={3}
            on={theme}
          />
        </Row>
        <View style={{ paddingBottom: 23 }}>
          <T size={36} color="#153B38" bold>
            你好！
          </T>
          <T color="#25413B" bold>
            Mỗi ngày một chút.
          </T>
        </View>
      </ImageBackground>
      <View
        style={{
          backgroundColor: p.bg,
          marginTop: -22,
          borderTopLeftRadius: 28,
          borderTopRightRadius: 28,
          paddingHorizontal: 23,
          paddingTop: 24,
          gap: 13,
        }}
      >
        {receipt ? (
          <Card>
            <Head>Lưu mã khôi phục</Head>
            <Sub>
              Giữ mã này ở nơi riêng tư để có thể đặt lại mật khẩu. Bạn chỉ xem
              được mã một lần.
            </Sub>
            <Row>
              <View style={{ flex: 1 }}>
                <Selectable value={receipt} />
              </View>
            </Row>
            <B title="Tôi đã lưu mã, tiếp tục" on={submit} />
          </Card>
        ) : (
          <>
            <T size={26} bold>
              {creating
                ? "Tạo tài khoản"
                : recover
                  ? "Đặt lại mật khẩu"
                  : "Chào mừng trở lại"}
            </T>
            {!creating && !recover && (
              <>
                <Sub>Đăng nhập để học tiếp từ lần gần nhất.</Sub>
                <B
                  kind="outline"
                  title="Tiếp tục với Google"
                  icon="globe"
                  disabled={busy}
                  on={() =>
                    run(async () => {
                      const u = await browserLogin();
                      if (u === null)
                        Alert.alert(
                          "Cần cập nhật website",
                          "Máy chủ chưa hỗ trợ kết nối Google với app. Bạn có thể học bằng Google trong trình duyệt hoặc đăng nhập bằng email đã có mật khẩu.",
                          [
                            { text: "Đóng" },
                            {
                              text: "Mở website",
                              onPress: () =>
                                void Linking.openURL(host + "/login"),
                            },
                          ],
                        );
                      else if (u) login(u);
                    })
                  }
                />
                <Row>
                  <View
                    style={{ height: 1, backgroundColor: p.line, flex: 1 }}
                  />
                  <Sub>hoặc bằng email</Sub>
                  <View
                    style={{ height: 1, backgroundColor: p.line, flex: 1 }}
                  />
                </Row>
              </>
            )}
            {creating && (
              <Field
                value={name}
                onChangeText={nameTo}
                placeholder="Tên của bạn"
                maxLength={64}
              />
            )}
            <Field
              value={email}
              onChangeText={emailTo}
              placeholder="Email"
              keyboardType="email-address"
              autoComplete="email"
            />
            {recover && (
              <Field
                value={code}
                onChangeText={codeTo}
                placeholder="Mã khôi phục"
              />
            )}
            <View style={{ position: "relative" }}>
              <Field
                style={{ paddingRight: 59 }}
                value={password}
                onChangeText={passTo}
                placeholder={recover ? "Mật khẩu mới" : "Mật khẩu"}
                onSubmitEditing={submit}
                secureTextEntry={!visible}
                autoComplete={creating ? "new-password" : "password"}
              />
              <View style={{ position: "absolute", right: 5, top: 4 }}>
                <Bubble
                  icon={visible ? "eye-off" : "eye"}
                  kind={3}
                  label="Ẩn hoặc hiện mật khẩu"
                  on={() => show(!visible)}
                />
              </View>
            </View>
            {mode !== "login" ? (
              <Sub>Dùng mật khẩu từ 10 đến 128 ký tự.</Sub>
            ) : (
              <Tap
                style={{ alignSelf: "flex-end" }}
                onPress={() => change("recovery")}
              >
                <T size={14} color={p.accent} bold>
                  Quên mật khẩu?
                </T>
              </Tap>
            )}
            <B
              title={
                busy
                  ? "Đang kết nối…"
                  : creating
                    ? "Đăng ký"
                    : recover
                      ? "Đặt lại mật khẩu"
                      : "Đăng nhập"
              }
              icon="arrow-right"
              disabled={busy}
              on={submit}
            />
            {mode === "login" ? (
              <>
                <B
                  title="Học thử với tư cách khách"
                  kind="jade"
                  icon="play"
                  disabled={busy}
                  on={() =>
                    run(async () => login(await signIn({ guest: "true" })))
                  }
                />
                <Row style={{ justifyContent: "space-between" }}>
                  <B
                    title="Tạo tài khoản"
                    kind="ghost"
                    on={() => change("register")}
                  />
                  <B
                    title="Học ngoại tuyến"
                    kind="ghost"
                    on={() => login(null, true)}
                  />
                </Row>
              </>
            ) : (
              <B
                title="Quay lại đăng nhập"
                kind="ghost"
                on={() => change("login")}
              />
            )}
          </>
        )}
      </View>
    </Page>
  );
}
function Selectable({ value }: { value: string }) {
  return (
    <Text selectable style={{ color: useApp().p.ink, fontSize: 19 }}>
      {value}
    </Text>
  );
}
export function Profile() {
  const { p, user, settings, go, login, run, theme, offline } = useApp();
  return (
    <Page refresh={!offline}>
      <Card>
        <Row>
          <Bubble icon="user" kind={1} />
          <View style={{ flex: 1 }}>
            <T bold size={21}>
              {offline ? "Học ngoại tuyến" : user?.name || "Người học"}
            </T>
            <Sub>
              {user?.email ||
                (offline
                  ? "Chưa đồng bộ tài khoản"
                  : "Phiên khách trên thiết bị này")}
            </Sub>
          </View>
        </Row>
        {!offline && !user?.email && (
          <B
            title="Tạo tài khoản giữ tiến độ"
            on={() => go({ page: "web", id: "/register", arg: "Đăng ký" })}
          />
        )}
      </Card>
      {user && (
        <>
          <Item
            title="Tiến độ của tôi"
            sub="Hoạt động, kỹ năng và kết quả"
            icon="bar-chart-2"
            on={() => go({ page: "progress" })}
          />
          <Item
            title="Kế hoạch học"
            icon="target"
            kind={1}
            sub={
              settings
                ? settings.dailyGoalMinutes +
                  " phút mỗi ngày · " +
                  tracks[settings.track]
                : "Mục tiêu và lộ trình"
            }
            on={() => go({ page: "goals" })}
          />
          <Item
            title="Phòng học đầy đủ"
            sub="Nội dung mở rộng và công cụ trên web"
            icon="grid"
            kind={1}
            on={() => go({ page: "web", id: "/dashboard", arg: "Phòng học" })}
          />
          <Item
            title="Cài đặt tài khoản"
            icon="settings"
            kind={2}
            sub="Giọng đọc, dữ liệu và quyền riêng tư"
            on={() => go({ page: "web", id: "/settings", arg: "Cài đặt" })}
          />
        </>
      )}
      <Item
        title={p.dark ? "Dùng giao diện sáng" : "Dùng giao diện tối"}
        icon={p.dark ? "sun" : "moon"}
        on={theme}
      />
      <Item
        title="Nguồn và giấy phép"
        icon="book-open"
        kind={1}
        on={() => go({ page: "web", id: "/sources", arg: "Nguồn học liệu" })}
      />
      <B
        title={offline ? "Về đăng nhập" : "Đăng xuất"}
        kind="outline"
        icon="log-out"
        on={() => {
          if (offline) {
            login(null);
            void session()
              .then((u) => login(u))
              .catch(() => {});
            return;
          }
          Alert.alert(
            "Đăng xuất?",
            user?.email
              ? "Bạn có thể đăng nhập lại để học tiếp."
              : "Tiến độ khách không thể mở lại nếu bạn chưa tạo tài khoản.",
            [
              { text: "Hủy" },
              {
                text: "Đăng xuất",
                onPress: () =>
                  run(async () => {
                    await logout();
                    login(null);
                  }),
              },
            ],
          );
        }}
      />
      <Sub center>KineHSK Mobile 1.0 · Android</Sub>
    </Page>
  );
}
export function StudyGoals() {
  const { settings: s, run, refresh, back, p, go } = useApp();
  const [goals, set] = useState(s?.goals || ["Giao tiếp"]),
    [goal, minutes] = useState(s?.dailyGoalMinutes || 15),
    [track, choose] = useState(s?.track || "daily"),
    [rate, speed] = useState(s?.audioRate || 0.9);
  return (
    <Page>
      <Head>Bạn học tiếng Trung để…</Head>
      <Sub>Chọn một hoặc nhiều mục tiêu. Bạn luôn có thể thay đổi sau.</Sub>
      <Row wrap>
        {["Giao tiếp", "Thi HSK", "Đi làm", "Nhà máy"].map((x) => (
          <B
            title={x}
            key={x}
            kind={goals.includes(x) ? "jade" : "outline"}
            icon={goals.includes(x) ? "check-circle" : "circle"}
            on={() =>
              set(
                goals.includes(x)
                  ? goals.filter((y) => y !== x)
                  : [...goals, x],
              )
            }
          />
        ))}
      </Row>
      <Head>Thời gian mỗi ngày</Head>
      <Chips
        items={[10, 15, 30, 45].map((x) => x + " phút")}
        active={goal + " phút"}
        on={(x) => minutes(parseInt(x))}
      />
      <Head>Nội dung ưu tiên</Head>
      <Sub>Nghe phát âm và nhận diện chữ Hán ngay trong từng bài.</Sub>
      <Row wrap>
        {Object.entries(tracks)
          .slice(0, 4)
          .map(([k, x]) => (
            <B
              key={k}
              title={x}
              kind={track === k ? "soft" : "outline"}
              on={() => choose(k)}
            />
          ))}
      </Row>
      <Head>Tốc độ nghe mẫu</Head>
      <Chips
        items={["0.7", "0.8", "0.9", "1", "1.1", "1.2"]}
        active={String(rate)}
        on={(x) => speed(+x)}
      />
      <B
        title="Lưu kế hoạch"
        icon="check"
        disabled={!goals.length}
        on={() =>
          run(async () => {
            await api(
              "me/settings",
              {
                goals,
                dailyGoalMinutes: goal,
                track,
                audioRate: rate,
                onboarding: 4,
              },
              "PATCH",
            );
            await refresh();
            back();
          })
        }
      />
      <Tap
        onPress={() => go({ page: "web", id: "/onboarding", arg: "Thiết lập" })}
      >
        <T center color={p.accent} bold>
          Thiết lập và đánh giá đầu vào đầy đủ
        </T>
      </Tap>
    </Page>
  );
}
export function Web() {
  const { route, back, login, refresh } = useApp();
  const [failed, fail] = useState(false),
    [retry, tick] = useState(0);
  const path = route.id || "/dashboard";
  if (failed || !safePath(path))
    return (
      <Wait
        error="Không mở được nội dung. Hãy kiểm tra mạng."
        reload={() => {
          tick((x) => x + 1);
          fail(false);
        }}
      />
    );
  return (
    <WebView
      key={retry}
      source={{ uri: host + path }}
      originWhitelist={["https://*", "http://*"]}
      sharedCookiesEnabled
      thirdPartyCookiesEnabled={false}
      mixedContentMode="never"
      allowFileAccess={false}
      setSupportMultipleWindows={false}
      startInLoadingState
      renderLoading={() => <Wait />}
      onError={() => fail(true)}
      onHttpError={(e) => {
        if (
          e.nativeEvent.url === host + path &&
          e.nativeEvent.statusCode >= 400
        )
          fail(true);
      }}
      onShouldStartLoadWithRequest={(r) => {
        if (r.url.startsWith(host + "/")) return true;
        if (r.url.startsWith("https://accounts.google.com/")) {
          Alert.alert(
            "Đăng nhập Google",
            "Hãy dùng nút Google tại màn hình đăng nhập chính.",
          );
          return false;
        }
        if (r.url.startsWith("https://"))
          Alert.alert("Mở liên kết bên ngoài?", r.url.split("/")[2], [
            { text: "Hủy" },
            { text: "Mở", onPress: () => void Linking.openURL(r.url) },
          ]);
        return false;
      }}
      onNavigationStateChange={(s) => {
        if (s.loading) return;
        if (s.url.startsWith(host + "/login"))
          void session()
            .then((u) => {
              if (!u) login(null);
            })
            .catch(() => {});
        else if (s.url === host + "/dashboard" && path !== "/dashboard")
          void session()
            .then((u) => {
              if (u) login(u);
              else {
                back();
                void refresh();
              }
            })
            .catch(() => {});
      }}
    />
  );
}
