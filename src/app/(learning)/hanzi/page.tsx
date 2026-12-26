import Link from "next/link";
import radicals from "../../../../content/radicals.json";
import { learner } from "@/server/auth";
import { db } from "@/server/repositories/db";
import { buildRadicalFamilies } from "@/lib/families";
import { RadicalFamilies } from "@/features/hanzi/families";
import { Heading, Empty } from "@/components/common";
import { LookupTabs } from "@/components/section-tabs";
export default async function Hanzi({
  searchParams,
}: {
  searchParams: Promise<Record<string, string>>;
}) {
  const u = await learner("/hanzi"),
    q = await searchParams;
  const [chars, flags, senses] = await Promise.all([
    db.character.findMany({
      where: {
        words: {
          some: {
            word: {
              senses: {
                some: {
                  reviewStatus: "PUBLISHED",
                  level: q.level || undefined,
                },
              },
            },
          },
        },
      },
      orderBy: { strokeCount: "asc" },
    }),
    db.activityEvent.findMany({
      where: { userId: u.id, type: "hard" },
      orderBy: { occurredAt: "desc" },
      distinct: ["subject"],
    }),
    db.wordSense.findMany({
      where: { reviewStatus: "PUBLISHED" },
      select: {
        id: true,
        pinyin: true,
        meaningVi: true,
        word: { select: { simplified: true } },
      },
    }),
  ]);
  const families = buildRadicalFamilies(
    senses.map((s) => ({
      id: s.id,
      simplified: s.word.simplified,
      pinyin: s.pinyin,
      meaningVi: s.meaningVi,
    })),
    radicals,
  );
  const items = chars.filter(
    (c) =>
      (!q.q || q.q.includes(c.hanzi)) &&
      (!q.r || c.radical === q.r) &&
      (!q.n || c.strokeCount === Number(q.n)) &&
      (!q.hard ||
        flags.some((x) => x.subject === c.hanzi && x.detail === "true")),
  );
  const group = items
    .slice(0, 40)
    .map((c) => c.hanzi)
    .join("");
  return (
    <>
      <Heading title="Thư viện chữ Hán" sub={items.length + " chữ phù hợp"}>
        {items.length > 0 && (
          <Link className="btn" href={"/practice/writing?group=" + group}>
            Luyện nhóm đầu · {group.length}
          </Link>
        )}
      </Heading>
      <LookupTabs active="hanzi" />
      {!q.q && !q.r && !q.n && !q.hard && (
        <RadicalFamilies families={families} />
      )}
      <form className="filters mb-6">
        <input
          placeholder="Nhập chữ Hán"
          name="q"
          defaultValue={q.q}
          aria-label="Chữ Hán"
        />
        <select name="r" defaultValue={q.r} aria-label="Bộ thủ">
          <option value="">Bộ thủ</option>
          {[...new Set(chars.map((c) => c.radical))]
            .filter(Boolean)
            .map((r) => (
              <option key={r}>{r}</option>
            ))}
        </select>
        <input
          placeholder="Số nét"
          aria-label="Số nét"
          name="n"
          className="w-24"
          type="number"
          min={1}
          defaultValue={q.n}
        />
        <select name="level" defaultValue={q.level} aria-label="Cấp của từ">
          <option value="">Cấp của từ</option>
          {[1, 2, 3, 4, 5, 6, "7–9"].map((l) => (
            <option key={l} value={l}>
              HSK {l}
            </option>
          ))}
        </select>
        <label className="row">
          <input type="checkbox" defaultChecked={!!q.hard} name="hard" />
          Chữ khó
        </label>
        <button className="btn">Lọc</button>
      </form>
      {items.length ? (
        <div className="tiles">
          {items.map((c) => (
            <Link href={"/hanzi/" + c.hanzi} className="tile" key={c.id}>
              <span lang="zh" className="text-4xl">
                {c.hanzi}
              </span>
              <small>
                {c.strokeCount ? c.strokeCount + " nét" : "Chưa có nét"}{" "}
                {c.radical && "· " + c.radical}
              </small>
            </Link>
          ))}
        </div>
      ) : (
        <Empty text="Chưa có chữ phù hợp." href="/hanzi" action="Bỏ lọc" />
      )}
    </>
  );
}
