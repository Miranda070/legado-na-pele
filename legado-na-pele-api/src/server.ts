import fs from "fs/promises";
import { createApp } from "./app";
import { config } from "./config";
import { pool } from "./db";

async function main() {
  await fs.mkdir(config.uploadRoot, { recursive: true });

  try {
    await pool.query("SELECT 1");
  } catch (err) {
    console.error("Não foi possível conectar ao MySQL. Confira DB_* no .env e se o banco existe.");
    console.error(err);
    process.exit(1);
  }

  const server = createApp().listen(config.port, () => {
    console.log(`API rodando em http://localhost:${config.port}/api`);
  });

  const shutdown = () => {
    server.close(async () => {
      await pool.end();
      process.exit(0);
    });
  };
  process.on("SIGINT", shutdown);
  process.on("SIGTERM", shutdown);
}

main();
