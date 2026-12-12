import Link from "next/link";
export default function Missing() {
  return (
    <main className="wrap stack">
      <h1>Chưa tìm thấy nội dung</h1>
      <Link className="btn" href="/">
        Về trang chủ
      </Link>
    </main>
  );
}
