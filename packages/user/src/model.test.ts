import { describe, expect, test } from "bun:test";
import type { SQL } from "bun";
import { drizzle } from "drizzle-orm/bun-sql";

import { createUserModel } from "./model.ts";

type QueryCall = {
  params: unknown[];
  query: string;
};

function createTestDatabase(rows: unknown[][][]) {
  const calls: QueryCall[] = [];
  const client = {
    unsafe(query: string, params: unknown[]) {
      calls.push({ params, query });

      return {
        values: async () => rows.shift() ?? [],
      };
    },
  } as unknown as SQL;

  return {
    calls,
    database: drizzle({ client }),
  };
}

const createdAt = new Date("2026-01-02T03:04:05.000Z");
const updatedAt = new Date("2026-01-03T03:04:05.000Z");
const userRow = [1, "ada", "ada@example.com", createdAt, updatedAt];

describe("user model", () => {
  test("creates a user and never exposes its password", async () => {
    const { calls, database } = createTestDatabase([[userRow]]);
    const users = createUserModel(database);

    const user = await users.create({
      username: "ada",
      email: "ada@example.com",
      password: "hashed-secret",
    });

    expect(user).toEqual({
      id: 1,
      username: "ada",
      email: "ada@example.com",
      createdAt,
      updatedAt,
    });
    expect(user).not.toHaveProperty("password");
    expect(calls[0]?.query).toContain('insert into "users"');
    expect(calls[0]?.params).toEqual(["ada", "ada@example.com", "hashed-secret"]);
  });

  test("reads individual users and paginated lists without selecting passwords", async () => {
    const { calls, database } = createTestDatabase([[userRow], [userRow]]);
    const users = createUserModel(database);

    expect(await users.findByUsername("ada")).toMatchObject({
      id: 1,
      username: "ada",
      email: "ada@example.com",
    });
    expect(await users.list({ limit: 10, offset: 5 })).toHaveLength(1);
    expect(calls[0]?.query).not.toContain('"password"');
    expect(calls[1]?.query).not.toContain('"password"');
    expect(calls[1]?.params).toEqual([10, 5]);
  });

  test("updates, deletes, and validates invalid requests", async () => {
    const { calls, database } = createTestDatabase([[userRow], [[1]]]);
    const users = createUserModel(database);

    expect(await users.update(1, { email: "new@example.com" })).toMatchObject({
      email: "ada@example.com",
    });
    expect(await users.remove(1)).toBe(true);
    expect(calls[0]?.query).not.toContain('returning "password"');
    expect(calls[1]?.query).toContain('delete from "users"');
    await expect(users.update(1, {})).rejects.toThrow("At least one user field");
    await expect(users.list({ limit: 0 })).rejects.toThrow("limit must be an integer");
  });
});
