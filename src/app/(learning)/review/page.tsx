import { learner } from "@/server/auth";
import { due } from "@/server/services/reviews";
import { Review } from "@/features/review/cards";
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ book?: string }>;
}) {
  const u = await learner("/review"),
    { book } = await searchParams;
  return (
    <Review
      key={book ?? "all"}
      initial={await due(u.id, book)}
      userId={u.id}
      book={book}
    />
  );
}
