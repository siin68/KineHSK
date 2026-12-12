import { notFound } from "next/navigation";
import { Brand } from "@/components/common";
import { ThemeToggle } from "@/components/providers";
import { AccountForm } from "@/features/auth/form";
import { safeReturn } from "@/lib/validation";
import { Trial } from "@/features/lesson/actions";
export function generateStaticParams() {
  return ["login", "register", "recovery"].map((action) => ({ action }));
}
export default async function Auth({
  params,
  searchParams,
}: {
  params: Promise<{ action: string }>;
  searchParams: Promise<{ next?: string }>;
}) {
  const { action } = await params;
  if (!["login", "register", "recovery"].includes(action)) notFound();
  const next = safeReturn((await searchParams).next);
  return (
    <main className="auth">
      <div className="panel stack">
        <div className="between">
          <Brand />
          <ThemeToggle />
        </div>
        <AccountForm action={action} next={next} />
        {action === "login" && <Trial next={next}>Học với tư cách khách</Trial>}
      </div>
    </main>
  );
}
