import fs from "fs/promises";
import path from "path";
import mysql from "mysql2/promise";
import { config } from "../config";

async function main() {
  const sql = await fs.readFile(path.resolve(__dirname, "../../sql/schema.sql"), "utf8");

  const conn = await mysql.createConnection({ ...config.db, multipleStatements: true });
  try {
    await conn.query(sql);
    console.log(`Tabelas criadas/verificadas no banco "${config.db.database}".`);
  } finally {
    await conn.end();
  }
}

main().catch((err) => {
  console.error("Falha na migração:", err.message);
  process.exit(1);
});
