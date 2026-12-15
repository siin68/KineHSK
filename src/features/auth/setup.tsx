"use client";
import type { UserSettings } from "@/generated/prisma/client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  Check,
  School,
  Building2,
  Factory,
  Languages,
  BookOpen,
  AudioLines,
  MessagesSquare,
  Sprout,
} from "lucide-react";
import { ThemeToggle } from "@/components/providers";
import { Brand } from "@/components/common";
import { Progress } from "@/components/ui/progress";
import { Begin } from "@/features/lesson/actions";
import { tracks } from "@/lib/validation";
import { api, message } from "@/lib/client";
export function Setup({
  prefs,
  recommend,
}: {
  prefs: UserSettings;
  recommend?: string;
}) {
  const router = useRouter();
  const [form, set] = useState({
    ...prefs,
    onboarding: recommend ? 3 : prefs.onboarding % 4,
    track:
      recommend === "hanzi" || recommend === "pinyin" ? recommend : prefs.track,
  });
  const [pending, wait] = useState(false),
    [error, err] = useState("");
  const step = form.onboarding;
  async function update(data: Partial<UserSettings>) {
    wait(true);
    err("");
    try {
      await api("me/settings", data, "PATCH");
      set({ ...form, ...data });
      if (data.onboarding === 4) router.push("/dashboard");
    } catch (e) {
      err(message(e));
    } finally {
      wait(false);
    }
  }
  const options =
    step === 0
      ? ["Giao tiếp", "Thi HSK", "Đi làm", "Nhà máy"]
      : step === 1
        ? ["Bắt đầu từ số 0", "Đã biết Pinyin"]
        : Object.values(tracks);
  return (
    <main className="focus setup">
      <div className="between">
        <Brand />
        <div className="row">
          <ThemeToggle />
          <Link href="/dashboard" className="textlink">
            Lưu và thoát
          </Link>
        </div>
      </div>
      <div className="panel stack">
        <div className="eyebrow">
          <span /> Bước {step + 1} / 4
        </div>
        <Progress value={25 * (step + 1)} aria-label="Thiết lập" />
        <h1>
          {
            [
              "Bạn học tiếng Trung để làm gì?",
              "Bạn bắt đầu từ đâu?",
              "Kiểm tra đầu vào",
              "Chọn lộ trình đầu tiên",
            ][step]
          }
        </h1>
        {step === 2 ? (
          <>
            <p>
              12 câu về Pinyin, chữ Hán, nghe hiểu và cách dùng câu. Bạn có thể
              bỏ qua, hệ thống sẽ không tự công nhận kiến thức đã học.
            </p>
            <Begin examId="placement" label="Làm bài kiểm tra" />
          </>
        ) : (
          <div className="answers">
            {options.map((o, i) => {
              const Icon = (
                step === 0
                  ? [MessagesSquare, School, Building2, Factory]
                  : step === 1
                    ? [Sprout, AudioLines]
                    : [
                        AudioLines,
                        BookOpen,
                        MessagesSquare,
                        Languages,
                        Building2,
                        Factory,
                      ]
              )[i];
              const key = Object.keys(tracks)[i],
                picked =
                  step === 0
                    ? form.goal === o
                    : step === 1
                      ? form.knownPinyin === !!i
                      : form.track === key;
              return (
                <button
                  key={o}
                  disabled={pending}
                  className="option"
                  aria-pressed={picked}
                  onClick={() =>
                    update(
                      step === 0
                        ? {
                            goal: o,
                            track: ["daily", "hsk", "office", "factory"][i],
                          }
                        : step === 1
                          ? { knownPinyin: !!i }
                          : { track: key },
                    )
                  }
                >
                  <Icon />
                  <span className="grow">{o}</span>
                  {picked && <Check size={18} />}
                </button>
              );
            })}
          </div>
        )}
        {step === 1 && (
          <>
            <h3>Thời gian mỗi ngày</h3>
            <div className="rail">
              {[10, 15, 30, 45].map((n) => (
                <button
                  className={form.dailyGoalMinutes === n ? "active" : ""}
                  disabled={pending}
                  key={n}
                  onClick={() => update({ dailyGoalMinutes: n })}
                >
                  {n} phút
                </button>
              ))}
            </div>
          </>
        )}
        {step === 3 && (
          <p>
            Bạn có thể đổi chủ đề trong Cài đặt. Kết quả kiểm tra chỉ dùng để
            gợi ý.
          </p>
        )}
        {error && <p role="alert">{error}</p>}
        <div className="between">
          {step > 0 && (
            <button
              className="textlink"
              disabled={pending}
              onClick={() => update({ onboarding: step - 1 })}
            >
              Quay lại
            </button>
          )}
          <button
            className="btn ml-auto"
            disabled={pending}
            onClick={() =>
              update({
                onboarding: step + 1,
                ...(step === 2 && !form.knownPinyin
                  ? { track: "pinyin" }
                  : step === 3
                    ? { track: form.track }
                    : {}),
              })
            }
          >
            {step === 2 ? "Bỏ qua" : step === 3 ? "Bắt đầu học" : "Tiếp tục"}
          </button>
        </div>
      </div>
    </main>
  );
}
