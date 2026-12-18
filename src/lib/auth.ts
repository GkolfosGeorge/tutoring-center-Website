import NextAuth, { CredentialsSignin } from "next-auth";
import CredentialsProvider from "next-auth/providers/credentials";
import { prisma } from "@/lib/prisma";
import bcrypt from "bcryptjs";
import { registerLoginAttempt, clearLoginAttempts } from "@/lib/rateLimiter";

// Πίσω από Nginx όλες οι αιτήσεις έρχονται από 127.0.0.1, οπότε διαβάζουμε την IP από
// headers που βάζει ο ίδιος ο proxy μας. ΔΕΝ εμπιστευόμαστε το πρώτο στοιχείο του
// X-Forwarded-For: αυτό το γράφει ο client και μπορεί να είναι ψεύτικο.
//  1. X-Real-IP: το Nginx το ορίζει σε $remote_addr (υπερεγγράφει ό,τι έστειλε ο client).
//  2. Τελευταίο στοιχείο του X-Forwarded-For: το προσθέτει το Nginx ($proxy_add_x_forwarded_for).
// Προϋπόθεση: το Next.js ακούει ΜΟΝΟ στο 127.0.0.1 (ή η θύρα 3000 είναι κλειστή στο firewall),
// ώστε να μην μπορεί κανείς να το καλέσει παρακάμπτοντας το Nginx.
function getClientIp(request: Request): string {
  const realIp = request.headers.get("x-real-ip")?.trim();
  if (realIp) return realIp;
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    const parts = forwarded.split(",").map((p) => p.trim()).filter(Boolean);
    if (parts.length > 0) return parts[parts.length - 1];
  }
  return "unknown";
}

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
      async authorize(credentials, request) {
        if (!credentials?.username || !credentials?.password) return null;

        const ip = getClientIp(request);
        const ipKey = `ip:${ip}`;
        const userKey = `user:${credentials.username}`;

        const ipCheck = registerLoginAttempt(ipKey);
        const userCheck = registerLoginAttempt(userKey);
        if (ipCheck.blocked || userCheck.blocked) {
          throw new RateLimitedSignin(Math.max(ipCheck.retryAfterSeconds, userCheck.retryAfterSeconds));
        }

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

        clearLoginAttempts(ipKey);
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
