import Image from "next/image";
import { Check } from "lucide-react";
import { goals, goalTracks, type Goal } from "@/lib/validation";
import styles from "./goal-picker.module.css";

const details: Record<Goal, string> = {
  "Giao tiếp": "Trò chuyện hằng ngày",
  "Thi HSK": "Từ vựng và đề thi",
  "Đi làm": "Trao đổi ở văn phòng",
  "Nhà máy": "Giao tiếp tại xưởng",
};

export function TopicArt({ goal }: { goal: Goal }) {
  return (
    <span
      className={styles.art}
      data-topic={goalTracks[goal]}
      aria-hidden="true"
    >
      <Image src="/topics.png" width={256} height={256} alt="" />
    </span>
  );
}

export function GoalPicker({
  value,
  onChange,
  disabled,
  compact = false,
}: {
  value: string[];
  onChange: (selected: Goal[]) => void;
  disabled?: boolean;
  compact?: boolean;
}) {
  const selected = value.filter((item): item is Goal =>
    goals.some((g) => g === item),
  );
  return (
    <div
      className={styles.grid}
      role="group"
      aria-label="Mục tiêu học"
      data-compact={compact}
    >
      {goals.map((g) => {
        const active = selected.includes(g);
        return (
          <button
            key={g}
            className={styles.choice}
            type="button"
            aria-pressed={active}
            disabled={disabled}
            onClick={() =>
              onChange(
                active
                  ? selected.filter((item) => item !== g)
                  : [...selected, g],
              )
            }
          >
            <TopicArt goal={g} />
            <span className={styles.copy}>
              <b>{g}</b>
              <small>{details[g]}</small>
            </span>
            <span className={styles.check} aria-hidden="true">
              {active && <Check strokeWidth={3} />}
            </span>
          </button>
        );
      })}
    </div>
  );
}
