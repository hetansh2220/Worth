import { neon } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-http";

export function getDb() {
  const databaseUrl = process.env.NEXT_PUBLIC_DATABASE_URL;

  if (!databaseUrl) {
    throw new Error("DATABASE_URL is not defined in the environment variables.");
  }

  return drizzle({
    client: neon(databaseUrl),
  });
}
