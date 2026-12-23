import React, { useEffect, useRef, useState } from "react";
import { Alert, Linking, PermissionsAndroid, Platform } from "react-native";
import { WebView } from "react-native-webview";
import { host, session } from "../services/api";
import { isSameOriginUrl, safePath } from "../links";
import { useApp } from "../state/app-context";
import { Wait } from "../components/ui";

const MIC_PATHS = [
  "/practice/speaking",
  "/memory/",
  "/review",
  "/notebook",
  "/session/",
];

export function WebScreen() {
  const { route, leaveWeb, login, refresh, registerWebBack } = useApp();
  const [failed, fail] = useState(false);
  const [retry, tick] = useState(0);
  const webRef = useRef<WebView>(null);
  const canGoBackRef = useRef(false);
  const path = route.id || "/dashboard";

  useEffect(() => {
    registerWebBack(() => {
      if (canGoBackRef.current && webRef.current) {
        webRef.current.goBack();
        return true;
      }
      return false;
    });
    return () => registerWebBack(null);
  }, [registerWebBack]);

  // Proactively request Android microphone permission for speaking/pronunciation screens.
  useEffect(() => {
    if (
      Platform.OS !== "android" ||
      !MIC_PATHS.some((prefix) => path.startsWith(prefix))
    ) {
      return;
    }
    void PermissionsAndroid.check(
      PermissionsAndroid.PERMISSIONS.RECORD_AUDIO,
    ).then((granted) => {
      if (!granted) {
        void PermissionsAndroid.request(
          PermissionsAndroid.PERMISSIONS.RECORD_AUDIO,
          {
            title: "Quyền micro cho luyện nói",
            message:
              "KineHSK dùng micro ngay trên thiết bị để luyện nói và chấm phát âm, không tải tệp ghi âm lên máy chủ.",
            buttonPositive: "Cho phép",
            buttonNegative: "Để sau",
          },
        );
      }
    });
  }, [path]);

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
      ref={webRef}
      key={retry}
      source={{ uri: host + path }}
      originWhitelist={["https://*", "http://*"]}
      sharedCookiesEnabled
      thirdPartyCookiesEnabled={false}
      mixedContentMode="never"
      allowFileAccess={false}
      setSupportMultipleWindows={false}
      javaScriptEnabled
      domStorageEnabled
      allowsInlineMediaPlayback
      mediaPlaybackRequiresUserAction={false}
      mediaCapturePermissionGrantType="grantIfSameHostElseDeny"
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
        if (isSameOriginUrl(r.url, host)) return true;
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
        canGoBackRef.current = Boolean(s.canGoBack);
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
                leaveWeb();
                void refresh();
              }
            })
            .catch(() => {});
      }}
    />
  );
}
