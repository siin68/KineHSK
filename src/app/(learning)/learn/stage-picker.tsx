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
import styles from "./stages.module.css";

const Navigate = createContext<((href: string) => void) | null>(null);

export function StagePicker({ children }: { children: ReactNode }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  return (
    <Navigate.Provider
      value={(href) => start(() => router.push(href, { scroll: false }))}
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
