"use client";
import { useState } from "react";
export function Connect({ confirm }: { confirm: () => Promise<string> }) {
  const [url, setUrl] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);
  return url ? (
    <a className="btn primary" href={url}>
      Trở về KineHSK Mobile
    </a>
  ) : (
    <>
      {error && (
        <p role="alert">Chưa kết nối được. Hãy mở lại ứng dụng và thử lại.</p>
      )}
      <button
        style={{
          padding: 16,
          borderRadius: 16,
          background: "#bc3825",
          color: "#fff",
          fontWeight: 700,
        }}
        type="button"
        disabled={busy}
        onClick={async () => {
          setBusy(true);
          try {
            const link = "kinehskmobile://connect?code=" + (await confirm());
            setUrl(link);
            window.location.assign(link);
          } catch {
            setError(true);
          } finally {
            setBusy(false);
          }
        }}
      >
        {busy ? "Đang kết nối…" : "Cho phép đăng nhập trên điện thoại"}
      </button>
    </>
  );
}
