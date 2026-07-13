import { SQL } from "bun";
import { drizzle } from "drizzle-orm/bun-sql";

const databaseUrl = process.env.DATABASE_URL;

if (!databaseUrl) {
  throw new Error("DATABASE_URL is required to start the API gateway");
}

export const databaseClient = new SQL({
  url: databaseUrl,
  connectionTimeout: 3,
  idleTimeout: 30,
  max: 10,
});

export const database = drizzle({ client: databaseClient });
