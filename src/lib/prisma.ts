import { PrismaClient, Prisma } from "@prisma/client";

const globalForPrisma = globalThis as unknown as { prisma: PrismaClient };

// Η Neon (free tier) "κοιμάται" μετά από αδράνεια και η πρώτη σύνδεση μπορεί να αποτύχει.
// Ξαναδοκιμάζουμε ΜΟΝΟ όταν η σύνδεση δεν έγινε καν (P1001/P1002) — τότε το query δεν
// έτρεξε, άρα η επανάληψη είναι ασφαλής και για εγγραφές (καμία διπλοεγγραφή).
const RETRY_DELAYS_MS = [1000, 2000, 4000];

function isConnectionError(e: unknown): boolean {
  if (e instanceof Prisma.PrismaClientInitializationError) {
    return e.errorCode === "P1001" || e.errorCode === "P1002" || /Can't reach database server/.test(e.message);
  }
  return e instanceof Prisma.PrismaClientKnownRequestError && (e.code === "P1001" || e.code === "P1002");
}

function createClient() {
  const client = new PrismaClient({
    log: process.env.NODE_ENV === "development" ? ["error", "warn"] : ["error"],
  });

  client.$use(async (params, next) => {
    // Μέσα σε transaction δεν ξαναδοκιμάζουμε μεμονωμένα queries.
    if (params.runInTransaction) return next(params);
    for (let attempt = 0; ; attempt++) {
      try {
        return await next(params);
      } catch (e) {
        if (attempt >= RETRY_DELAYS_MS.length || !isConnectionError(e)) throw e;
        await new Promise((resolve) => setTimeout(resolve, RETRY_DELAYS_MS[attempt]));
      }
    }
  });

  return client;
}

export const prisma = globalForPrisma.prisma || createClient();

if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = prisma;
