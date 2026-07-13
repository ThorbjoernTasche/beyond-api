import { asc, eq } from "drizzle-orm";
import type { BunSQLDatabase } from "drizzle-orm/bun-sql";

import { users } from "./schema.ts";

const publicUserFields = {
  id: users.id,
  username: users.username,
  email: users.email,
  createdAt: users.createdAt,
  updatedAt: users.updatedAt,
};

export type User = typeof users.$inferSelect;
export type PublicUser = Pick<User, keyof typeof publicUserFields>;

/** Password must be a one-way hash; this persistence model does not hash secrets. */
export interface CreateUserInput {
  username: string;
  email: string;
  password: string;
}

/** Password, when supplied, must be a one-way hash. */
export interface UpdateUserInput {
  username?: string;
  email?: string;
  password?: string;
}

export interface ListUsersOptions {
  limit?: number;
  offset?: number;
}

export function createUserModel(database: BunSQLDatabase) {
  return {
    async create(input: CreateUserInput): Promise<PublicUser> {
      const [user] = await database
        .insert(users)
        .values(input)
        .returning(publicUserFields);

      if (!user) {
        throw new Error("User creation did not return a user");
      }

      return user;
    },

    async findById(id: number): Promise<PublicUser | undefined> {
      const [user] = await database
        .select(publicUserFields)
        .from(users)
        .where(eq(users.id, id))
        .limit(1);

      return user;
    },

    async findByUsername(username: string): Promise<PublicUser | undefined> {
      const [user] = await database
        .select(publicUserFields)
        .from(users)
        .where(eq(users.username, username))
        .limit(1);

      return user;
    },

    async list({ limit = 50, offset = 0 }: ListUsersOptions = {}): Promise<PublicUser[]> {
      if (!Number.isInteger(limit) || limit < 1 || limit > 100) {
        throw new Error("limit must be an integer between 1 and 100");
      }

      if (!Number.isInteger(offset) || offset < 0) {
        throw new Error("offset must be a non-negative integer");
      }

      return database
        .select(publicUserFields)
        .from(users)
        .orderBy(asc(users.id))
        .limit(limit)
        .offset(offset);
    },

    async update(id: number, input: UpdateUserInput): Promise<PublicUser | undefined> {
      if (Object.keys(input).length === 0) {
        throw new Error("At least one user field must be supplied for update");
      }

      const [user] = await database
        .update(users)
        .set({
          ...input,
          updatedAt: new Date(),
        })
        .where(eq(users.id, id))
        .returning(publicUserFields);

      return user;
    },

    async remove(id: number): Promise<boolean> {
      const deleted = await database
        .delete(users)
        .where(eq(users.id, id))
        .returning({ id: users.id });

      return deleted.length > 0;
    },
  };
}
