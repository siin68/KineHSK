import { revalidatePath } from "next/cache";
import { NextRequest } from "next/server";
import { z } from "zod";
import pino from "pino";
import { current } from "@/server/auth";
import { createAccount, resetPassword } from "@/server/auth/accounts";
import { db } from "@/server/repositories/db";
import {
  abandon,
  attempt,
  begin,
  navigate,
  recordAnswer,
  submit,
} from "@/server/services/attempts";
import {
  character,
  coverage,
  lesson,
  search,
  word,
} from "@/server/services/catalog";
import {
  activity,
  preferences,
  exportData,
  forget,
  notebook,
  books,
  save,
  restorePersonal,
} from "@/server/services/personal";
import { rate, due } from "@/server/services/reviews";
import { stats } from "@/server/services/stats";
import { gameLobby, getRound, play, starter } from "@/server/services/pinyin";
import release from "@/lib/android-release.json";
import { advancePage, playAdvance } from "@/server/services/advance";
import { memoryAction } from "@/server/services/memory";
import {
  pronunciationResult,
  pronunciationList,
} from "@/server/services/pronunciation";
import { analyzeChineseText } from "@/server/services/cvdict";
import { check, Problem, permit, throttle } from "@/server/services/security";
const logger = pino({ redact: ["password", "token", "audio", "answer"] });
const noStore = { "Cache-Control": "private, no-store" };
async function payload(req: NextRequest) {
  if (req.method === "GET") return {};
  const origin = req.headers.get("origin");
  check(
    !origin || origin === new URL(process.env.AUTH_URL || req.url).origin,
    403,
    "Nguồn gửi không hợp lệ.",
  );
  check(
    req.headers.get("content-type")?.split(";")[0] === "application/json" &&
      req.headers.get("x-kine") === "1",
    403,
    "Yêu cầu thiếu xác thực.",
  );
  const ceiling =
    req.nextUrl.pathname.includes("/imports") ||
    req.nextUrl.pathname.endsWith("/restore")
      ? 2_000_000
      : 100_000;
  const reader = req.body?.getReader();
  if (!reader) return {};
  const chunks = [];
  let size = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.length;
    check(size <= ceiling, 400, "Tệp quá lớn.");
    chunks.push(value);
  }
  try {
    return JSON.parse(Buffer.concat(chunks).toString("utf8")) as unknown;
  } catch {
    throw new Problem(400, "JSON không hợp lệ.");
  }
}
async function execute(req: NextRequest, path: string[]) {
  const method = req.method,
    [root, key, op, extra] = path;
  const q = Object.fromEntries(req.nextUrl.searchParams),
    body = await payload(req);
  const route = method + " " + path.join("/");
  if (route === "GET health") {
    await db.$queryRaw`SELECT 1`;
    return { ok: true };
  }
  if (route === "GET mobile")
    return {
      connect: 1,
      latest: {
        version: release.version,
        versionCode: release.versionCode,
      },
    };
  if (route === "POST register" || route === "POST recovery") {
    await throttle("signup", 35);
    if (root === "recovery") return resetPassword(body);
    const prior = await current();
    return createAccount(body, prior?.guest ? prior.id : undefined);
  }
  if (route === "GET courses")
    return db.course.findMany({ where: { status: "PUBLISHED" } });
  if (method === "GET" && root === "courses" && key && op === "units")
    return db.unit.findMany({
      where: {
        courseId: key,
        status: "PUBLISHED",
        course: { status: "PUBLISHED" },
      },
      orderBy: { position: "asc" },
    });
  if (route === "GET words") return search(q);
  if (method === "GET" && key && !op) {
    if (root === "words") return word(key);
    if (root === "characters") return character(key);
    if (root === "lessons") return lesson(key);
  }
  const user = await current();
  check(user, 401, "Phiên đã hết hạn. Hãy đăng nhập lại.");
  const uid = user.id;
  if (route === "GET me/mobile") {
    const { saved } = await import("@/server/services/personal");
    const { typingList } = await import("@/server/services/pinyin-mistakes");
    const [words, pronunciation, typingMistakes] = await Promise.all([
      saved(uid),
      pronunciationList(uid),
      typingList(uid),
    ]);
    return {
      settings: user.settings,
      role: user.role,
      words,
      pronunciation,
      typingMistakes,
    };
  }
  if (route === "POST me/pronunciation") return pronunciationResult(uid, body);
  if (route === "GET me/pronunciation") return pronunciationList(uid);
  if (route === "POST me/memory") return memoryAction(uid, body);
  if (route === "POST reader/analyze") {
    await throttle("reader:" + uid, 30);
    const { text } = z
      .object({ text: z.string().trim().min(1).max(1200) })
      .strict()
      .parse(body);
    return analyzeChineseText(text);
  }
  if (route === "POST me/advance") return playAdvance(uid, body);
  if (method === "GET" && root === "me" && key === "advance" && op && !extra)
    return advancePage(uid, op);
  if (route === "GET me/pinyin") return gameLobby(uid);
  if (route === "GET me/pinyin/starter") return starter();
  if (route === "POST me/pinyin") return play(uid, body);
  if (method === "GET" && root === "me" && key === "pinyin" && op && !extra)
    return getRound(uid, op);
  if (route === "POST tutor") {
    check(!user.guest, 403);
    return (await import("@/server/services/tutor")).tutor(uid, body);
  }
  if (root === "admin") {
    permit(user);
    if (route === "GET admin/coverage") return coverage();
    if (key === "imports") await throttle("import" + uid, 15);
    const result = await (
      await import("@/server/services/admin")
    ).admin(user, method, path.slice(1), body, q);
    if (extra === "publish" || extra === "archive" || extra === "rollback") {
      revalidatePath("/");
      revalidatePath("/sources");
      revalidatePath("/learn");
    }
    return result;
  }
  if (route === "GET me/dashboard") return stats(uid);
  if (route === "GET me/progress")
    return stats(
      uid,
      z.coerce.number().int().min(1).max(366).default(30).parse(q.days),
    );
  if (route === "GET me/settings") return user.settings;
  if (route === "PATCH me/settings") return preferences(uid, body);
  if (route === "GET me/export") return exportData(uid);
  if (route === "POST me/restore") return restorePersonal(uid, body);
  if (route === "DELETE me/account") return forget(uid, body);
  if (route === "POST me/events") return activity(uid, body);
  if (route === "GET me/saved-words")
    return (
      await db.savedWord.findMany({
        where: { userId: uid, sense: { reviewStatus: "PUBLISHED" } },
        select: { senseId: true },
      })
    ).map((w) => w.senseId);
  if (
    root === "me" &&
    key === "saved-words" &&
    op &&
    ["POST", "DELETE"].includes(method)
  )
    return save(uid, op, body, method === "DELETE");
  if (route === "POST me/notebooks") return notebook(uid, body);
  if (route === "GET me/notebooks") return books(uid);
  if (
    root === "me" &&
    key === "lessons" &&
    op &&
    extra === "progress" &&
    method === "PUT"
  ) {
    const item = await db.attempt.findFirst({
      where: {
        userId: uid,
        lesson: { lessonId: op },
        status: "OPEN",
        mode: "lesson",
      },
    });
    check(item, 404, "Không có lượt học đang mở.");
    return navigate(uid, item.id, body);
  }
  if (route === "GET reviews/due") return due(uid, q.book);
  if (
    root === "reviews" &&
    key &&
    method === "POST" &&
    ["rate", "undo"].includes(op)
  )
    return rate(uid, key, body, op === "undo");
  if (route === "POST attempts") return begin(uid, body);
  if (root === "attempts" && key) {
    if (!op && method === "GET") return attempt(uid, key);
    if (op === "answers" && method === "POST")
      return recordAnswer(uid, key, body);
    if (op === "submit" && method === "POST") return submit(uid, key, body);
    if (op === "abandon" && method === "POST") return abandon(uid, key);
    if (op === "progress" && method === "PUT") return navigate(uid, key, body);
  }
  throw new Problem(404, "Không tìm thấy địa chỉ này.");
}
async function route(
  req: NextRequest,
  context: { params: Promise<{ path: string[] }> },
) {
  const requestId = crypto.randomUUID();
  try {
    const { path } = await context.params;
    const data = await execute(req, path);
    check(data !== null, 404, "Không tìm thấy nội dung.");
    return Response.json({ data, meta: { requestId } }, { headers: noStore });
  } catch (error) {
    const form =
      error instanceof z.ZodError
        ? z.flattenError(error).fieldErrors
        : undefined;
    const code =
      error && typeof error === "object" && "code" in error ? error.code : "";
    const status =
      error instanceof Problem
        ? error.status
        : form
          ? 400
          : code === "P2002"
            ? 409
            : code === "P2025"
              ? 404
              : 500;
    const message =
      error instanceof Problem
        ? error.message
        : form
          ? "Dữ liệu chưa hợp lệ. Kiểm tra lại các trường."
          : status === 409
            ? "Dữ liệu đã tồn tại hoặc không thể sử dụng."
            : status === 404
              ? "Không tìm thấy dữ liệu."
              : "Chưa thể lưu hoặc tải dữ liệu. Hãy thử lại.";
    if (status >= 500)
      logger.error(
        {
          requestId,
          status,
          kind: error instanceof Error ? error.name : "unknown",
        },
        "api",
      );
    return Response.json(
      {
        error: {
          code: "HTTP_" + status,
          message,
          requestId,
          fieldErrors: form,
          state: error instanceof Problem ? error.state : undefined,
        },
      },
      { status, headers: noStore },
    );
  }
}
export {
  route as GET,
  route as POST,
  route as PATCH,
  route as PUT,
  route as DELETE,
};
