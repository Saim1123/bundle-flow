import { defineConfig } from "prisma/config";
import * as dotenv from "dotenv";

// When prisma.config.ts is present the CLI skips automatic .env loading,
// so we must load it explicitly here.
dotenv.config();

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
  },
  datasource: {
    url: process.env.DATABASE_URL ?? "",
  },
});
