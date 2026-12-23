import songLiImg from "../../generated/song-li.webp";
import iconPng from "../../generated/icon.png";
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
import { api, browserLogin, host, login as signIn } from "../services/api";
import { useApp } from "../state/app-context";
import {
  B,
  Bubble,
  Card,
  Field,
  Head,
  Page,
  Row,
  Sub,
  T,
  Tap,
} from "../components/ui";

function Selectable({ value }: { value: string }) {
  return (
    <Text selectable style={{ color: useApp().p.ink, fontSize: 19 }}>
      {value}
    </Text>
  );
}

export function AuthScreen() {
  const { p, login, theme, run, busy } = useApp();
  const [mode, change] = useState<"login" | "register" | "recovery">("login");
  const [email, emailTo] = useState("");
  const [password, passTo] = useState("");
  const [name, nameTo] = useState("");
  const [code, codeTo] = useState("");
  const [receipt, save] = useState("");
  const [visible, show] = useState(false);

  const creating = mode === "register";
  const recover = mode === "recovery";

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
        source={songLiImg}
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
            <Image source={iconPng} style={{ height: 40, width: 40 }} />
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
