"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState, useRef } from "react";
import {
  BookOpen,
  BookMarked,
  CalendarDays,
  ChartNoAxesColumn,
  Compass,
  Gamepad2,
  Headphones,
  Languages,
  Layers,
  Library,
  Menu,
  MessagesSquare,
  Mic,
  NotebookPen,
  PanelBottomClose,
  PanelBottomOpen,
  PanelLeftClose,
  PanelLeftOpen,
  PenTool,
  Search,
  Settings2,
  Shield,
  SquareCheckBig,
  UserRound,
} from "lucide-react";
import { Brand } from "./common";
import { ThemeToggle } from "./providers";
import {
  Sheet,
  SheetContent,
  SheetTitle,
  SheetTrigger,
  SheetDescription,
} from "./ui/sheet";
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
  ["/games/pinyin", "Thắp đèn Pinyin", Gamepad2],
  ["/practice/writing", "Luyện viết", PenTool],
  ["/practice/listening", "Luyện nghe", Headphones],
  ["/practice/speaking", "Luyện nói", Mic],
  ["/practice/reading", "Đọc hiểu", BookMarked],
  ["/dialogues", "Hội thoại", MessagesSquare],
  ["/exams", "Thi thử", SquareCheckBig],
  ["/settings", "Cài đặt", Settings2],
  ["/admin", "Quản trị", Shield],
] as const;

function rememberMenu(name: "sidebar" | "shortcuts", visible: boolean) {
  document.cookie = `kine-${name}=hidden; Path=/; Max-Age=${visible ? 0 : 31536000}; SameSite=Lax`;
}

export function Shell({
  initialSidebar,
  initialShortcuts,
  name,
  admin,
  guest,
  prefs,
  children,
}: {
  initialSidebar: boolean;
  initialShortcuts: boolean;
  name: string;
  admin: boolean;
  guest: boolean;
  prefs: UserSettings;
  children: React.ReactNode;
}) {
  const path = usePathname();
  const [opened, set] = useState(false);
  const [sidebar, showSidebar] = useState(initialSidebar);
  const [shortcuts, showShortcuts] = useState(initialShortcuts);
  const sidebarLabel = sidebar ? "Ẩn menu bên trái" : "Hiện menu bên trái";
  useEffect(() => {
    const desktop = window.matchMedia("(min-width: 1024px)");
    function closeMobileMenu() {
      if (desktop.matches) set(false);
    }
    desktop.addEventListener("change", closeMobileMenu);
    return () => desktop.removeEventListener("change", closeMobileMenu);
  }, []);
  useEffect(() => {
    const prev = localStorage.getItem("kine-user");
    if (prev !== prefs.userId && prev)
      void purge().finally(() =>
        localStorage.setItem("kine-user", prefs.userId),
      );
    else localStorage.setItem("kine-user", prefs.userId);
  }, [prefs.userId]);
  const field = useRef<HTMLInputElement>(null);
  useEffect(() => {
    function focusSearch(e: KeyboardEvent) {
      if (
        (e.ctrlKey || e.metaKey) &&
        e.key.toLowerCase() === "k" &&
        field.current?.offsetWidth
      ) {
        e.preventDefault();
        field.current.focus();
        field.current.select();
      }
    }
    window.addEventListener("keydown", focusSearch);
    return () => window.removeEventListener("keydown", focusSearch);
  }, []);
  const list = (
    <nav className="navgroup" aria-label="Phòng học">
      {nav.map(([href, label, Icon]) =>
        !admin && href === "/admin" ? null : (
          <div key={href} className="contents">
            {href === "/vocabulary" && <small>Thư viện</small>}
            {href === "/games/pinyin" && <small>Thực hành</small>}
            {href === "/settings" && <small>Tài khoản</small>}
            <Link
              aria-current={path.startsWith(href) ? "page" : undefined}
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
    </nav>
  );
  return (
    <MediaSettings.Provider value={prefs}>
      <div
        data-sidebar={sidebar}
        data-shortcuts={shortcuts}
        style={{ "--zh": prefs.fontSize + "px" } as React.CSSProperties}
      >
        <aside className="sidebar" id="learning-sidebar" inert={!sidebar}>
          <Brand />
          {list}
        </aside>
        <div className="stage">
          <header className="top between">
            <div className="desktop menu-tools">
              <button
                type="button"
                className="icon"
                aria-controls="learning-sidebar"
                aria-expanded={sidebar}
                aria-label={sidebarLabel}
                title={sidebarLabel}
                onClick={() => {
                  showSidebar(!sidebar);
                  rememberMenu("sidebar", !sidebar);
                }}
              >
                {sidebar ? <PanelLeftClose /> : <PanelLeftOpen />}
              </button>
              {!sidebar && (
                <Link className="mobile-brand" href="/dashboard">
                  Kine<b>HSK</b>
                </Link>
              )}
            </div>
            <div className="mobile">
              <Sheet open={opened} onOpenChange={set}>
                <SheetTrigger className="icon" aria-label="Mở menu">
                  <Menu />
                </SheetTrigger>
                <SheetContent side="bottom" className="learning-menu">
                  <div className="menu-heading">
                    <SheetTitle>Menu KineHSK</SheetTitle>
                    <button
                      type="button"
                      className="shortcut-toggle"
                      aria-controls="learning-shortcuts"
                      aria-expanded={shortcuts}
                      onClick={() => {
                        showShortcuts(!shortcuts);
                        rememberMenu("shortcuts", !shortcuts);
                        set(false);
                      }}
                    >
                      {shortcuts ? <PanelBottomClose /> : <PanelBottomOpen />}
                      {shortcuts ? "Ẩn lối tắt" : "Hiện lối tắt"}
                    </button>
                  </div>
                  <SheetDescription className="sr-only">
                    Chọn trang học, thư viện, thực hành hoặc tài khoản.
                  </SheetDescription>
                  {list}
                </SheetContent>
              </Sheet>
              <Link className="mobile-brand" href="/dashboard">
                Kine<b>HSK</b>
              </Link>
            </div>
            <form role="search" action="/dictionary" className="search row">
              <button className="icon" aria-label="Tìm từ">
                <Search />
              </button>
              <input
                ref={field}
                name="q"
                maxLength={100}
                placeholder="Tìm chữ Hán, Pinyin, nghĩa Việt…"
                aria-label="Tra từ nhanh"
              />
              <kbd aria-hidden="true">Ctrl K</kbd>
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
        <nav
          className="bottom"
          id="learning-shortcuts"
          aria-label="Lối tắt"
          hidden={!shortcuts}
        >
          {nav
            .filter(([href]) =>
              [
                "/dashboard",
                "/learn",
                "/review",
                "/dictionary",
                "/settings",
              ].includes(href),
            )
            .map(([href, label, Icon]) => {
              return (
                <Link
                  key={href}
                  aria-current={path.startsWith(href) ? "page" : undefined}
                  href={href}
                  className={path.startsWith(href) ? "active" : ""}
                >
                  {href === "/settings" ? <UserRound /> : <Icon />}
                  {href === "/settings" ? "Hồ sơ" : label}
                </Link>
              );
            })}
        </nav>
      </div>
    </MediaSettings.Provider>
  );
}
