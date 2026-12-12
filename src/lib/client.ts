import { toast } from "sonner";
export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}
export async function api<T = unknown>(
  path: string,
  body?: unknown,
  method = body === undefined ? "GET" : "POST",
): Promise<T> {
  const res = await fetch("/api/v1/" + path, {
    method,
    headers: { "Content-Type": "application/json", "x-kine": "1" },
    cache: "no-store",
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  if (!res.headers.get("content-type")?.includes("application/json"))
    throw new ApiError(res.status, "Không kết nối được máy chủ.");
  const data = await res.json();
  if (!res.ok)
    throw new ApiError(
      res.status,
      data.error.message +
        (res.status >= 500 ? " · " + data.error.requestId : ""),
    );
  return data.data;
}
export const message = (e: unknown) =>
  e instanceof ApiError
    ? e.message
    : "Không kết nối được. Hãy kiểm tra mạng và thử lại.";
export const notify = (e: unknown) => toast.error(message(e));
export function download(name: string, text: string) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(
    new Blob([text], {
      type: name.endsWith(".csv")
        ? "text/csv;charset=utf-8"
        : "application/json",
    }),
  );
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
