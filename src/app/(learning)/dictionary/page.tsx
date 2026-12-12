import { Library } from "@/features/dictionary/library";
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<Record<string, string>>;
}) {
  return <Library path="/dictionary" filters={await searchParams} />;
}
