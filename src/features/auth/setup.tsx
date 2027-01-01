"use client";
import type { UserSettings } from "@/generated/prisma/client";
import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Clock3,
  School,
  Building2,
  Factory,
  Languages,
  AudioLines,
  MessagesSquare,
  Sprout,
  ListChecks,
  Headphones,
  Route,
  ScanText,
} from "lucide-react";
import { ThemeToggle } from "@/components/providers";
import { Brand } from "@/components/common";
import { GoalPicker } from "@/components/goal-picker";
import { Begin } from "@/features/lesson/actions";
import { goalTracks, goals, tracks } from "@/lib/validation";
import { api, message } from "@/lib/client";
import styles from "./setup.module.css";

const steps = [
  [
    "Mục tiêu",
    "Bạn học tiếng Trung để làm gì?",
    "Chọn một hoặc nhiều mục tiêu để nhận gợi ý bài học phù hợp.",
  ],
  [
    "Trình độ",
    "Bạn bắt đầu từ đâu?",
    "Chọn mức hiện tại và quỹ thời gian bạn có thể dành cho mỗi ngày.",
  ],
  [
    "Đánh giá",
    "Kiểm tra đầu vào",
    "Làm 12 câu ngắn để tìm điểm bắt đầu. Bạn có thể bỏ qua và tự chọn lộ trình.",
  ],
  [
    "Lộ trình",
    "Bạn muốn học gì trước?",
    "Chọn một lộ trình ưu tiên. Các mục tiêu khác vẫn có trong Phòng học.",
  ],
];
const symbols = {
  pinyin: AudioLines,
  hsk: School,
  daily: MessagesSquare,
  hanzi: Languages,
  office: Building2,
  factory: Factory,
};
const levels = [
  { title: "Bắt đầu từ số 0", text: "Học âm và thanh điệu", Icon: Sprout },
  { title: "Đã biết Pinyin", text: "Luyện từ và mẫu câu", Icon: AudioLines },
];

export function Setup({
  prefs,
  recommend,
}: {
  prefs: UserSettings;
  recommend?: string;
}) {
  const router = useRouter();
  const suggestion =
    recommend === "hanzi" || recommend === "pinyin" ? recommend : null;
  const [form, set] = useState({
    ...prefs,
    onboarding: suggestion ? 3 : prefs.onboarding % steps.length,
    track: suggestion ?? prefs.track,
  });
  const step = form.onboarding;
  const [pending, wait] = useState(false);
  const [error, err] = useState("");
  const heading = useRef<HTMLHeadingElement>(null);
  const queue = useRef(Promise.resolve());
  const valid = !!form.goals.length;
  const matches = goals
    .filter((g) => form.goals.includes(g))
    .map((g) => goalTracks[g]);

  // Gửi theo thứ tự chạm để phản hồi cũ không ghi đè lựa chọn mới.
  function save(draft: UserSettings) {
    const { goals, knownPinyin, track, dailyGoalMinutes, onboarding } = draft;
    const request = queue.current.then(async () => {
      await api(
        "me/settings",
        { goals, knownPinyin, track, dailyGoalMinutes, onboarding },
        "PATCH",
      );
    });
    queue.current = request.catch(() => {});
    return request;
  }

  function change(data: Partial<UserSettings>) {
    const draft = { ...form, ...data };
    set(draft);
    err("");
    if (draft.goals.length) void save(draft).catch((e) => err(message(e)));
  }

  async function move(to: number, exit = false) {
    wait(true);
    err("");
    const draft = { ...form, onboarding: to };
    if (step === 2 && to === 3) {
      if (!form.knownPinyin) draft.track = "pinyin";
      else if (!matches.some((t) => t === form.track)) draft.track = matches[0];
    }
    try {
      await save(draft);
      if (exit || to === steps.length) {
        router.push("/dashboard");
        return;
      }
      set(draft);
      requestAnimationFrame(() => heading.current?.focus());
    } catch (e) {
      err(message(e));
    }
    wait(false);
  }

  return (
    <main className={styles.setup}>
      <header className="between">
        <Brand />
        <div className="row">
          <ThemeToggle />
          <button
            className="textlink"
            disabled={!valid || pending}
            onClick={() => move(step, true)}
          >
            Lưu và thoát
          </button>
        </div>
      </header>
      <div className={styles.frame}>
        <aside className={styles.journey}>
          <Image
            src="/song-li.png"
            fill
            sizes="(max-width: 800px) 1px, 900px"
            alt=""
          />
          <div className="eyebrow">Bước {step + 1} / 4</div>
          <ol aria-label="Thiết lập kế hoạch">
            {steps.map(([name], i) => (
              <li
                key={name}
                aria-current={i === step ? "step" : undefined}
                data-done={i < step}
              >
                <span>{i < step ? <Check size={17} /> : i + 1}</span>
                {name}
              </li>
            ))}
          </ol>
        </aside>
        <section className={styles.body}>
          <div>
            <h1 ref={heading} tabIndex={-1}>
              {steps[step][1]}
            </h1>
            <p>{steps[step][2]}</p>
          </div>
          {step === 0 && (
            <GoalPicker
              value={form.goals}
              disabled={pending}
              onChange={(goals) =>
                change({
                  goals,
                  ...(goals.length &&
                  !goals.some((g) => goalTracks[g] === form.track)
                    ? { track: goalTracks[goals[0]] }
                    : {}),
                })
              }
            />
          )}
          {step === 1 && (
            <>
              <div className={styles.options}>
                {levels.map(({ title, text, Icon }, i) => (
                  <button
                    key={title}
                    className="option"
                    disabled={pending}
                    aria-pressed={form.knownPinyin === !!i}
                    onClick={() => change({ knownPinyin: !!i })}
                  >
                    <Icon />
                    <span className="grow">
                      <b>{title}</b>
                      <small>{text}</small>
                    </span>
                    {form.knownPinyin === !!i && <Check />}
                  </button>
                ))}
              </div>
              <div>
                <h2 className="row">
                  <Clock3 size={19} />
                  Thời gian mỗi ngày
                </h2>
                <div className={styles.minutes}>
                  {[10, 15, 30, 45].map((n) => (
                    <button
                      key={n}
                      aria-pressed={form.dailyGoalMinutes === n}
                      disabled={pending}
                      onClick={() => change({ dailyGoalMinutes: n })}
                    >
                      {n} phút
                    </button>
                  ))}
                </div>
              </div>
            </>
          )}
          {step === 2 && (
            <div className={styles.exam}>
              <div className="row">
                <AudioLines />
                Pinyin và thanh điệu
              </div>
              <div className="row">
                <ScanText />
                Nhận diện chữ Hán
              </div>
              <div className="row">
                <Headphones />
                Nghe hiểu và cách dùng câu
              </div>
              <Begin examId="placement" label="Làm bài kiểm tra" />
            </div>
          )}
          {step === 3 && (
            <div className={styles.options}>
              <button
                className="option"
                disabled={pending}
                aria-pressed={form.track === "all"}
                onClick={() => change({ track: "all" })}
              >
                <Route />
                <span className="grow">
                  1 lộ trình trọn bộ
                  <small>Phát âm → Chữ Hán → HSK → Giao tiếp & Công việc</small>
                </span>
                {form.track === "all" && <Check />}
              </button>
              {(Object.keys(tracks) as Array<keyof typeof tracks>).map(
                (key) => {
                  const Icon = symbols[key];
                  const recommended =
                    suggestion === key ||
                    (!suggestion && !form.knownPinyin && key === "pinyin");
                  return (
                    <button
                      className="option"
                      key={key}
                      disabled={pending}
                      aria-pressed={form.track === key}
                      onClick={() => change({ track: key })}
                    >
                      <Icon />
                      <span className="grow">
                        {tracks[key]}
                        {recommended ? (
                          <small>Gợi ý cho bạn</small>
                        ) : (
                          matches.some((t) => t === key) && (
                            <small>Theo mục tiêu</small>
                          )
                        )}
                      </span>
                      {form.track === key && <Check />}
                    </button>
                  );
                },
              )}
            </div>
          )}
          {error && <p role="alert">{error} Hãy thử lưu lại.</p>}
          <div className={styles.actions}>
            {step === 0 ? (
              <span role="status" className="row">
                <ListChecks size={19} />
                {valid
                  ? "Đã chọn " + form.goals.length + " mục tiêu"
                  : "Chọn ít nhất 1 mục tiêu"}
              </span>
            ) : (
              <button
                className="textlink"
                disabled={pending}
                onClick={() => move(step - 1)}
              >
                <ArrowLeft />
                Quay lại
              </button>
            )}
            <button
              className={step === 2 ? "btn outline" : "btn"}
              disabled={pending || !valid}
              onClick={() => move(step + 1)}
            >
              {step === 2 ? "Bỏ qua" : step === 3 ? "Bắt đầu học" : "Tiếp tục"}
              <ArrowRight />
            </button>
          </div>
        </section>
      </div>
    </main>
  );
}
