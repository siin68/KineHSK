import { learner } from "@/server/auth";
import { db } from "@/server/repositories/db";
import { search } from "@/server/services/catalog";
import { WordBrowser } from "./browser";
import { Heading } from "@/components/common";
import { LookupTabs } from "@/components/section-tabs";
import Link from "next/link";
import { Heart } from "lucide-react";
export async function Library({
  path,
  filters,
}: {
  path: string;
  filters: Record<string, string>;
}) {
  const u = await learner(path);
  const [result, saved, parts, sources] = await Promise.all([
    search(filters),
    db.savedWord.findMany({ where: { userId: u.id } }),
    db.wordSense.findMany({
      where: { reviewStatus: "PUBLISHED" },
      distinct: ["pos"],
      select: { pos: true },
    }),
    db.contentSource.findMany({
      where: { senses: { some: { reviewStatus: "PUBLISHED" } } },
      select: { id: true, attribution: true, revision: true },
    }),
  ]);
  return (
    <>
      <Heading
        title={
          path === "/dictionary" ? "Từ điển Trung – Việt" : "Thư viện từ vựng"
        }
        sub={
          path === "/dictionary"
            ? "Viết tay hoặc nhập chữ Hán, Pinyin hay nghĩa tiếng Việt."
            : "Tra từ hoặc chọn từ trong bài học để tạo bộ thẻ."
        }
      >
        <Link className="btn alt" href="/notebook">
          <Heart size={18} /> Yêu thích · {saved.length}
        </Link>
      </Heading>
      <LookupTabs
        active={path === "/dictionary" ? "dictionary" : "vocabulary"}
      />
      <WordBrowser
        path={path}
        filters={filters}
        result={result}
        saved={saved.map((s) => s.senseId)}
        parts={parts.map((p) => p.pos)}
        sources={sources}
        show={u.settings.showPinyin}
      />
    </>
  );
}
