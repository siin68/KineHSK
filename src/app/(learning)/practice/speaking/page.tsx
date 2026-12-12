import { Skills } from "@/features/work/skills";
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ lesson?: string }>;
}) {
  return <Skills kind="speaking" slug={(await searchParams).lesson} />;
}
