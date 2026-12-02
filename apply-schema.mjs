import "dotenv/config";
import fs from "node:fs";
import { createClient } from "@libsql/client";

const client = createClient({
  url: process.env.TURSO_DATABASE_URL,
  authToken: process.env.TURSO_AUTH_TOKEN,
});

const sql = fs.readFileSync("schema.sql", "utf8");
await client.executeMultiple(sql);
console.log("Schema applied");