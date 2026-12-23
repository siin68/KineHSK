import handwritingBin from "../../generated/handwriting.bin";
import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  ActivityIndicator,
  Modal,
  View,
  useWindowDimensions,
  type GestureResponderEvent,
} from "react-native";
import { Asset } from "expo-asset";
import { File } from "expo-file-system";
import Svg, { Path, Polyline } from "react-native-svg";
import {
  readTemplates,
  recognize,
  type Stroke,
} from "../../generated/handwriting";
import { useApp } from "../state/app-context";
import { B, Card, Row, Sub, T, Tap } from "./ui";

type Templates = ReturnType<typeof readTemplates>;
let cached: Templates | undefined;
let loadingPromise: Promise<Templates> | undefined;

function loadTemplates(): Promise<Templates> {
  if (cached) return Promise.resolve(cached);
  loadingPromise ??= (async () => {
    const asset = Asset.fromModule(handwritingBin);
    await asset.downloadAsync();
    const uri = asset.localUri || asset.uri;
    const bytes = await new File(uri).bytes();
    cached = readTemplates(bytes);
    return cached;
  })().catch((err) => {
    loadingPromise = undefined;
    throw err;
  });
  return loadingPromise;
}

export function InkModal({
  choose,
  close,
}: {
  choose: (char: string) => void;
  close: () => void;
}) {
  const { p } = useApp();
  const { height, width } = useWindowDimensions();
  const wide = width > height;
  const side = Math.min(
    330,
    wide ? width * 0.39 : width - 56,
    wide ? height - 70 : height * 0.44,
  );
  const [templates, setTemplates] = useState<Templates | undefined>(cached);
  const [loadError, setLoadError] = useState(false);
  const [done, commit] = useState<Stroke[]>([]);
  const [active, draw] = useState<Stroke>([]);
  const line = useRef<Stroke>([]);

  useEffect(() => {
    if (templates) return;
    let live = true;
    setLoadError(false);
    void loadTemplates()
      .then((t) => {
        if (live) setTemplates(t);
      })
      .catch(() => {
        if (live) setLoadError(true);
      });
    return () => {
      live = false;
    };
  }, [templates]);

  const hits = useMemo(
    () => (templates && done.length ? recognize(templates, done) : []),
    [templates, done],
  );

  function point(e: GestureResponderEvent) {
    const { locationX: x, locationY: y } = e.nativeEvent;
    const last = line.current[line.current.length - 1];
    if (!last || Math.hypot(last[0] - x, last[1] - y) > 1.5) {
      line.current.push([x, y]);
      draw([...line.current]);
    }
  }

  function clear() {
    commit([]);
    draw([]);
    line.current = [];
  }

  return (
    <Modal transparent animationType="fade" onRequestClose={close}>
      <View
        style={{
          flex: 1,
          justifyContent: "center",
          alignItems: "center",
          backgroundColor: "#05161CCC",
          padding: 10,
        }}
      >
        <Card
          style={{
            width: "100%",
            maxWidth: wide ? 800 : 415,
            flexDirection: wide ? "row" : "column",
            alignItems: "center",
            padding: 14,
          }}
        >
          <View style={{ width: side, gap: 9 }}>
            {!wide && (
              <Row style={{ justifyContent: "space-between" }}>
                <T bold size={18}>
                  Viết một chữ
                </T>
                <B title="Đóng" icon="x" kind="outline" on={close} />
              </Row>
            )}
            <View
              style={{
                width: side,
                height: side,
                alignSelf: "center",
                backgroundColor: p.bg,
                borderColor: p.line,
                borderWidth: 1,
                borderRadius: 18,
                overflow: "hidden",
              }}
              onStartShouldSetResponder={() => true}
              onResponderTerminationRequest={() => false}
              onResponderGrant={(e) => {
                line.current = [];
                point(e);
              }}
              onResponderMove={point}
              onResponderTerminate={() => {
                line.current = [];
                draw([]);
              }}
              onResponderRelease={(e) => {
                point(e);
                const stroke = line.current;
                line.current = [];
                draw([]);
                if (stroke.length)
                  commit((prev) => [...prev, stroke].slice(0, 45));
              }}
            >
              <View pointerEvents="none" style={{ flex: 1 }}>
                <Svg
                  height="100%"
                  width="100%"
                  viewBox="0 0 100 100"
                  style={{ position: "absolute" }}
                >
                  <Path
                    d="M0 0 L100 100 M0 100 L100 0 M0 50 H100 M50 0 V100"
                    stroke={p.line}
                    strokeWidth={0.6}
                    strokeDasharray="2 2"
                  />
                </Svg>
                <Svg height="100%" width="100%">
                  {[...done, active]
                    .filter((s) => s.length)
                    .map((s, i) => (
                      <Polyline
                        key={i}
                        points={s.map((a) => a.join(",")).join(" ")}
                        stroke={p.ink}
                        strokeWidth={6}
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        fill="none"
                      />
                    ))}
                </Svg>
              </View>
            </View>
          </View>
          <View
            style={{
              width: wide ? undefined : "100%",
              flex: wide ? 1 : undefined,
              gap: 10,
            }}
          >
            <Row style={{ justifyContent: "space-between" }}>
              <T bold color={p.jade}>
                {done.length} nét · {hits.length ? "Chọn chữ" : "Vẽ để tìm chữ"}
              </T>
              {wide && <B title="Đóng" icon="x" kind="outline" on={close} />}
            </Row>
            {/* Keep the drawing surface still as hints turn into candidate rows. */}
            <View style={{ minHeight: 97, justifyContent: "center" }}>
              {loadError ? (
                <Sub center>
                  Chưa nạp được dữ liệu nhận dạng nét. Hãy đóng và mở lại.
                </Sub>
              ) : !templates ? (
                <Row style={{ justifyContent: "center" }}>
                  <ActivityIndicator color={p.jade} />
                  <Sub>Đang nạp dữ liệu nét…</Sub>
                </Row>
              ) : hits.length ? (
                <Row wrap style={{ gap: 5 }}>
                  {hits.map((c) => (
                    <Tap
                      key={c}
                      style={{ width: "15%" }}
                      onPress={() => {
                        choose(c);
                        clear();
                      }}
                    >
                      <View
                        style={{
                          backgroundColor: p.mint,
                          borderRadius: 10,
                          paddingVertical: 7,
                        }}
                      >
                        <T bold center size={23}>
                          {c}
                        </T>
                      </View>
                    </Tap>
                  ))}
                </Row>
              ) : (
                <Sub center>
                  Nhấc tay sau mỗi nét để xem gợi ý. Chạm chữ để ghép từ.
                </Sub>
              )}
            </View>
            <Row>
              <B
                flex={1}
                kind="outline"
                title="Lùi nét"
                icon="corner-up-left"
                disabled={!done.length}
                on={() => commit(done.slice(0, -1))}
              />
              <B flex={1} kind="soft" title="Xóa bảng" on={clear} />
            </Row>
            {!wide && (
              <Sub>
                Make Me a Hanzi · © Arphic Technology · Arphic Public License
              </Sub>
            )}
          </View>
        </Card>
      </View>
    </Modal>
  );
}
