import Dexie, { type Table } from "dexie";
interface Pending {
  userId: string;
  attemptId: string;
  exerciseId: string;
  requestId: string;
  answer: unknown;
}
interface Offline {
  userId: string;
  version: string;
  title: string;
  text: string;
}
type Rating = {
  cardId: string;
  userId: string;
  expectedVersion: number;
  rating: number;
  requestId: string;
  created: number;
};
type OfflineCard = {
  cardId: string;
  userId: string;
  version: number;
  front: string;
  back: string;
};
class Local extends Dexie {
  reviews!: Table<Rating, string>;
  decks!: Table<OfflineCard, string>;
  pending!: Table<Pending, string>;
  lessons!: Table<Offline, string>;
  constructor() {
    super("kinehsk");
    this.version(1).stores({
      pending: "requestId,userId,attemptId",
      lessons: "version,userId",
    });
    this.version(2).stores({
      reviews: "cardId,userId",
      decks: "cardId,userId",
    });
  }
}
export const local = new Local();
export async function purge() {
  await Promise.all([
    local.pending.clear(),
    local.lessons.clear(),
    local.reviews.clear(),
    local.decks.clear(),
  ]);
  for (const name of Object.keys(sessionStorage))
    if (name.startsWith("kine-draft-") || name.startsWith("kine-memory-"))
      sessionStorage.removeItem(name);
  localStorage.removeItem("kine-user");
}
