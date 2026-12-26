import React, { useEffect, useMemo, useState } from "react";
import { catalog, localLesson, type Sense } from "../types/model";
import { useApp, useLoad } from "../state/app-context";
import { InkModal } from "../components/ink-modal";
import { WordCard } from "../components/word-card";
import { FamiliesBody } from "./FamiliesScreen";
import { NotebookBody } from "./NotebookScreen";
import {
  B,
  Chips,
  Field,
  Head,
  Page,
  Row,
  Sub,
  T,
  Tap,
  Wait,
} from "../components/ui";

type SearchResult = {
  items: Sense[];
  next: string | null;
  reference?: {
    items: {
      simplified: string;
      pinyin: string;
      meaningVi: string;
      traditional: string;
    }[];
    page: number;
    pages: number;
    unavailable?: boolean;
  };
};

function normalize(s: string) {
  return s
    .normalize("NFD")
    .replace(/[\u0300-\u036f\s]/g, "")
    .toLowerCase()
    .replaceAll("đ", "d");
}

export function DictionaryScreen() {
  const { offline, go, p } = useApp();
  const [section, setSection] = useState<"Từ điển" | "Bộ thủ" | "Sổ tay">(
    "Từ điển",
  );
  const [ink, toggleInk] = useState(false);
  const [limit, more] = useState(16);
  const [text, set] = useState("");
  const [q, commit] = useState("");
  const [ref, paginate] = useState(1);
  const [cursors, list] = useState<string[]>([]);

  useEffect(() => {
    const t = setTimeout(() => {
      commit(text.trim());
      more(16);
      list([]);
      paginate(1);
    }, 320);
    return () => clearTimeout(t);
  }, [text]);

  const result = useLoad<SearchResult>(
    offline || section !== "Từ điển"
      ? ""
      : "words?limit=12&q=" +
          encodeURIComponent(q) +
          "&refPage=" +
          ref +
          (cursors.length
            ? "&cursor=" + encodeURIComponent(cursors[cursors.length - 1])
            : ""),
  );
  const d = result.data;

  const offlineCatalog = useMemo(
    () => (offline ? catalog.flatMap((l) => localLesson(l.slug).senses) : []),
    [offline],
  );

  const items = offline
    ? offlineCatalog.filter((w) =>
        normalize(
          w.word.simplified + " " + w.pinyin + " " + w.meaningVi,
        ).includes(normalize(q)),
      )
    : d?.items;

  const tabs = offline
    ? (["Từ điển", "Bộ thủ"] as const)
    : (["Từ điển", "Bộ thủ", "Sổ tay"] as const);

  return (
    <Page>
      <Chips
        items={[...tabs]}
        active={offline && section === "Sổ tay" ? "Từ điển" : section}
        on={(val) => setSection(val as "Từ điển" | "Bộ thủ" | "Sổ tay")}
      />

      {section === "Bộ thủ" ? (
        <FamiliesBody />
      ) : section === "Sổ tay" && !offline ? (
        <NotebookBody />
      ) : (
        <>
          <Field
            value={text}
            onChangeText={set}
            placeholder="Chữ Hán, Pinyin hoặc tiếng Việt"
            maxLength={100}
            returnKeyType="search"
          />
          <Row>
            <B
              title={ink ? "Đóng bảng viết" : "Tra bằng nét viết"}
              icon="edit-3"
              kind="jade"
              flex={1}
              on={() => toggleInk(!ink)}
            />
            {!!text && <B title="Xóa" kind="outline" on={() => set("")} />}
          </Row>
          {ink && (
            <InkModal
              close={() => toggleInk(false)}
              choose={(x) => {
                set((prev) => (prev + x).slice(0, 100));
                toggleInk(false);
              }}
            />
          )}
          {offline && q && !items?.length && (
            <Sub>
              Tra ngoại tuyến chỉ tìm trong {catalog.length} bài trên máy. Đăng
              nhập khi có mạng để mở từ điển Trung – Việt.
            </Sub>
          )}
          <Head>{offline ? "Từ vựng trên máy" : "Trong bài học"}</Head>
          {!items ? (
            <Wait error={result.error} reload={result.reload} />
          ) : !items.length ? (
            <Sub>Chưa thấy từ này trong bộ bài.</Sub>
          ) : (
            items
              .slice(0, limit)
              .map((w, i) => (
                <WordCard key={w.id || w.word.simplified + i} w={w} />
              ))
          )}
          {items && items.length > limit && (
            <B
              title="Xem thêm từ"
              kind="outline"
              on={() => more((n) => n + 16)}
            />
          )}
          {(!!cursors.length || !!d?.next) && (
            <Row>
              <B
                flex={1}
                title="Trang trước"
                kind="outline"
                disabled={!cursors.length}
                on={() => list(cursors.slice(0, -1))}
              />
              <B
                flex={1}
                title="Trang sau"
                disabled={!d?.next}
                on={() => list([...cursors, d!.next!])}
              />
            </Row>
          )}
          {d?.reference && (
            <>
              <Head>Từ điển mở</Head>
              <Tap
                onPress={() =>
                  go({ page: "web", id: "/sources", arg: "Nguồn học liệu" })
                }
              >
                <T size={13} color={p.jade}>
                  CVDICT · Phong Phan, CC-CEDICT · CC BY-SA 4.0 ↗
                </T>
              </Tap>
              {d.reference.unavailable ? (
                <Sub>Từ điển đang bận. Hãy thử lại.</Sub>
              ) : !d.reference.items.length ? (
                <Sub>Chưa tìm thấy từ phù hợp.</Sub>
              ) : (
                d.reference.items.map((w, i) => (
                  <WordCard
                    key={q + ref + i}
                    w={{ ...w, id: "", word: w, examples: [] }}
                  />
                ))
              )}
              {d.reference.pages > 1 && (
                <Row>
                  <B
                    title="Trước"
                    kind="outline"
                    disabled={ref === 1}
                    on={() => paginate(ref - 1)}
                  />
                  <Sub>
                    {ref}/{d.reference.pages}
                  </Sub>
                  <B
                    title="Tiếp"
                    disabled={ref >= d.reference.pages}
                    on={() => paginate(ref + 1)}
                  />
                </Row>
              )}
            </>
          )}
        </>
      )}
    </Page>
  );
}
