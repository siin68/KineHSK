import Link from "next/link";
import { BookOpen, ChevronLeft } from "lucide-react";
export function Brand() {
  return (
    <Link href="/" className="brand" aria-label="KineHSK trang chủ">
      <span>
        <BookOpen size={23} strokeWidth={2.25} />
      </span>
      Kine<b>HSK</b>
    </Link>
  );
}
export function Heading({
  title,
  sub,
  back,
  children,
}: {
  title: string;
  sub?: string;
  back?: string;
  children?: React.ReactNode;
}) {
  return (
    <header className="heading">
      {back && (
        <Link className="textlink" href={back}>
          <ChevronLeft size={18} />
          Quay lại
        </Link>
      )}
      <div className="between">
        <h1>{title}</h1>
        {children}
      </div>
      {sub && <p>{sub}</p>}
    </header>
  );
}
export function Empty({
  text,
  href = "/learn",
  action = "Xem lộ trình",
}: {
  text: string;
  href?: string;
  action?: string;
}) {
  return (
    <div className="panel empty stack">
      <p>{text}</p>
      <Link className="btn alt" href={href}>
        {action}
      </Link>
    </div>
  );
}
