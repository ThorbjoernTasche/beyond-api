import { describe, expect, test } from "bun:test";

import { createApp } from "./app.ts";

describe("api gateway", () => {
  test("reports database latency when healthy", async () => {
    const timestamps = [100, 102.5];
    const app = createApp({
      checkDatabase: async () => undefined,
      now: () => timestamps.shift() ?? 0,
    });

    const response = await app(new Request("http://localhost/health"));

    expect(response.status).toBe(200);
    expect(response.headers.get("cache-control")).toBe("no-store");
    expect(await response.json()).toEqual({
      status: "ok",
      database: {
        status: "ok",
        latencyMs: 2.5,
      },
    });
  });

  test("returns 503 without exposing database errors", async () => {
    const timestamps = [50, 57.5];
    const app = createApp({
      checkDatabase: async () => {
        throw new Error("password=do-not-expose");
      },
      now: () => timestamps.shift() ?? 0,
    });

    const response = await app(new Request("http://localhost/health"));
    const body = await response.text();

    expect(response.status).toBe(503);
    expect(body).not.toContain("do-not-expose");
    expect(JSON.parse(body)).toEqual({
      status: "error",
      database: {
        status: "error",
        latencyMs: 7.5,
      },
    });
  });

  test("returns 404 for unknown routes and methods", async () => {
    const app = createApp({
      checkDatabase: async () => undefined,
    });

    const [unknownRoute, unsupportedMethod] = await Promise.all([
      app(new Request("http://localhost/missing")),
      app(new Request("http://localhost/health", { method: "POST" })),
    ]);

    expect(unknownRoute.status).toBe(404);
    expect(unsupportedMethod.status).toBe(404);
  });
});
