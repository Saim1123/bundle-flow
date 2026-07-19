import { PrismaClient } from "@prisma/client";

// Use globalThis (correct for ESM) instead of global (CommonJS-only)
// This prevents creating multiple PrismaClient instances during Vite HMR reloads.
declare global {
  // eslint-disable-next-line no-var
  var __prisma: PrismaClient | undefined;
}

if (!globalThis.__prisma) {
  globalThis.__prisma = new PrismaClient({
    log:
      process.env.NODE_ENV === "development"
        ? ["query", "error", "warn"]
        : ["error"],
  });
}

const prisma = globalThis.__prisma;

export default prisma;
