import { HanziDetail } from "@/features/hanzi/detail";
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ char?: string; group?: string }>;
}) {
  const { char, group } = await searchParams;
  return (
    <HanziDetail char={char || group?.[0] || "你"} group={group} practice />
  );
}
