"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState, useRef } from "react";
import {
  BookOpen,
  Compass,
  Gamepad2,
  Layers,
  Menu,
  NotebookPen,
  PanelBottomClose,
  PanelBottomOpen,
  PanelLeftClose,
  PanelLeftOpen,
  Route,
  Search,
  Settings2,
  Shield,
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

const primaryNav = [
  {
    href: "/dashboard",
    label: "Học",
    icon: Compass,
    matches: ["/dashboard", "/learn"],
  },
  {
    href: "/practice",
    label: "Ôn & Luyện",
    icon: Layers,
    matches: ["/practice", "/review", "/dialogues", "/exams", "/games"],
  },
  {
    href: "/dictionary",
    label: "Tra cứu",
    icon: BookOpen,
    matches: ["/dictionary", "/vocabulary", "/words", "/hanzi", "/notebook"],
  },
  {
    href: "/progress",
    label: "Tôi",
    icon: UserRound,
    matches: ["/progress", "/settings"],
  },
] as const;

const quickNav = [
  ["/learn?track=all", "Lộ trình", Route],
  ["/review", "Ôn thẻ", Layers],
  ["/games/pinyin", "Thắp đèn Pinyin", Gamepad2],
  ["/notebook", "Sổ tay", NotebookPen],
  ["/settings", "Cài đặt", Settings2],
] as const;

function matchesPath(path: string, prefixes: readonly string[]) {
  return prefixes.some((p) => path === p || path.startsWith(p + "/"));
}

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
  dueCount = 0,
  children,
}: {
  initialSidebar: boolean;
  initialShortcuts: boolean;
  name: string;
  admin: boolean;
  guest: boolean;
  prefs: UserSettings;
  dueCount?: number;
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

  const badgeText = dueCount > 99 ? "99+" : String(dueCount);

  const list = (
    <nav className="navgroup" aria-label="Phòng học">
      {primaryNav.map(({ href, label, icon: Icon, matches }) => {
        const active = matchesPath(path, matches);
        return (
          <Link
            key={href}
            aria-current={active ? "page" : undefined}
            onClick={() => set(false)}
            className={"navlink " + (active ? "active" : "")}
            href={href}
          >
            <Icon />
            <span className="grow">{label}</span>
            {href === "/practice" && dueCount > 0 && (
              <span
                className="nav-badge"
                aria-label={dueCount + " thẻ đến hạn"}
              >
                {badgeText}
              </span>
            )}
          </Link>
        );
      })}
      <small>Mở nhanh</small>
      {quickNav.map(([href, label, Icon]) => {
        const base = href.split("?")[0];
        const active = path === base;
        return (
          <Link
            key={href}
            aria-current={active ? "page" : undefined}
            onClick={() => set(false)}
            className={"navlink " + (active ? "active" : "")}
            href={href}
          >
            <Icon />
            {label}
          </Link>
        );
      })}
      {admin && (
        <>
          <small>Hệ thống</small>
          <Link
            aria-current={path.startsWith("/admin") ? "page" : undefined}
            onClick={() => set(false)}
            className={"navlink " + (path.startsWith("/admin") ? "active" : "")}
            href="/admin"
          >
            <Shield />
            Quản trị
          </Link>
        </>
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
                    Chọn khu vực học, ôn luyện, tra cứu hoặc cá nhân.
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
          {primaryNav.map(({ href, label, icon: Icon, matches }) => {
            const active = matchesPath(path, matches);
            return (
              <Link
                key={href}
                aria-current={active ? "page" : undefined}
                href={href}
                className={active ? "active" : ""}
              >
                <span className="bottom-icon">
                  <Icon />
                  {href === "/practice" && dueCount > 0 && (
                    <span className="nav-badge bottom-badge">{badgeText}</span>
                  )}
                </span>
                {label}
              </Link>
            );
          })}
        </nav>
      </div>
    </MediaSettings.Provider>
  );
}
