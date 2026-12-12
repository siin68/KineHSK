import { learner } from "@/server/auth";
import { redirect } from "next/navigation";
import { db } from "@/server/repositories/db";
import { Imports } from "@/features/admin/imports";
export default async function Page() {
  const u = await learner("/admin/imports");
  if (u.role === "LEARNER") redirect("/dashboard");
  const batches = await db.importBatch.findMany({
    include: { source: true, errors: true },
    orderBy: { createdAt: "desc" },
    take: 30,
  });
  return (
    <>
      <h1>Nhập học liệu</h1>
      <Imports role={u.role} batches={batches} />
    </>
  );
}
