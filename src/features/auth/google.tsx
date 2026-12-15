"use client";
import { useState } from "react";
import { signIn } from "next-auth/react";
import { ChevronDown, LoaderCircle } from "lucide-react";

function GoogleMark() {
  return (
    <svg viewBox="0 0 18 18" width="18" height="18" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M17.64 9.2c0-.64-.06-1.25-.16-1.84H9v3.48h4.84a4.14 4.14 0 0 1-1.8 2.72v2.25h2.91c1.7-1.57 2.69-3.88 2.69-6.61Z"
      />
      <path
        fill="#34A853"
        d="M9 18c2.43 0 4.47-.81 5.95-2.19l-2.91-2.25c-.81.54-1.84.86-3.04.86a5.4 5.4 0 0 1-5.07-3.74H.92v2.33A9 9 0 0 0 9 18Z"
      />
      <path
        fill="#FBBC05"
        d="M3.93 10.68A5.4 5.4 0 0 1 3.65 9c0-.58.1-1.15.28-1.68V4.99H.92a9 9 0 0 0 0 8.02l3.01-2.33Z"
      />
      <path
        fill="#EA4335"
        d="M9 3.58c1.32 0 2.51.45 3.44 1.35l2.58-2.58A8.66 8.66 0 0 0 9 0 9 9 0 0 0 .92 4.99l3.01 2.33A5.4 5.4 0 0 1 9 3.58Z"
      />
    </svg>
  );
}

export function GoogleButton({
  enabled,
  next,
  disabled = false,
}: {
  enabled: boolean;
  next: string;
  disabled?: boolean;
}) {
  const [pending, setPending] = useState(false);
  const [failed, setFailed] = useState(false);
  if (!enabled)
    return (
      <details className="provider-info">
        <summary className="btn google">
          <GoogleMark />
          Tiếp tục với Google <small>Chưa bật</small>
          <ChevronDown />
        </summary>
        <p>
          Máy chủ chưa cấu hình đăng nhập Google. Bạn có thể dùng email hoặc học
          thử với tư cách khách.
        </p>
      </details>
    );
  return (
    <div>
      <button
        type="button"
        className="btn google"
        disabled={pending || disabled}
        onClick={async () => {
          setFailed(false);
          setPending(true);
          try {
            await signIn("google", { redirectTo: next });
          } catch {
            setFailed(true);
            setPending(false);
          }
        }}
      >
        {pending ? <LoaderCircle className="animate-spin" /> : <GoogleMark />}
        {pending ? "Đang chuyển đến Google…" : "Tiếp tục với Google"}
      </button>
      {failed && <p role="alert">Chưa kết nối được với Google. Hãy thử lại.</p>}
    </div>
  );
}
