import appConfig from "../../app.json";
import React, { useState } from "react";
import { Alert, Linking, Platform, View } from "react-native";
import { host, logout, message, session } from "../services/api";
import { tracks } from "../types/model";
import { useApp } from "../state/app-context";
import { ProgressBody } from "./ProgressScreen";
import {
  B,
  Bubble,
  Card,
  Chips,
  Item,
  Page,
  Row,
  Sub,
  T,
} from "../components/ui";

export function ProfileScreen() {
  const {
    p,
    user,
    settings,
    latestRelease,
    checkUpdate,
    go,
    login,
    run,
    theme,
    offline,
  } = useApp();
  const [section, setSection] = useState<"Tiến độ" | "Cài đặt">(
    offline ? "Cài đặt" : "Tiến độ",
  );
  const [checkingUpdate, setCheckingUpdate] = useState(false);
  const [updateNote, setUpdateNote] = useState("");
  const osLabel = Platform.OS === "ios" ? "iOS" : "Android";
  const currentCode = appConfig.expo.android.versionCode;
  const hasUpdate =
    Platform.OS === "android" &&
    latestRelease !== null &&
    latestRelease.versionCode > currentCode;

  async function onCheckUpdate() {
    if (checkingUpdate) return;
    setCheckingUpdate(true);
    setUpdateNote("Đang kiểm tra bản mới…");
    try {
      const latest = await checkUpdate();
      if (!latest) {
        setUpdateNote("Chưa có thông tin bản phát hành mới.");
      } else if (latest.versionCode > currentCode) {
        setUpdateNote(
          `Đã có v${latest.version} — chạm nút phía trên để tải ngay.`,
        );
      } else {
        setUpdateNote(
          `Bạn đang dùng bản mới nhất (v${appConfig.expo.version}).`,
        );
      }
    } catch (e) {
      setUpdateNote(message(e));
    } finally {
      setCheckingUpdate(false);
    }
  }

  return (
    <Page refresh={!offline}>
      {hasUpdate && latestRelease && (
        <Card style={{ backgroundColor: p.mint, borderColor: p.jade }}>
          <Row>
            <Bubble icon="download" kind={1} />
            <View style={{ flex: 1 }}>
              <T bold color={p.jade}>
                Có bản mới v{latestRelease.version}
              </T>
              <Sub>
                Đang dùng v{appConfig.expo.version}. Cài đè giữ nguyên tiến độ
                và đăng nhập.
              </Sub>
            </View>
          </Row>
          <Row>
            <B
              flex={1}
              title={`Tải APK v${latestRelease.version}`}
              icon="download"
              kind="jade"
              on={() =>
                void Linking.openURL(host + "/downloads/KineHSK-Mobile.apk")
              }
            />
            <B
              title="Trang tải"
              icon="external-link"
              kind="outline"
              on={() => void Linking.openURL(host + "/android")}
            />
          </Row>
        </Card>
      )}

      {!offline && (
        <Chips
          items={["Tiến độ", "Cài đặt"]}
          active={section}
          on={(val) => setSection(val as "Tiến độ" | "Cài đặt")}
        />
      )}

      {!offline && section === "Tiến độ" ? (
        <ProgressBody />
      ) : (
        <>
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
                title="Kế hoạch học"
                icon="target"
                kind={1}
                sub={
                  settings
                    ? settings.dailyGoalMinutes +
                      " phút mỗi ngày · " +
                      (tracks[settings.track] || settings.track)
                    : "Mục tiêu và lộ trình"
                }
                on={() => go({ page: "goals" })}
              />
              <Item
                title="Cài đặt tài khoản & giọng đọc"
                icon="settings"
                kind={2}
                sub="Giọng đọc, dữ liệu, xuất/nhập và quyền riêng tư"
                on={() => go({ page: "web", id: "/settings", arg: "Cài đặt" })}
              />
            </>
          )}
          <Item
            title={p.dark ? "Dùng giao diện sáng" : "Dùng giao diện tối"}
            icon={p.dark ? "sun" : "moon"}
            on={theme}
          />
          {Platform.OS === "android" && (
            <Item
              title={checkingUpdate ? "Đang kiểm tra…" : "Kiểm tra cập nhật"}
              icon="refresh-cw"
              kind={1}
              sub={
                updateNote ||
                (hasUpdate && latestRelease
                  ? `Có bản mới v${latestRelease.version} (hiện tại v${appConfig.expo.version})`
                  : `Đang dùng v${appConfig.expo.version} · Chạm để kiểm tra bản mới`)
              }
              on={() => void onCheckUpdate()}
            />
          )}
          <Item
            title="Nguồn và giấy phép"
            icon="book-open"
            kind={1}
            on={() =>
              go({ page: "web", id: "/sources", arg: "Nguồn học liệu" })
            }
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
          <Sub center>
            KineHSK Mobile {appConfig.expo.version} · {osLabel}
          </Sub>
        </>
      )}
    </Page>
  );
}
