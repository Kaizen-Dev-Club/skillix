import "dotenv/config";
import request from "supertest";
import { describe, expect, it } from "vitest";
import { createApp } from "../src/app.js";
import { readConfig } from "../src/config/env.js";
import { createDatabase } from "../src/db/client.js";

const options = { environment: "test", clientUrl: "http://localhost:3000" };
const app = createApp({ ...options, checkDatabase: async () => {} });

describe("GET /api/health", () => {
  it("reports the service and database status with an ISO timestamp", async () => {
    const { body } = await request(app).get("/api/health").expect(200);
    expect(body).toMatchObject({
      success: true,
      data: {
        status: "healthy",
        service: "skillix-backend",
        environment: "test",
        database: { status: "connected" },
        uptimeSeconds: expect.any(Number),
      },
    });
    expect(new Date(body.meta.timestamp).toISOString()).toBe(
      body.meta.timestamp,
    );
  });

  it("returns 503 without leaking the underlying error", async () => {
    const offline = createApp({
      ...options,
      checkDatabase: async () => {
        throw new Error("private connection details");
      },
    });
    const response = await request(offline).get("/api/health").expect(503);
    expect(response.body).toMatchObject({
      success: false,
      error: { code: "DATABASE_UNAVAILABLE" },
    });
    expect(response.text).not.toContain("private connection details");
  });

  it.skipIf(!process.env.TEST_DATABASE_URL)(
    "runs a real query through Prisma",
    async () => {
      const database = createDatabase(process.env.TEST_DATABASE_URL!);
      try {
        const live = createApp({ ...options, checkDatabase: database.check });
        await request(live).get("/api/health").expect(200);
      } finally {
        await database.client.$disconnect();
      }
    },
  );
});

it("rejects malformed JSON before route handling", async () => {
  const { body } = await request(app)
    .post("/api/events")
    .type("json")
    .send("{")
    .expect(400);
  expect(body.error.code).toBe("MALFORMED_JSON");
});

it("rejects oversized requests", async () => {
  const { body } = await request(app)
    .post("/api/events")
    .send({ description: "x".repeat(102400) })
    .expect(413);
  expect(body.error.code).toBe("PAYLOAD_TOO_LARGE");
});

it("returns JSON for missing routes", async () => {
  const { body } = await request(app).get("/unknown").expect(404);
  expect(body.error.code).toBe("ROUTE_NOT_FOUND");
});

it("identifies invalid settings without printing their values", () => {
  expect(() =>
    readConfig({
      DATABASE_URL: "secret",
      CLIENT_URL: "ftp://example.org",
      PORT: "0",
    }),
  ).toThrow(/^Invalid configuration: DATABASE_URL, CLIENT_URL, PORT$/);
});
