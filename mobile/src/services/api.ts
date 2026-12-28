import * as Crypto from "expo-crypto";
import * as Secure from "expo-secure-store";
import * as Browser from "expo-web-browser";
import { readCode, signInURL } from "../links";
import {
  type MobileRelease,
  type Personal,
  type Sense,
  type Settings,
  type User,
} from "../types/model";
import { host } from "../../generated/origin";

export { host };

export class HttpError extends Error {
  constructor(
    message: string,
    public status: number,
  ) {
    super(message);
  }
}

export function message(e: unknown) {
  return e instanceof HttpError
    ? e.message
    : "Chưa kết nối được. Kiểm tra mạng và thử lại.";
}

export const uid = () => Crypto.randomUUID();

async function call<T>(path: string, options: RequestInit = {}): Promise<T> {
  const controller = new AbortController();
  const timer = setTimeout(
    () => controller.abort(),
    path === "/api/auth/session" ? 10000 : 24000,
  );
  try {
    const response = await fetch(host + path, {
      ...options,
      credentials: "include",
      signal: controller.signal,
    });
    if (!response.ok) {
      const body = await response.json().catch(() => null);
      throw new HttpError(
        body?.error?.message || "Chưa thể xử lý yêu cầu. Hãy thử lại.",
        response.status,
      );
    }
    return (await response.json()) as T;
  } finally {
    clearTimeout(timer);
  }
}

export async function api<T>(
  path: string,
  body?: unknown,
  method = body ? "POST" : "GET",
): Promise<T> {
  const result = await call<{ data: T }>("/api/v1/" + path, {
    method,
    headers: {
      "x-kine": "1",
      "Content-Type": "application/json",
      "Cache-Control": "no-store",
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  return result.data;
}

export async function session() {
  const user = await call<{ user?: User } | null>("/api/auth/session");
  return user?.user?.id ? user.user : null;
}

async function form(action: string, params: Record<string, string>) {
  const { csrfToken } = await call<{ csrfToken: string }>("/api/auth/csrf");
  const body = Object.entries({
    ...params,
    csrfToken,
    callbackUrl: host + "/dashboard",
  })
    .map(([k, v]) => k + "=" + encodeURIComponent(v))
    .join("&");
  return call<{ url: string }>("/api/auth/" + action, {
    method: "POST",
    headers: {
      "Content-Type": "application/x-www-form-urlencoded",
      "X-Auth-Return-Redirect": "1",
    },
    body,
  });
}

export async function login(params: Record<string, string>) {
  const result = await form("callback/credentials", params);
  if (!result.url || /[?&]error=/.test(result.url))
    throw new HttpError(
      params.guest
        ? "Chưa mở được phiên khách. Hãy thử lại."
        : params.mobileCode
          ? "Liên kết đã hết hạn. Hãy kết nối lại."
          : "Kiểm tra email và mật khẩu của bạn.",
      401,
    );
  const user = await session();
  if (!user) throw new HttpError("Chưa lưu được phiên đăng nhập.", 401);
  return user;
}

export async function logout() {
  await form("signout", {});
  if (await session()) throw new HttpError("Chưa đăng xuất được.", 409);
}

// Prevent duplicate code redemption when both openAuthSessionAsync and Linking fire for the same callback.
let connecting: Promise<User | undefined> | null = null;

export async function mobileInfo() {
  return api<{ connect: number; latest?: MobileRelease }>(
    "mobile?_t=" + Date.now(),
  ).catch((err) => {
    if (err instanceof HttpError && [401, 404].includes(err.status))
      return null;
    throw err;
  });
}

export async function loadSettings(): Promise<Settings> {
  try {
    return await api<Settings>("me/settings");
  } catch (e) {
    if (e instanceof HttpError && e.status === 404) {
      // Fallback for older web deployments that only expose PATCH me/settings.
      return api<Settings>("me/settings", {}, "PATCH");
    }
    throw e;
  }
}

export async function browserLogin() {
  const capability = await mobileInfo();
  if (capability?.connect !== 1) return null;
  const verifier = Array.from(await Crypto.getRandomBytesAsync(32))
    .map((v) => v.toString(16).padStart(2, "0"))
    .join("");
  const challenge = await Crypto.digestStringAsync(
    Crypto.CryptoDigestAlgorithm.SHA256,
    verifier,
  );
  await Secure.setItemAsync(
    "kine.verifier",
    JSON.stringify({ verifier, at: Date.now() }),
  );
  const redirect = "/mobile/connect?challenge=" + challenge;
  const r = await Browser.openAuthSessionAsync(host + redirect, signInURL);
  if (r.type === "success") return finishConnect(r.url);
}

export function finishConnect(uri: string) {
  const mobileCode = readCode(uri);
  if (!mobileCode) return Promise.resolve(undefined);
  if (connecting) return connecting;
  connecting = (async () => {
    const raw = await Secure.getItemAsync("kine.verifier");
    if (!raw) return undefined;
    await Secure.deleteItemAsync("kine.verifier");
    const { verifier, at } = JSON.parse(raw) as {
      verifier: string;
      at: number;
    };
    if (Date.now() - at > 600000)
      throw new HttpError("Vui lòng bắt đầu kết nối lại.", 401);
    return login({ mobileCode, verifier });
  })().finally(() => {
    connecting = null;
  });
  return connecting;
}

export async function loadNotebook(): Promise<Personal> {
  try {
    return await api<Personal>("me/mobile");
  } catch (e) {
    if (!(e instanceof HttpError && e.status === 404)) throw e;
  }
  // Older servers only include notes and past typing errors in the user's own export.
  const { words, pronunciation, typingMistakes, settings } =
    await api<Personal>("me/export");
  // Legacy exports carry only IDs. Resolve missing words in small batches.
  const pending = typingMistakes.filter(
    (x) =>
      !x.resolvedAt &&
      !words.some((w) => w.sense.id === x.cardId) &&
      !pronunciation.some((p) => p.id === x.cardId),
  );
  for (let i = 0; i < pending.length; i += 5) {
    await Promise.all(
      pending.slice(i, i + 5).map(async (x) => {
        x.card = await api<Sense>(
          "words/" + encodeURIComponent(x.cardId),
        ).catch(() => undefined);
      }),
    );
  }
  return { words, pronunciation, typingMistakes, settings };
}
