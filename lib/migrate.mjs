import { readdir, readFile } from "node:fs/promises";
import postgres from "postgres";

const connectionString = process.env.DATABASE_URL;

if (!connectionString) {
  console.error("DATABASE_URL ist nicht gesetzt.");
  process.exit(1);
}

const sql = postgres(connectionString, { max: 1 });

try {
  await sql`
    create table if not exists schema_migrations (
      name text primary key,
      applied_at timestamptz not null default now()
    )
  `;

  const directory = new URL("../db/migrations/", import.meta.url);
  const files = (await readdir(directory))
    .filter((file) => file.endsWith(".sql"))
    .sort();

  for (const file of files) {
    const existing = await sql`select name from schema_migrations where name = ${file}`;
    if (existing.length > 0) {
      continue;
    }

    const content = await readFile(new URL(file, directory), "utf8");
    await sql.begin(async (transaction) => {
      await transaction.unsafe(content);
      await transaction`insert into schema_migrations (name) values (${file})`;
    });
    console.log(`Migration ${file} angewendet.`);
  }
} catch {
  console.error("Datenbankmigration fehlgeschlagen.");
  process.exitCode = 1;
} finally {
  await sql.end();
}
