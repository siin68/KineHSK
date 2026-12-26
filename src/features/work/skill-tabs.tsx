"use client";

import { useState, type ReactNode } from "react";
import styles from "./skill-tabs.module.css";

export type SkillTab = {
  id: string;
  label: string;
  badge?: string;
  content: ReactNode;
};

export function SkillTabs({
  label,
  tabs,
  initialTab,
}: {
  label: string;
  tabs: SkillTab[];
  initialTab?: string;
}) {
  const defaultId =
    tabs.find((t) => t.id === initialTab)?.id ?? tabs[0]?.id ?? "";
  const [active, setActive] = useState(defaultId);
  const current = tabs.find((t) => t.id === active) ?? tabs[0];

  return (
    <div className="stack">
      <div className={styles.tabs} role="tablist" aria-label={label}>
        {tabs.map((tab) => (
          <button
            key={tab.id}
            type="button"
            role="tab"
            aria-selected={current?.id === tab.id}
            className={styles.tab}
            onClick={() => setActive(tab.id)}
          >
            <span>{tab.label}</span>
            {tab.badge && <span className={styles.badge}>{tab.badge}</span>}
          </button>
        ))}
      </div>
      {current && <div role="tabpanel">{current.content}</div>}
    </div>
  );
}
