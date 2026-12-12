import { learner } from "@/server/auth";
import { redirect } from "next/navigation";
import Link from "next/link";
import { Brand } from "@/components/common";
import { ThemeToggle } from "@/components/providers";
export default async function Layout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await learner("/admin");
  if (user.guest || user.role === "LEARNER") redirect("/dashboard");
  return (
    <>
      <header className="top between">
        <Brand />
        <Link className="textlink" href="/dashboard">
          Vào học
        </Link>
        <ThemeToggle />
      </header>
      <main className="content stack">
        <nav className="row">
          <Link className="btn alt" href="/admin">
            Nội dung
          </Link>
          <Link className="textlink" href="/admin/imports">
            Nhập học liệu
          </Link>
          <small>{user.role}</small>
        </nav>
        {children}
      </main>
    </>
  );
}
