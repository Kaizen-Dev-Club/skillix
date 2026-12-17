import "dotenv/config";
import { createApp } from "./app.js";
import { readConfig } from "./config/env.js";
import { createDatabase } from "./db/client.js";

const config = readConfig(process.env);
const database = createDatabase(config.DATABASE_URL);
const app = createApp({
  clientUrl: config.CLIENT_URL,
  environment: config.NODE_ENV,
  checkDatabase: database.check,
});

const server = app.listen(config.PORT, () => {
  console.log(`Skillix API listening on port ${config.PORT}`);
});

function shutdown() {
  server.close(async () => {
    await database.client.$disconnect();
  });
}

process.once("SIGTERM", shutdown);
process.once("SIGINT", shutdown);
