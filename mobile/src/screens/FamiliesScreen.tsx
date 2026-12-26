import radicals from "../../generated/radicals.json";
import React, { useMemo, useState } from "react";
import { View } from "react-native";
import { buildRadicalFamilies } from "../../generated/families";
import { catalog } from "../types/model";
import { useApp } from "../state/app-context";
import { TonePinyin } from "../components/tone-text";
import {
  B,
  Card,
  Ear,
  Field,
  Head,
  Page,
  Row,
  Sub,
  T,
  Tap,
} from "../components/ui";

export function FamiliesBody() {
  const { p } = useApp();
  const families = useMemo(
    () =>
      buildRadicalFamilies(
        catalog.flatMap((l) =>
          l.words.map((w) => ({
            simplified: w.simplified,
            pinyin: w.pinyin,
            meaningVi: w.meaningVi,
            track: l.track,
          })),
        ),
        radicals,
      ),
    [],
  );

  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState(families[0]?.radical || "");
  const [showAll, setShowAll] = useState(false);

  const filteredFamilies = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return families;
    return families.filter(
      (f) =>
        f.radical.includes(q) ||
        f.meaningVi.toLowerCase().includes(q) ||
        f.words.some(
          (w) =>
            w.simplified.includes(q) || w.meaningVi.toLowerCase().includes(q),
        ),
    );
  }, [families, query]);

  const visible = showAll ? filteredFamilies : filteredFamilies.slice(0, 12);
  const current =
    filteredFamilies.find((f) => f.radical === selected) ?? filteredFamilies[0];

  return (
    <>
      <Card style={{ backgroundColor: p.mint, borderColor: p.jade }}>
        <T size={12} bold color={p.jade} style={{ letterSpacing: 1.4 }}>
          HỌC 1 NHỚ 5 · DÙNG CẢ NGOẠI TUYẾN
        </T>
        <T size={22} bold>
          Họ chữ cùng bộ thủ
        </T>
        <Sub>
          Chạm vào một bộ thủ để nhìn toàn bộ chữ và từ ghép chung họ trong{" "}
          {catalog.length} bài KineHSK.
        </Sub>
      </Card>

      <Field
        value={query}
        onChangeText={setQuery}
        placeholder="Tìm theo bộ thủ, chữ Hán hoặc nghĩa tiếng Việt"
      />

      <Row wrap style={{ gap: 7 }}>
        {visible.map((f) => {
          const active = current?.radical === f.radical;
          return (
            <Tap key={f.radical} onPress={() => setSelected(f.radical)}>
              <View
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                  gap: 6,
                  paddingHorizontal: 12,
                  paddingVertical: 8,
                  borderRadius: 999,
                  backgroundColor: active ? p.ink : p.paper,
                  borderColor: active ? p.ink : p.line,
                  borderWidth: 1,
                }}
              >
                <T bold size={17} color={active ? p.bg : p.ink}>
                  {f.radical}
                </T>
                <T size={13} bold color={active ? p.bg : p.muted}>
                  {f.meaningVi} ({f.words.length})
                </T>
              </View>
            </Tap>
          );
        })}
      </Row>

      {filteredFamilies.length > 12 && (
        <B
          kind="ghost"
          title={
            showAll
              ? "Thu gọn danh sách bộ thủ"
              : `Xem tất cả ${filteredFamilies.length} bộ thủ`
          }
          on={() => setShowAll(!showAll)}
        />
      )}

      {current ? (
        <>
          <Head>
            Bộ {current.radical} ({current.meaningVi}) · {current.words.length}{" "}
            từ
          </Head>
          <Row wrap style={{ gap: 6 }}>
            {current.chars.map((ch) => (
              <View
                key={ch}
                style={{
                  paddingHorizontal: 11,
                  paddingVertical: 6,
                  borderRadius: 12,
                  backgroundColor: p.wash,
                }}
              >
                <T bold size={18} color={p.accent}>
                  {ch}
                </T>
              </View>
            ))}
          </Row>
          {current.words.map((w, idx) => (
            <Card key={w.simplified + idx} style={{ padding: 14 }}>
              <Row>
                <View style={{ flex: 1 }}>
                  <Row wrap style={{ gap: 6 }}>
                    <T bold size={22}>
                      {w.simplified}
                    </T>
                    <TonePinyin pinyin={w.pinyin} size={15} />
                  </Row>
                  <Sub>{w.meaningVi}</Sub>
                </View>
                <Ear text={w.simplified} />
              </Row>
            </Card>
          ))}
        </>
      ) : (
        <Sub center>Không thấy bộ thủ phù hợp với từ khóa này.</Sub>
      )}
    </>
  );
}

export function FamiliesScreen() {
  return (
    <Page>
      <FamiliesBody />
    </Page>
  );
}
