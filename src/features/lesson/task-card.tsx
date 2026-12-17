import Image from "next/image";
import type { ReactNode } from "react";

export function TaskCard({
  className = "",
  children,
}: {
  className?: string;
  children: ReactNode;
}) {
  return (
    <section className={"panel task stack " + className}>
      <Image
        src="/song-li.png"
        alt=""
        fill
        sizes="(max-width: 808px) 100vw, 760px"
        className="task-landscape"
      />
      {children}
    </section>
  );
}
