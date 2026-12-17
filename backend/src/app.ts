import express, { type ErrorRequestHandler } from "express";
import cors from "cors";
import helmet from "helmet";
import { sendError, sendSuccess } from "./utils/response.js";

type AppOptions = {
  clientUrl: string;
  environment: string;
  checkDatabase: () => Promise<void>;
};

export function createApp({
  clientUrl,
  environment,
  checkDatabase,
}: AppOptions) {
  const app = express();
  app.use(helmet());
  app.use(cors({ origin: clientUrl }));
  app.use(express.json({ limit: "100kb" }));

  app.get("/api/health", async (_req, res) => {
    try {
      await checkDatabase();
    } catch {
      return sendError(
        res,
        503,
        "DATABASE_UNAVAILABLE",
        "Database unavailable",
      );
    }
    sendSuccess(
      res,
      {
        status: "healthy",
        service: "skillix-backend",
        version: "0.1.0",
        environment,
        uptimeSeconds: Math.floor(process.uptime()),
        database: { status: "connected" },
      },
      "System is operational",
    );
  });

  app.use((_req, res) =>
    sendError(res, 404, "ROUTE_NOT_FOUND", "Route not found"),
  );

  const handleError: ErrorRequestHandler = (error, _req, res, next) => {
    if (res.headersSent) return next(error);
    if (error.type === "entity.parse.failed") {
      return sendError(res, 400, "MALFORMED_JSON", "Malformed JSON body");
    }
    if (error.type === "entity.too.large") {
      return sendError(res, 413, "PAYLOAD_TOO_LARGE", "Request body too large");
    }
    sendError(res, 500, "INTERNAL_SERVER_ERROR", "Internal server error");
  };
  app.use(handleError);
  return app;
}
