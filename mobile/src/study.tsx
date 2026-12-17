import React, { useEffect, useState } from "react";
import { View } from "react-native";
import { Ink } from "./ink";
import Icon from "@expo/vector-icons/Feather";
import { api, HttpError, uid } from "./api";
import {
  catalog,
  localLesson,
  type Lesson,
  type Personal,
  type Sense,
  type PickWord,
} from "./model";
import {
  B,
  Bar,
  Card,
  Chips,
  Ear,
  Field,
  Hanzi,
  Head,
  Item,
  Page,
  Row,
  Sub,
  T,
  Tap,
  Wait,
  useApp,
  useLoad,
  listen,
} from "./ui";

function Word({ w }: { w: Sense }) {
  const { p, saved, favorite, go, user, run } = useApp();
  const [open, toggle] = useState(false),
    [added, add] = useState(false);
  const liked = saved.includes(w.id);
  return (
    <Card style={{ padding: 15, gap: 10 }}>
      <Row>
        <Tap style={{ flex: 1 }} onPress={() => toggle(!open)}>
          <T bold size={23}>
            {w.word.simplified}{" "}
            <T size={16} color={p.jade}>
              {w.pinyin}
            </T>
          </T>
          <T size={15}>{w.meaningVi}</T>
        </Tap>
        <Ear text={w.word.simplified} />
        {!!w.id && user && (
          <Tap
            label={liked ? "Bỏ yêu thích" : "Thêm yêu thích"}
            onPress={() => favorite(w.id)}
          >
            <View
              style={{
                height: 44,
                width: 41,
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <T size={25} color={liked ? p.accent : p.muted}>
                {liked ? "♥" : "♡"}
              </T>
            </View>
          </Tap>
        )}
      </Row>
      {open && (
        <>
          {w.pos && (
            <Sub>
              {w.pos}
              {w.level ? " · HSK " + w.level : ""}
            </Sub>
          )}
          {w.examples.map((e) => (
            <Row key={e.text}>
              <View style={{ flex: 1 }}>
                <T size={18} bold>
                  {e.text}
                </T>
                <Sub>{e.pinyin}</Sub>
                <T>{e.translationVi}</T>
              </View>
              <Ear text={e.text} />
            </Row>
          ))}
          {!!w.id && user && (
            <Row>
              <B
                flex={1}
                kind="jade"
                title={added ? "Đã thêm" : "Thêm vào ôn"}
                disabled={added}
                on={() =>
                  run(async () => {
                    await api("me/notebooks", {
                      action: "enroll",
                      ids: [w.id],
                    });
                    add(true);
                  })
                }
              />
              <B
                kind="outline"
                title="Chi tiết"
                on={() =>
                  go({
                    page: "web",
                    id: "/words/" + encodeURIComponent(w.id),
                    arg: "Chi tiết từ",
                  })
                }
              />
            </Row>
          )}
        </>
      )}
    </Card>
  );
}
export function Learn() {
  const { route, offline, p, go, run, saved, favorite, busy } = useApp();
  const slug = route.id!,
    result = useLoad<Lesson>(
      offline ? "" : "lessons/" + encodeURIComponent(slug),
    );
  const [part, select] = useState("Thẻ học"),
    [i, set] = useState(0);
  const local = offline || !!result.error;
  const l =
    local && catalog.some((x) => x.slug === slug)
      ? localLesson(slug)
      : result.data;
  if (!l) return <Wait {...result} />;
  const w = l.senses[i] || l.senses[0];
  const begin = (mode: string) =>
    run(async () => {
      const { id } = await api<{ id: string }>("attempts", {
        lessonId: l.lessonId,
        mode,
      });
      go({ page: "quiz", id });
    });
  return (
    <Page>
      <Head>{l.title}</Head>
      {local && !offline && (
        <Item
          title="Đang xem bộ bài trên máy"
          sub="Kết nối lại để lưu tiến độ"
          icon="refresh-cw"
          on={result.reload}
        />
      )}
      <Chips
        items={["Thẻ học", "Từ vựng", "Dùng trong câu"]}
        active={part}
        on={select}
      />
      {part === "Thẻ học" && w && (
        <>
          <Card style={{ padding: 20, gap: 18 }}>
            <Row style={{ justifyContent: "space-between" }}>
              <T color={p.jade} bold>
                TỪ {i + 1} / {l.senses.length}
              </T>
              <Ear text={w.word.simplified} />
            </Row>
            <Hanzi
              key={i}
              text={w.word.simplified}
              py={w.pinyin}
              size={w.word.simplified.length > 4 ? 40 : 61}
            />
            <T center bold size={21}>
              {w.meaningVi}
            </T>
            {w.examples[0] && (
              <View
                style={{ backgroundColor: p.bg, padding: 13, borderRadius: 16 }}
              >
                <Row>
                  <View style={{ flex: 1 }}>
                    <T bold size={18}>
                      {w.examples[0].text}
                    </T>
                    <Sub>{w.examples[0].pinyin}</Sub>
                    <T size={14}>{w.examples[0].translationVi}</T>
                  </View>
                  <Ear text={w.examples[0].text} />
                </Row>
              </View>
            )}
            <Bar value={(i + 1) / l.senses.length} />
            <Row>
              <B
                title="Trước"
                disabled={!i}
                kind="outline"
                on={() => set(i - 1)}
              />
              {w.id ? (
                <B
                  icon="heart"
                  kind={saved.includes(w.id) ? "soft" : "outline"}
                  title={saved.includes(w.id) ? "Đã lưu" : "Lưu"}
                  on={() => favorite(w.id)}
                />
              ) : null}
              <B
                flex={1}
                title={i === l.senses.length - 1 ? "Xem câu" : "Tiếp →"}
                on={() =>
                  i === l.senses.length - 1
                    ? select("Dùng trong câu")
                    : set(i + 1)
                }
              />
            </Row>
          </Card>
        </>
      )}
      {part === "Từ vựng" && (
        <>
          <Sub>Chạm vào từ để xem cách dùng.</Sub>
          {l.senses.map((s, j) => (
            <Word key={j} w={s} />
          ))}
        </>
      )}
      {part === "Dùng trong câu" && (
        <>
          <Card style={{ backgroundColor: p.mint }}>
            <T bold color={p.jade}>
              Cấu trúc cần nhớ
            </T>
            <T>{l.body.grammar}</T>
          </Card>
          {l.body.examples.map((x, j) => (
            <Card key={j}>
              <Row>
                <View style={{ flex: 1, gap: 4 }}>
                  <T size={20} bold>
                    {x.text}
                  </T>
                  <Sub>{x.pinyin}</Sub>
                  <T>{x.translationVi}</T>
                </View>
                <Ear text={x.text} />
              </Row>
            </Card>
          ))}
        </>
      )}
      {!local && (
        <>
          <B
            title="Làm bài tập"
            icon="edit"
            disabled={busy}
            on={() => begin("lesson")}
          />
          <Row>
            <B
              flex={1}
              title="Luyện nghe"
              kind="jade"
              icon="headphones"
              on={() => begin("listen")}
            />
            <B
              flex={1}
              title="Đọc hiểu"
              kind="outline"
              icon="book-open"
              on={() => begin("read")}
            />
          </Row>
          <Item
            title="Nhớ từ, nói câu"
            icon="mic"
            sub="Điền từ, tự nói và đối chiếu"
            kind={1}
            on={() =>
              go({ page: "web", id: "/memory/" + slug, arg: "Nhớ từ, nói câu" })
            }
          />
          <Item
            title="Học vượt và bài mở rộng"
            icon="fast-forward"
            sub="Xem điều kiện của cấp hiện tại"
            on={() => go({ page: "web", id: "/learn/" + slug, arg: l.title })}
          />
        </>
      )}
    </Page>
  );
}
type Search = {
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
export function Dictionary() {
  const { offline, go, p } = useApp();
  const [ink, toggleInk] = useState(false);
  const [limit, more] = useState(16);
  const [text, set] = useState(""),
    [q, commit] = useState(""),
    [ref, paginate] = useState(1),
    [cursors, list] = useState<string[]>([]);
  useEffect(() => {
    const t = setTimeout(() => {
      commit(text.trim());
      more(16);
      list([]);
      paginate(1);
    }, 320);
    return () => clearTimeout(t);
  }, [text]);
  const result = useLoad<Search>(
    offline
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
  const normalize = (s: string) =>
    s
      .normalize("NFD")
      .replace(/[\u0300-\u036f\s]/g, "")
      .toLowerCase()
      .replaceAll("đ", "d");
  const items = offline
    ? catalog
        .flatMap((l) => localLesson(l.slug).senses)
        .filter((w) =>
          normalize(
            w.word.simplified + " " + w.pinyin + " " + w.meaningVi,
          ).includes(normalize(q)),
        )
    : d?.items;
  return (
    <Page>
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
        {text && <B title="Xóa" kind="outline" on={() => set("")} />}
      </Row>
      {ink && (
        <Ink
          close={() => toggleInk(false)}
          choose={(x) => {
            set((prev) => (prev + x).slice(0, 100));
            toggleInk(false);
          }}
        />
      )}
      {offline && q && !items?.length && (
        <Sub>
          Tra ngoại tuyến chỉ tìm trong 27 bài trên máy. Đăng nhập khi có mạng
          để mở từ điển Trung – Việt.
        </Sub>
      )}
      <Head>{offline ? "Từ vựng trên máy" : "Trong bài học"}</Head>
      {!items ? (
        <Wait {...result} />
      ) : !items.length ? (
        <Sub>Chưa thấy từ này trong bộ bài.</Sub>
      ) : (
        items
          .slice(0, limit)
          .map((w, i) => <Word key={w.id || w.word.simplified + i} w={w} />)
      )}
      {items && items.length > limit && (
        <B title="Xem thêm từ" kind="outline" on={() => more((n) => n + 16)} />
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
              <Word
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
    </Page>
  );
}
type Due = {
  id: string;
  version: number;
  direction: string;
  sense: Sense;
  intervals: number[];
};
function interval(n: number) {
  return n < 3600000
    ? Math.max(1, Math.round(n / 60000)) + " phút"
    : n < 86400000
      ? Math.round(n / 3600000) + " giờ"
      : Math.round(n / 86400000) + " ngày";
}
export function Review() {
  const { p, run, busy, go, refresh } = useApp();
  const { data, error, reload } = useLoad<Due[]>("reviews/due");
  const [show, flip] = useState(false),
    [previous, remember] = useState<{ id: string; version: number }>();
  const pending = React.useRef<{ key: string; id: string } | undefined>(
    undefined,
  );
  const card = data?.[0],
    w = card?.sense;
  function rate(c: { id: string; version: number }, rating?: number) {
    const key = c.id + c.version + rating;
    if (pending.current?.key !== key) pending.current = { key, id: uid() };
    const requestId = pending.current.id;
    void run(async () => {
      try {
        const result = await api<{ version: number }>(
          "reviews/" + c.id + (rating ? "/rate" : "/undo"),
          { expectedVersion: c.version, requestId, rating },
        );
        remember(rating ? { id: c.id, version: result.version } : undefined);
        flip(false);
        reload();
        void refresh();
      } catch (e) {
        if (e instanceof HttpError && e.status === 409) {
          flip(false);
          reload();
        }
        throw e;
      }
    });
  }
  return (
    <Page>
      {previous && (
        <B
          kind="ghost"
          title="Hoàn tác lượt vừa ôn"
          icon="rotate-ccw"
          on={() => rate(previous)}
        />
      )}
      {!data ? (
        <Wait error={error} reload={reload} />
      ) : !card || !w ? (
        <Card>
          <Head>Đã hết thẻ đến hạn</Head>
          <Sub>Lịch ôn sẽ được điều chỉnh theo mức độ bạn nhớ từng từ.</Sub>
          <B title="Học thêm từ mới" on={() => go({ page: "road" }, true)} />
        </Card>
      ) : card.direction === "SAY" ? (
        <Item
          title="Ôn nói theo ngữ cảnh"
          sub="Mở thẻ nói và kiểm tra phát âm"
          icon="mic"
          on={() => go({ page: "web", id: "/review", arg: "Ôn nói" })}
        />
      ) : (
        <>
          <Head>Còn {data.length} thẻ đến hạn</Head>
          <Card style={{ paddingVertical: 28, gap: 22 }}>
            {card.direction === "LISTEN" && !show ? (
              <B
                kind="jade"
                title="Nghe mẫu"
                icon="volume-2"
                on={() => listen(w.word.simplified)}
              />
            ) : (
              <T size={card.direction === "RECALL" ? 28 : 48} bold center>
                {card.direction === "RECALL" ? w.meaningVi : w.word.simplified}
              </T>
            )}
            {!show ? (
              <B title="Xem đáp án" on={() => flip(true)} />
            ) : (
              <>
                <Row style={{ justifyContent: "center" }}>
                  <T size={24} bold color={p.jade}>
                    {w.pinyin}
                  </T>
                  <Ear text={w.word.simplified} />
                </Row>
                <T bold center size={21}>
                  {card.direction === "READ"
                    ? w.meaningVi
                    : w.word.simplified + " · " + w.meaningVi}
                </T>
                {w.examples[0] && (
                  <Sub center>
                    {w.examples[0].text + "\n" + w.examples[0].translationVi}
                  </Sub>
                )}
              </>
            )}
          </Card>
          {show && (
            <Row wrap>
              {["Quên", "Khó", "Nhớ", "Dễ"].map((x, i) => (
                <Tap
                  key={x}
                  disabled={busy}
                  style={{ width: "48%" }}
                  onPress={() => rate(card, i + 1)}
                >
                  <Card
                    style={{
                      gap: 1,
                      backgroundColor: [p.wash, p.sand, p.mint, p.paper][i],
                    }}
                  >
                    <T center bold>
                      {x}
                    </T>
                    <Sub center>{interval(card.intervals[i])}</Sub>
                  </Card>
                </Tap>
              ))}
            </Row>
          )}
        </>
      )}
      <B
        title="Ôn theo bộ và tải thẻ"
        kind="outline"
        on={() => go({ page: "web", id: "/review", arg: "Ôn tập đầy đủ" })}
      />
    </Page>
  );
}

type Entry = PickWord & {
  hanzi: string;
  py: string;
  detail: string;
  tone?: boolean;
};
async function notebook() {
  try {
    return await api<Personal>("me/mobile");
  } catch (e) {
    if (!(e instanceof HttpError && e.status === 404)) throw e;
  }
  // Older servers only include notes and past typing errors in the user's own export.
  const { words, pronunciation, typingMistakes, settings } =
    await api<Personal>("me/export");
  // Legacy exports carry only IDs. Resolve missing words in small batches.
  const pending = typingMistakes.filter(
    (x) =>
      !x.resolvedAt &&
      !words.some((w) => w.sense.id === x.cardId) &&
      !pronunciation.some((p) => p.id === x.cardId),
  );
  for (let i = 0; i < pending.length; i += 5) {
    await Promise.all(
      pending.slice(i, i + 5).map(async (x) => {
        x.card = await api<Sense>(
          "words/" + encodeURIComponent(x.cardId),
        ).catch(() => undefined);
      }),
    );
  }
  return { words, pronunciation, typingMistakes, settings };
}
export function Books() {
  const { p, run, go, busy } = useApp();
  const [personal, set] = useState<Personal>(),
    [failed, fail] = useState(false),
    [tab, choose] = useState("Yêu thích"),
    [picks, select] = useState<Entry[]>([]);
  const [text, filter] = useState("");
  const load = () => {
    fail(false);
    void notebook()
      .then(set)
      .catch(() => fail(true));
  };
  useEffect(load, []);
  const words = personal?.words || [];
  const rows: Entry[] =
    tab === "Yêu thích"
      ? words.map(({ sense, note }) => ({
          id: sense.id,
          source: "favorite",
          hanzi: sense.word.simplified,
          py: sense.pinyin,
          detail: sense.meaningVi + (note ? " · " + note : ""),
        }))
      : tab === "Sai âm"
        ? (personal?.pronunciation || [])
            .filter((x) => x.streak < 2)
            .map((x) => ({
              id: x.id,
              source: "speech",
              hanzi: x.hanzi,
              py: x.pinyin,
              detail:
                x.misses + " lần cần sửa · " + x.toneMisses + " lỗi thanh",
            }))
        : (personal?.typingMistakes || [])
            .filter((x) => !x.resolvedAt)
            .map((x) => {
              const id = x.card?.id || x.cardId;
              const word = words.find((w) => w.sense.id === id)?.sense;
              const speech = personal?.pronunciation.find((w) => w.id === id);
              return {
                source: "typing",
                id,
                tone: x.needsTone,
                hanzi:
                  x.card?.word.simplified ||
                  word?.word.simplified ||
                  speech?.hanzi ||
                  "Từ cần ôn",
                py: x.card?.pinyin || word?.pinyin || speech?.pinyin || "",
                detail:
                  x.wrong +
                  " sai · " +
                  x.skips +
                  " bỏ qua" +
                  (x.needsTone ? " · luyện thanh" : ""),
              };
            });
  const filtered = rows.filter((x) =>
    (x.hanzi + x.py + x.detail).toLowerCase().includes(text.toLowerCase()),
  );
  const contains = (x: Entry) =>
    picks.some((a) => a.id === x.id && a.source === x.source);
  return (
    <Page>
      <Chips
        items={["Yêu thích", "Sai âm", "Gõ sai"]}
        active={tab}
        on={(x) => {
          choose(x);
          filter("");
        }}
      />
      <Field
        placeholder="Lọc từ trong sổ tay"
        value={text}
        onChangeText={filter}
      />
      <B
        title={"Chơi Pinyin · " + picks.length + " từ"}
        icon="play"
        disabled={!picks.length || busy}
        on={() =>
          run(async () => {
            const set = await api<{ setId: string }>("me/pinyin", {
              action: "select",
              requestId: uid(),
              picks: picks.map(({ id, source }) => ({ id, source })),
            });
            go({
              page: "game",
              id: set.setId,
              arg: picks.some((x) => x.tone) ? "tones" : "mix",
            });
          })
        }
      />
      {!personal ? (
        <Wait
          error={failed ? "Chưa mở được Sổ tay" : undefined}
          reload={load}
        />
      ) : !filtered.length ? (
        <Card>
          <Sub center>
            {tab === "Yêu thích"
              ? "Chạm trái tim ở thẻ từ để lưu lại."
              : "Chưa có từ nào cần luyện ở đây."}
          </Sub>
        </Card>
      ) : (
        <>
          <Row>
            <B
              kind="outline"
              flex={1}
              title="Chọn tất cả"
              on={() =>
                select(
                  [...picks, ...filtered.filter((x) => !contains(x))].slice(
                    0,
                    500,
                  ),
                )
              }
            />
            <B kind="ghost" title="Bỏ chọn" on={() => select([])} />
          </Row>
          {filtered.map((x) => (
            <Card key={x.source + x.id} style={{ padding: 14 }}>
              <Row>
                <Tap
                  style={{ flex: 1 }}
                  onPress={() =>
                    select(
                      contains(x)
                        ? picks.filter(
                            (a) => a.id !== x.id || a.source !== x.source,
                          )
                        : [...picks, x].slice(0, 500),
                    )
                  }
                >
                  <Row>
                    <Icon
                      name={contains(x) ? "check-square" : "square"}
                      size={21}
                      color={p.jade}
                    />
                    <View style={{ flex: 1 }}>
                      <T bold size={18}>
                        {x.hanzi} <T color={p.jade}>{x.py}</T>
                      </T>
                      <Sub>{x.detail}</Sub>
                    </View>
                  </Row>
                </Tap>
                {x.py ? <Ear text={x.hanzi} /> : null}
              </Row>
            </Card>
          ))}
        </>
      )}
      <Item
        title="Sửa ghi chú, tạo bộ và luyện lại"
        icon="edit-2"
        on={() =>
          go({
            page: "web",
            id:
              "/notebook" +
              (tab === "Sai âm"
                ? "?tab=speech"
                : tab === "Gõ sai"
                  ? "?tab=typing"
                  : ""),
            arg: "Quản lý Sổ tay",
          })
        }
      />
    </Page>
  );
}
