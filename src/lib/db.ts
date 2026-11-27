import "server-only";
import { neon } from "@neondatabase/serverless";

const connectionString = process.env.DATABASE_URL;

if (!connectionString) {
  throw new Error(
    "DATABASE_URL is missing. Add it to .env.local (e.g. DATABASE_URL=postgres://...neon.tech/...).",
  );
}

export const sql = neon(connectionString);