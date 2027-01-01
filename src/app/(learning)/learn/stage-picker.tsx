"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  createContext,
  useContext,
  useTransition,
  type ComponentProps,
  type ReactNode,
} from "react";
import { api } from "@/lib/client";
import styles from "./stages.module.css";

const Navigate = createContext<((href: string) => void) | null>(null);

function extractTopLevelTrack(href: string): string | null {
  try {
    const url = new URL(href, "https://kine.local");
    if (url.pathname !== "/learn") return null;
    if (url.searchParams.has("level") || url.searchParams.has("standard")) {
      return null;
    }
    return url.searchParams.get("track");
  } catch {
    return null;
  }
}

export function StagePicker({ children }: { children: ReactNode }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  return (
    <Navigate.Provider
      value={(href) => {
        const chosenTrack = extractTopLevelTrack(href);
        if (chosenTrack) {
          void api("me/settings", { track: chosenTrack }, "PATCH").catch(
            () => {},
          );
        }
        start(() => router.push(href, { scroll: false }));
      }}
    >
      <div className={styles.browser}>
        {pending && (
          <div role="status" className={styles.wait}>
            Đang tải lộ trình…
          </div>
        )}
        <div className="stack" inert={pending} aria-busy={pending}>
          {children}
        </div>
      </div>
    </Navigate.Provider>
  );
}

export function StageLink({
  href,
  ...props
}: Omit<ComponentProps<typeof Link>, "href"> & { href: string }) {
  const navigate = useContext(Navigate);
  return (
    <Link
      {...props}
      href={href}
      onNavigate={(event) => {
        if (navigate) {
          event.preventDefault();
          navigate(href);
        }
      }}
    />
  );
}
