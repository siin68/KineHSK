import Image from "next/image";
import { notFound } from "next/navigation";
import { Brand } from "@/components/common";
import { AndroidDownload } from "@/components/android-download";
import { ThemeToggle } from "@/components/providers";
import { AccountForm } from "@/features/auth/form";
import { googleCredentials } from "@/server/auth/google";
import { safeReturn } from "@/lib/validation";
import { Logout, Trial } from "@/features/lesson/actions";
import { current } from "@/server/auth";

function authMessage(code?: string) {
  if (!code) return "";
  if (code === "OAuthAccountNotLinked")
    return "Email này đã có tài khoản. Hãy đăng nhập bằng mật khẩu, sau đó liên kết Google trong Cài đặt.";
  if (code === "AccountConflict")
    return "Tài khoản Google và phiên hiện tại không khớp. Để chuyển tài khoản, hãy đăng xuất trước. Nếu đang học thử, hãy lưu tiến độ trước khi thoát.";
  if (code === "AccessDenied")
    return "Google chưa xác nhận địa chỉ email hoặc bạn đã từ chối đăng nhập.";
  return "Đăng nhập Google chưa hoàn tất. Hãy thử lại hoặc tiếp tục bằng email.";
}

export default async function Auth({
  params,
  searchParams,
}: {
  params: Promise<{ action: string }>;
  searchParams: Promise<{ next?: string; error?: string }>;
}) {
  const { action } = await params;
  if (!["login", "register", "recovery"].includes(action)) notFound();
  const q = await searchParams;
  const next = safeReturn(q.next);
  const user = await current();
  return (
    <main className="auth">
      <section className="auth-scene" aria-label="Hành trình học tiếng Trung">
        <Image
          src="/great-wall.png"
          alt=""
          fill
          preload
          sizes="(min-width: 900px) max(100vw, 200vh), 1px"
        />
        <div>
          <p lang="zh">千里之行，始于足下。</p>
          <p>Hành trình ngàn dặm bắt đầu từ một bước chân.</p>
        </div>
      </section>
      <div className="auth-main">
        <header className="between">
          <Brand />
          <ThemeToggle />
        </header>
        <div className="auth-form stack">
          <AccountForm
            action={action}
            next={next}
            google={!!googleCredentials()}
            message={authMessage(q.error)}
            guest={!!user?.guest}
          />
          {action === "login" && !user && (
            <Trial next={next}>Học với tư cách khách</Trial>
          )}
          {user && q.error === "AccountConflict" && <Logout />}
          {action === "login" && !next.startsWith("/mobile/connect") && (
            <AndroidDownload compact />
          )}
        </div>
      </div>
    </main>
  );
}
