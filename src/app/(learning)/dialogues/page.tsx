import { Skills } from "@/features/work/skills";
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ lesson?: string; tab?: string }>;
}) {
  const params = await searchParams;
  return (
    <Skills kind="dialogues" slug={params.lesson} initialTab={params.tab} />
  );
}
