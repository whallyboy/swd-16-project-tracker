import NextAuth from "next-auth";
import GitHub from "next-auth/providers/github";
import { sql } from "@/lib/db";
import type { Session } from "next-auth";
import type { JWT } from "next-auth/jwt";

export const { handlers, auth, signIn, signOut } = NextAuth({
  providers: [
    GitHub({
      clientId: process.env.AUTH_GITHUB_ID,
      clientSecret: process.env.AUTH_GITHUB_SECRET,
    }),
  ],
  session: {
    strategy: "jwt",
  },
  callbacks: {
    async signIn({ user, account, profile }) {
      if (account?.provider === "github" && profile) {
        const githubId = String(profile.id);
        const name = profile.name ?? user.name ?? "";
        const email = profile.email ?? user.email ?? "";
        const image = profile.avatar_url ?? user.image ?? "";

        await sql`
          INSERT INTO users (github_id, name, email, image)
          VALUES (${githubId}, ${name}, ${email}, ${image})
          ON CONFLICT (github_id) DO UPDATE SET
            name = EXCLUDED.name,
            email = EXCLUDED.email,
            image = EXCLUDED.image
        `;
      }
      return true;
    },
    async jwt({ token, user, account }): Promise<JWT> {
      if (user && account?.provider === "github") {
        const githubId = account.providerAccountId;
        const rows = await sql`
          SELECT id FROM users WHERE github_id = ${githubId}
        `;
        if (rows[0]) {
          token.id = Number(rows[0].id);
        }
      }
      return token;
    },
    async session({ session, token }): Promise<Session> {
      if (token.id && session.user) {
        (session.user as { id: number }).id = token.id;
      }
      return session;
    },
  },
});