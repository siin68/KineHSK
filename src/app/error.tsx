"use client";
export default function ErrorPage({ reset }: { reset: () => void }) {
  return (
    <main className="wrap stack">
      <h1>Chưa thể tải nội dung</h1>
      <p>Kiểm tra kết nối và thử lại.</p>
      <button className="btn" onClick={reset}>
        Thử lại
      </button>
    </main>
  );
}
