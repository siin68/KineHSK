import { redirect, notFound } from "next/navigation";
import Link from "next/link";
import { current } from "@/server/auth";
import { challengeSchema, issueMobileCode } from "@/server/auth/mobile";
import { Brand } from "@/components/common";
import { Connect } from "./connect";
export default async function ConnectMobile({
  searchParams,
}: {
  searchParams: Promise<{ challenge?: string }>;
}) {
  const raw = (await searchParams).challenge;
  if (!challengeSchema.safeParse(raw).success) notFound();
  const challenge = challengeSchema.parse(raw);
  const user = await current();
  if (!user)
    redirect(
      "/login?next=" +
        encodeURIComponent("/mobile/connect?challenge=" + challenge),
    );
  async function confirm() {
    "use server";
    const active = await current();
    if (!active || active.guest || active.id !== user?.id)
      throw Error("Phiên không hợp lệ");
    return issueMobileCode(active.id, challenge);
  }
  return (
    <main
      style={{ maxWidth: 460, margin: "8vh auto", padding: 24 }}
      className="stack"
    >
      <Brand />
      <h1>Kết nối điện thoại</h1>
      {user.guest ? (
        <p>
          Bạn đang học thử. Hãy lưu tài khoản trong Cài đặt trước khi kết nối.
        </p>
      ) : (
        <>
          <p>
            Cho phép KineHSK Mobile trên điện thoại này đăng nhập bằng{" "}
            <strong>{user.email}</strong> và đồng bộ tiến độ học?
          </p>
          <p>
            Chỉ đồng ý nếu chính bạn vừa yêu cầu đăng nhập trong ứng dụng trên
            máy này.
          </p>
          <Connect confirm={confirm} />
        </>
      )}
      <Link href="/dashboard">Hủy và về Phòng học</Link>
    </main>
  );
}
