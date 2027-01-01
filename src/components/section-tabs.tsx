import Link from "next/link";
import styles from "./section-tabs.module.css";

export type SectionTab = {
  id: string;
  label: string;
  href: string;
};

export function SectionTabs({
  label,
  active,
  items,
}: {
  label: string;
  active: string;
  items: readonly SectionTab[];
}) {
  return (
    <nav className={styles.bar} aria-label={label}>
      {items.map((item) => (
        <Link
          key={item.id}
          href={item.href}
          className={styles.tab}
          aria-current={active === item.id ? "page" : undefined}
        >
          {item.label}
        </Link>
      ))}
    </nav>
  );
}

export function StudyTabs({ active }: { active: "today" | "all" | "tracks" }) {
  return (
    <SectionTabs
      label="Chuyển góc nhìn học"
      active={active}
      items={[
        { id: "today", label: "Học tiếp", href: "/dashboard" },
        { id: "all", label: "Bản đồ lộ trình", href: "/learn?track=all" },
        { id: "tracks", label: "Theo chủ đề", href: "/learn?view=topics" },
      ]}
    />
  );
}

export function LookupTabs({
  active,
}: {
  active: "dictionary" | "vocabulary" | "hanzi" | "notebook";
}) {
  return (
    <SectionTabs
      label="Khu vực Tra cứu"
      active={active}
      items={[
        { id: "dictionary", label: "Từ điển", href: "/dictionary" },
        { id: "vocabulary", label: "Từ vựng", href: "/vocabulary" },
        { id: "hanzi", label: "Chữ Hán & Bộ thủ", href: "/hanzi" },
        { id: "notebook", label: "Sổ tay", href: "/notebook" },
      ]}
    />
  );
}

export function MeTabs({ active }: { active: "progress" | "settings" }) {
  return (
    <SectionTabs
      label="Khu vực cá nhân"
      active={active}
      items={[
        { id: "progress", label: "Tiến độ", href: "/progress" },
        { id: "settings", label: "Cài đặt", href: "/settings" },
      ]}
    />
  );
}
