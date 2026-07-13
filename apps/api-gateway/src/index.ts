import { sql } from "drizzle-orm";

import { createApp } from "./app.ts";
import { database } from "./db/client.ts";

const port = Number(process.env.PORT ?? 3000);

if (!Number.isInteger(port) || port < 1 || port > 65_535) {
  throw new Error("PORT must be an integer between 1 and 65535");
}

const app = createApp({
  checkDatabase: () => database.execute(sql`select 1`),
});

const server = Bun.serve({
  hostname: process.env.HOST ?? "0.0.0.0",
  port,
  fetch: app,
});

console.log(`API gateway listening on ${server.url}`);
