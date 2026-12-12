import { learner } from "@/server/auth";
import { db } from "@/server/repositories/db";
import { listAdmin } from "@/server/services/admin";
import { coverage } from "@/server/services/catalog";
import { RoleForm } from "@/features/admin/preview";
import { Workbench } from "@/features/admin/workbench";
import { redirect } from "next/navigation";
export default async function Admin({
  searchParams,
}: {
  searchParams: Promise<Record<string, string>>;
}) {
  const user = await learner("/admin");
  if (user.role === "LEARNER") redirect("/dashboard");
  const q = await searchParams;
  const [{ rows, total, sources, page, logs }, c, reports] = await Promise.all([
    listAdmin(user, q),
    coverage(),
    db.activityEvent.findMany({
      where: { type: "report" },
      select: { subject: true, detail: true },
      take: 30,
      orderBy: { occurredAt: "desc" },
    }),
  ]);
  const type = q.entity || "lessons";
  const fields = {
    select: { id: true, title: true },
    take: 1000,
    orderBy: { id: "asc" as const },
  };
  const published =
    type === "lessons"
      ? await db.lesson.findMany(fields)
      : type === "units"
        ? await db.unit.findMany(fields)
        : type === "courses"
          ? await db.course.findMany(fields)
          : type === "words"
            ? (
                await db.wordSense.findMany({
                  where: { reviewStatus: "PUBLISHED" },
                  include: { word: true },
                  take: 1000,
                })
              ).map((w) => ({
                id: w.id,
                title: w.word.simplified + " · " + w.meaningVi,
              }))
            : (
                await db.exercise.findMany({
                  where: { lesson: { activeFor: { status: "PUBLISHED" } } },
                  include: { lesson: true },
                  take: 1000,
                })
              ).map((e) => ({
                id: e.id,
                title: e.lesson.title + " · " + e.type + " " + (e.position + 1),
              }));
  return (
    <>
      <h1>Quản trị học liệu</h1>
      <div className="three">
        {Object.entries({
          "Nghĩa tiếng Việt": c.words,
          "Bài học": c.lessons,
          "Câu hỏi": c.questions,
          "Ví dụ": c.examples,
          "Hội thoại": c.dialogues,
          "Chữ có nét": c.chars,
        }).map(([t, n]) => (
          <div className="panel between" key={t}>
            <span>{t}</span>
            <h2>{n}</h2>
          </div>
        ))}
      </div>
      <div className="row">
        {c.byLevel.map((g) => (
          <span key={g.level ?? "other"} className="chip">
            {g.level ? "HSK " + g.level : "Chưa phân cấp"} · {g._count}
          </span>
        ))}
        <span className="chip sand">Thu âm · {c.audio}</span>
      </div>
      <Workbench
        key={type + page}
        type={type}
        published={published}
        rows={rows}
        total={total}
        page={page}
        role={user.role}
        actor={user.id}
        sources={sources.map((s) => ({ id: s.id, name: s.attribution }))}
      />
      {user.role === "ADMIN" && <RoleForm />}
      <details>
        <summary>Nhật ký xử lý</summary>
        {logs.map((l) => (
          <p key={l.id}>
            {l.createdAt.toISOString()} · {l.action} · {l.actor} · {l.target}
          </p>
        ))}
      </details>
      <details>
        <summary>Báo lỗi từ học viên · {reports.length}</summary>
        {reports.map((r, i) => (
          <p key={i}>
            {r.subject} · {String(r.detail)}
          </p>
        ))}
      </details>
    </>
  );
}
