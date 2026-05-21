import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, readdirSync, readFileSync, unlinkSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const projectRoot = dirname(__dirname);
const databasePath = join(__dirname, "dev.db");
const migrationsDir = join(__dirname, "migrations");

if (existsSync(databasePath)) {
  unlinkSync(databasePath);
}

mkdirSync(dirname(databasePath), { recursive: true });

const migrationSql = readdirSync(migrationsDir)
  .sort()
  .map((migrationName) => readFileSync(join(migrationsDir, migrationName, "migration.sql"), "utf8"))
  .join("\n\n");

execFileSync("sqlite3", [databasePath], {
  input: migrationSql,
  cwd: projectRoot,
  stdio: ["pipe", "inherit", "inherit"],
});

console.log(`SQLite database initialized at ${databasePath}`);
