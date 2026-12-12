import { HanziDetail } from "@/features/hanzi/detail";
export default async function Detail({
  params,
}: {
  params: Promise<{ char: string }>;
}) {
  return <HanziDetail char={decodeURIComponent((await params).char)} />;
}
