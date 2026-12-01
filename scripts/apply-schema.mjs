import { readFile } from "node:fs/promises";
import { createConnection } from "mysql2/promise";

const { DB_HOST, DB_PORT, DB_USER, DB_PASSWORD, DB_NAME, DB_SSL } = process.env;
const credentials = [DB_USER, DB_PASSWORD].filter(Boolean).sort((a, b) => b.length - a.length);

function redact(message) {
  for (const credential of credentials) message = message.replaceAll(credential, "[redacted]");
  return message;
}

function reportError(error, statement) {
  console.error(redact(error instanceof Error ? error.message : String(error)));
  // For a multi-statement query, mysql2 can attach the entire batch as error.sql.
  // Only print a statement when the failed query can be identified.
  if (statement) console.error("Failing statement:", redact(statement).slice(0, 200));
  process.exitCode = 1;
}

async function main() {
  const args = process.argv.slice(2);
  const file = args[0] && !args[0].startsWith("--") ? args.shift() : "schema.sql";
  const port = Number(DB_PORT ?? 3306);
  console.log(redact(`Host: ${DB_HOST || "(unset)"} | Database: ${DB_NAME || "(unset)"}`));
  if (args.length !== 1 || args[0] !== "--yes") {
    throw new Error("Usage: node --env-file=.env.tidb scripts/apply-schema.mjs [schema-file] --yes");
  }
  if (!DB_HOST || !DB_USER || !DB_NAME || !Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error("Set DB_HOST, DB_USER, DB_NAME, and a valid DB_PORT before applying the schema.");
  }

  const schema = await readFile(file, "utf8");
  const connection = await createConnection({
    host: DB_HOST, port, user: DB_USER, password: DB_PASSWORD, database: DB_NAME,
    multipleStatements: true,
    ...(DB_SSL === "true" && { ssl: { minVersion: "TLSv1.2", rejectUnauthorized: true } }),
  });

  async function query(sql, batch = false) {
    try {
      return await connection.query(sql);
    } catch (error) {
      const statement = batch ? (typeof error?.sql === "string" && error.sql !== sql ? error.sql : undefined) : sql;
      reportError(error, statement);
      return null;
    }
  }

  try {
    if (!await query("SET FOREIGN_KEY_CHECKS=0")) return;
    let applied;
    let restored;
    try {
      applied = await query(schema, true);
    } finally {
      restored = await query("SET FOREIGN_KEY_CHECKS=1");
    }
    if (!applied || !restored) return;

    const tables = await query("SHOW TABLES");
    if (!tables) return;
    const [rows] = tables;
    for (const row of rows) console.log(redact(String(Object.values(row)[0])));
    console.log(`Table count: ${rows.length}`);
  } finally {
    await connection.end().catch(reportError);
  }
}

await main().catch(reportError);
