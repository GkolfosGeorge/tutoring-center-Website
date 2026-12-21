import NextAuth, { CredentialsSignin } from "next-auth";
import CredentialsProvider from "next-auth/providers/credentials";
import { prisma } from "@/lib/prisma";
import bcrypt from "bcryptjs";
import { registerLoginAttempt, clearLoginAttempts } from "@/lib/rateLimiter";

class RateLimitedSignin extends CredentialsSignin {
  constructor(retryAfterSeconds: number) {
    super();
    // Ο κωδικός περνάει στο URL redirect (error=CredentialsSignin&code=...) και
    // διαβάζεται client-side από το signIn() ώστε να δείξουμε πόσα λεπτά απομένουν.
    this.code = `rate-limited-${Math.ceil(retryAfterSeconds / 60)}`;
  }
}

export const { handlers, auth, signIn, signOut } = NextAuth({
  // Χωρίς αυτό, το NextAuth χρησιμοποιεί το σταθερό NEXTAUTH_URL (localhost)
  // για redirects αντί για το πραγματικό host του request — έσπαγε το login
  // από συσκευές στο LAN (π.χ. κινητό μέσω 192.168.x.x). Χρειάζεται ούτως ή
  // άλλως και για το μελλοντικό self-hosted deployment στο Hetzner.
  trustHost: true,
  session: { strategy: "jwt" },
  providers: [
    CredentialsProvider({
      name: "credentials",
      credentials: {
        username: { label: "Username", type: "text" },
        password: { label: "Password", type: "password" },
      },
      async authorize(credentials) {
        if (!credentials?.username || !credentials?.password) return null;

        // Όριο ΜΟΝΟ ανά username (10 αποτυχίες / 15 λεπτά). Όχι ανά IP: γονείς/μαθητές
        // στο ίδιο δίκτυο θα μοιράζονταν το όριο. Τα bots κόβονται από το Nginx.
        const userKey = `user:${credentials.username}`;
        const check = registerLoginAttempt(userKey);
        if (check.blocked) throw new RateLimitedSignin(check.retryAfterSeconds);

        const user = await prisma.user.findUnique({
          where: { username: credentials.username as string },
          include: { studentProfile: true },
        });

        if (!user) return null;

        const valid = await bcrypt.compare(
          credentials.password as string,
          user.password
        );
        if (!valid) return null;

        // Επιτυχής σύνδεση: ο μετρητής μηδενίζει.
        clearLoginAttempts(userKey);

        return {
          id: user.id,
          name: user.name,
          username: user.username,
          role: user.role,
          studentProfileId: user.studentProfile?.id ?? null,
        };
      },
    }),
  ],
  callbacks: {
    jwt({ token, user }) {
      if (user) {
        token.id = user.id;
        token.username = (user as any).username;
        token.role = (user as any).role;
        token.studentProfileId = (user as any).studentProfileId;
      }
      return token;
    },
    session({ session, token }) {
      session.user.id = token.id as string;
      (session.user as any).username = token.username;
      (session.user as any).role = token.role;
      (session.user as any).studentProfileId = token.studentProfileId;
      return session;
    },
  },
  pages: {
    signIn: "/login",
  },
});
