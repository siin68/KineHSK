import { notFound } from "next/navigation";
import { learner } from "@/server/auth";
import { lesson } from "@/server/services/catalog";
import { memoryWords } from "@/server/services/memory";
import { MemoryPractice } from "@/features/lesson/memory";
import { Empty } from "@/components/common";

export default async function MemoryPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const user = await learner("/memory/" + slug);
  const item = await lesson(slug);
  if (!item) notFound();
  const words = memoryWords(item);
  if (!words.length)
    return (
      <main className="focus">
        <h1>Nhớ từ, nói câu</h1>
        <Empty
          text="Bài này chưa có câu mẫu phù hợp."
          href={"/learn/" + item.slug}
          action="Về bài học"
        />
      </main>
    );
  const { audioRate, voice, showPinyin, fontSize, timezone } = user.settings;
  return (
    <MemoryPractice
      key={item.id + user.id}
      words={words}
      slug={item.slug}
      title={item.title}
      lessonId={item.lessonId}
      userId={user.id}
      versionId={item.id}
      prefs={{ audioRate, voice, showPinyin, fontSize, timezone }}
    />
  );
}
