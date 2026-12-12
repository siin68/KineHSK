import { Skills } from "@/features/work/skills";
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ lesson?: string }>;
}) {
  return <Skills kind="listening" slug={(await searchParams).lesson} />;
}
