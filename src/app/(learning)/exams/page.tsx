import { Heading } from "@/components/common";
import { db } from "@/server/repositories/db";
import { Begin } from "@/features/lesson/actions";
export const dynamic = "force-dynamic";
export default async function Exams() {
  const exams = await db.exam.findMany({
    where: { status: "PUBLISHED", id: { not: "placement" } },
    include: { _count: { select: { items: true } } },
  });
  return (
    <>
      <Heading
        title="Thi thử"
        sub="Đề tự biên soạn, không phải đề thi chính thức. Điểm được tính theo trọng số câu trả lời đúng. Câu bỏ trống được 0 điểm."
      />
      <div className="cols">
        {exams.map((e) => (
          <section className="panel stack" key={e.id}>
            <span className="chip">
              {e.standardVersion} {e.level && " · Cấp " + e.level}
            </span>
            <h2>{e.title}</h2>
            <p>
              {e._count.items} câu · {Math.round(e.durationSeconds / 60)} phút
            </p>
            <small>
              Tự lưu khi bạn chọn đủ đáp án. Thời gian tính từ máy chủ, kể cả
              khi mất mạng. Chế độ luyện không giới hạn thời gian.
            </small>
            <div className="row">
              <Begin examId={e.id} label="Thi có giờ" />
              <Begin
                examId={e.id}
                mode="practice"
                label="Luyện tập"
                secondary
              />
            </div>
          </section>
        ))}
      </div>
    </>
  );
}
