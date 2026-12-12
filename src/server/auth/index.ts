import "server-only";
import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";
import { PrismaAdapter } from "@auth/prisma-adapter";
import { db } from "@/server/repositories/db";
import { authorize } from "./accounts";
import { cache } from "react";
import { redirect } from "next/navigation";
const lifetime = 30 * 86400;
export const { handlers, auth } = NextAuth({
  adapter: PrismaAdapter(db),
  session: { strategy: "jwt", maxAge: lifetime },
  pages: { signIn: "/login" },
  providers: [
    Credentials({
      credentials: { email: {}, password: { type: "password" }, guest: {} },
      authorize,
    }),
  ],
  callbacks: {
    async jwt({ token, user }) {
      if (user?.id) {
        const session = await db.session.create({
          data: {
            sessionToken: crypto.randomUUID(),
            userId: user.id,
            expires: new Date(Date.now() + lifetime * 1000),
          },
        });
        token.sid = session.sessionToken;
      }
      if (!token.sub || typeof token.sid !== "string") return null;
      const valid = await db.session.findFirst({
        where: {
          sessionToken: token.sid,
          userId: token.sub,
          expires: { gt: new Date() },
        },
        select: { id: true },
      });
      return valid ? token : null;
    },
    session({ session, token }) {
      session.user.id = token.sub!;
      return session;
    },
  },
  events: {
    async signOut(e) {
      if ("token" in e && typeof e.token?.sid === "string")
        await db.session.deleteMany({ where: { sessionToken: e.token.sid } });
    },
  },
  logger: {
    error(error) {
      console.error("Auth", error.name);
    },
  },
});
export const current = cache(async () => {
  const session = await auth();
  if (!session?.user?.id) return null;
  const user = await db.user.findUnique({
    where: { id: session.user.id },
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      guest: true,
      settings: true,
    },
  });
  if (!user?.settings) return null;
  return { ...user, settings: user.settings };
});
export async function learner(path = "/dashboard") {
  const user = await current();
  if (!user) redirect("/login?next=" + encodeURIComponent(path));
  return user;
}
export type Learner = Awaited<ReturnType<typeof learner>>;
