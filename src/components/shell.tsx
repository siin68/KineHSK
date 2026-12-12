"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import {
  BookOpen,
  BookMarked,
  CalendarDays,
  ChartNoAxesColumn,
  Compass,
  Headphones,
  Languages,
  Layers,
  Library,
  Menu,
  MessagesSquare,
  Mic,
  NotebookPen,
  PenTool,
  Search,
  Settings2,
  Shield,
  SquareCheckBig,
  UserRound,
} from "lucide-react";
import { Brand } from "./common";
import { ThemeToggle } from "./providers";
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "./ui/sheet";
import { Logout } from "@/features/lesson/actions";
import { MediaSettings } from "@/features/lesson/audio";
import type { UserSettings } from "@/generated/prisma/client";
import { ReviewSync } from "@/features/review/sync";
import { purge } from "@/features/lesson/local";
const nav = [
  ["/dashboard", "Hôm nay", CalendarDays],
  ["/learn", "Lộ trình", Compass],
  ["/review", "Ôn tập", Layers],
  ["/progress", "Tiến độ", ChartNoAxesColumn],
  ["/vocabulary", "Từ vựng", Library],
  ["/hanzi", "Chữ Hán", Languages],
  ["/dictionary", "Từ điển", BookOpen],
  ["/notebook", "Sổ tay", NotebookPen],
  ["/practice/writing", "Luyện viết", PenTool],
  ["/practice/listening", "Luyện nghe", Headphones],
  ["/practice/speaking", "Luyện nói", Mic],
  ["/practice/reading", "Đọc hiểu", BookMarked],
  ["/dialogues", "Hội thoại", MessagesSquare],
  ["/exams", "Thi thử", SquareCheckBig],
  ["/settings", "Cài đặt", Settings2],
  ["/admin", "Quản trị", Shield],
] as const;
export function Shell({
  name,
  admin,
  guest,
  prefs,
  children,
}: {
  name: string;
  admin: boolean;
  guest: boolean;
  prefs: UserSettings;
  children: React.ReactNode;
}) {
  const path = usePathname();
  const [opened, set] = useState(false);
  useEffect(() => {
    const prev = localStorage.getItem("kine-user");
    if (prev !== prefs.userId && prev)
      void purge().finally(() =>
        localStorage.setItem("kine-user", prefs.userId),
      );
    else localStorage.setItem("kine-user", prefs.userId);
  }, [prefs.userId]);
  const list = (
    <div className="navgroup">
      {nav.map(([href, label, Icon], i) =>
        !admin && href === "/admin" ? null : (
          <div key={href} className="contents">
            {i === 4 && <small>Thư viện</small>}
            {i === 8 && <small>Thực hành</small>}
            {i === 14 && <small>Tài khoản</small>}
            <Link
              onClick={() => set(false)}
              className={"navlink " + (path.startsWith(href) ? "active" : "")}
              href={href}
            >
              <Icon />
              {label}
            </Link>
          </div>
        ),
      )}
      <Logout />
    </div>
  );
  return (
    <MediaSettings.Provider value={prefs}>
      <div style={{ "--zh": prefs.fontSize + "px" } as React.CSSProperties}>
        <aside className="sidebar">
          <Brand />
          {list}
        </aside>
        <div className="stage">
          <header className="top between">
            <div className="mobile">
              <Sheet open={opened} onOpenChange={set}>
                <SheetTrigger className="icon" aria-label="Mở menu">
                  <Menu />
                </SheetTrigger>
                <SheetContent side="left" className="overflow-y-auto p-5">
                  <SheetTitle>Menu KineHSK</SheetTitle>
                  {list}
                </SheetContent>
              </Sheet>
              <Link className="font-bold" href="/dashboard">
                KineHSK
              </Link>
            </div>
            <form action="/dictionary" className="search row">
              <button className="icon" aria-label="Tìm từ">
                <Search />
              </button>
              <input
                name="q"
                placeholder="Tìm chữ Hán, Pinyin, nghĩa Việt…"
                aria-label="Tra từ nhanh"
              />
            </form>
            <div className="row">
              <ThemeToggle />
              {guest ? (
                <Link href="/register" className="textlink">
                  Đăng ký
                </Link>
              ) : (
                <span className="desktop sub">{name}</span>
              )}
              <Link href="/settings" className="avatar" aria-label="Hồ sơ">
                {guest ? <UserRound /> : name.charAt(0).toUpperCase()}
              </Link>
            </div>
          </header>
          <main className="content">
            <ReviewSync userId={prefs.userId} />
            {children}
          </main>
        </div>
        <nav className="bottom">
          {[0, 1, 2, 6, 14].map((i) => {
            const [href, label, Icon] = nav[i];
            return (
              <Link
                key={href}
                href={href}
                className={path.startsWith(href) ? "active" : ""}
              >
                {i === 14 ? <UserRound /> : <Icon />}
                {i === 14 ? "Hồ sơ" : label}
              </Link>
            );
          })}
        </nav>
      </div>
    </MediaSettings.Provider>
  );
}
