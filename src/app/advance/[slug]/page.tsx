import { learner } from "@/server/auth";
import { advancePage } from "@/server/services/advance";
import { Challenge } from "@/features/lesson/challenge";
import { Empty } from "@/components/common";

export default async function Advance({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const user = await learner("/advance/" + slug);
  const data = await advancePage(user.id, slug);
  if (!data)
    return (
      <main className="focus">
        <h1>Học vượt</h1>
        <Empty text="Không có cấp tiếp theo cho bài này. Bạn có thể chọn lộ trình khác." />
      </main>
    );
  return <Challenge key={data.revision} data={data} />;
}
