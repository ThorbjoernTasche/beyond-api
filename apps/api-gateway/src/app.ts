export type DatabaseCheck = () => Promise<unknown>;

export interface AppDependencies {
  checkDatabase: DatabaseCheck;
  now?: () => number;
}

function elapsedMilliseconds(startedAt: number, now: () => number): number {
  return Number(Math.max(0, now() - startedAt).toFixed(2));
}

function json(body: unknown, status: number): Response {
  return Response.json(body, {
    status,
    headers: {
      "cache-control": "no-store",
    },
  });
}

export function createApp({
  checkDatabase,
  now = () => performance.now(),
}: AppDependencies): (request: Request) => Promise<Response> {
  return async (request: Request): Promise<Response> => {
    const url = new URL(request.url);

    if (request.method !== "GET" || url.pathname !== "/health") {
      return json({ error: "Not Found" }, 404);
    }

    const startedAt = now();

    try {
      await checkDatabase();

      return json(
        {
          status: "ok",
          database: {
            status: "ok",
            latencyMs: elapsedMilliseconds(startedAt, now),
          },
        },
        200,
      );
    } catch {
      return json(
        {
          status: "error",
          database: {
            status: "error",
            latencyMs: elapsedMilliseconds(startedAt, now),
          },
        },
        503,
      );
    }
  };
}
