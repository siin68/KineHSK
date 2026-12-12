import { Skeleton } from "@/components/ui/skeleton";
export default function Loading() {
  return (
    <main className="wrap stack" role="status">
      <span>Đang tải bài học…</span>
      <Skeleton className="h-14" />
      <Skeleton className="h-60" />
      <Skeleton className="h-36" />
    </main>
  );
}
