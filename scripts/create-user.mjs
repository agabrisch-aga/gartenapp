import { randomBytes, scrypt } from "node:crypto";
import readline from "node:readline/promises";
import postgres from "postgres";

const tables = [
  "beds",
  "plants",
  "reminders",
  "journal_entries",
  "harvest_entries",
  "seeds",
  "photos",
];

class UserInputError extends Error {}

function deriveKey(password, salt) {
  return new Promise((resolve, reject) => {
    scrypt(password, salt, 64, { N: 16384, r: 8, p: 1 }, (error, key) => {
      if (error) reject(error);
      else resolve(key);
    });
  });
}

async function hashPassword(password) {
  const salt = randomBytes(16);
  const derived = await deriveKey(password, salt);
  return ["scrypt", 16384, 8, 1, salt.toString("base64url"), derived.toString("base64url")].join("$");
}

function askHidden(query) {
  process.stdout.write(query);
  return new Promise((resolve, reject) => {
    let value = "";
    const input = process.stdin;
    const cleanup = () => {
      input.removeListener("data", onData);
      input.setRawMode(false);
      input.pause();
    };
    const onData = (chunk) => {
      for (const character of chunk) {
        if (character === "\u0003") {
          cleanup();
          reject(new UserInputError("Abgebrochen."));
          return;
        }
        if (character === "\r" || character === "\n") {
          cleanup();
          process.stdout.write("\n");
          resolve(value);
          return;
        }
        if (character === "\u007f" || character === "\b") {
          value = Array.from(value).slice(0, -1).join("");
        } else {
          value += character;
        }
      }
    };
    input.setEncoding("utf8");
    input.setRawMode(true);
    input.resume();
    input.on("data", onData);
  });
}

function validateInput(input) {
  const email = input.email.trim().toLowerCase();
  const displayName = input.displayName.trim();
  const gardenName = input.gardenName.trim();
  const { password, confirmation } = input;
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254) {
    throw new UserInputError("Bitte eine gültige E-Mail-Adresse eingeben.");
  }
  if (!displayName || displayName.length > 100 || !gardenName || gardenName.length > 100) {
    throw new UserInputError("Anzeigename und Gartenname sind erforderlich und dürfen höchstens 100 Zeichen lang sein.");
  }
  if (password.length < 12 || password.length > 128) {
    throw new UserInputError("Das Passwort muss zwischen 12 und 128 Zeichen lang sein.");
  }
  if (password !== confirmation) {
    throw new UserInputError("Die Passwörter stimmen nicht überein.");
  }
  return { email, displayName, gardenName, password };
}

async function readPipedInput() {
  const rl = readline.createInterface({ input: process.stdin });
  const lines = [];
  for await (const line of rl) {
    lines.push(line);
  }
  if (lines.length !== 5) {
    throw new UserInputError("Erwartet werden fünf Zeilen: E-Mail, Anzeigename, Gartenname, Passwort und Passwortwiederholung.");
  }
  return validateInput({
    email: lines[0],
    displayName: lines[1],
    gardenName: lines[2],
    password: lines[3],
    confirmation: lines[4],
  });
}

async function readInput() {
  if (!process.stdin.isTTY) {
    return readPipedInput();
  }

  const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
  const email = await rl.question("E-Mail-Adresse: ");
  const displayName = await rl.question("Anzeigename: ");
  const gardenName = await rl.question("Name des Gartens: ");
  rl.close();
  const password = await askHidden("Passwort (mindestens 12 Zeichen): ");
  const confirmation = await askHidden("Passwort wiederholen: ");
  return validateInput({ email, displayName, gardenName, password, confirmation });
}

const connectionString = process.env.DATABASE_URL;
if (!connectionString) {
  console.error("DATABASE_URL ist nicht gesetzt.");
  process.exit(1);
}

const sql = postgres(connectionString, { max: 1 });
try {
  const input = await readInput();
  const passwordHash = await hashPassword(input.password);
  const result = await sql.begin(async (tx) => {
    await tx`select pg_advisory_xact_lock(724195)`;
    const existing = await tx`select id from users limit 1`;
    if (existing.length > 0) {
      throw new UserInputError("Der initiale Benutzer existiert bereits. Weitere Benutzer bitte über die Registrierung anlegen.");
    }

    const [user] = await tx`
      insert into users (id, email, password_hash, display_name)
      values (${crypto.randomUUID()}, ${input.email}, ${passwordHash}, ${input.displayName})
      returning id, email
    `;
    const [garden] = await tx`
      insert into gardens (id, owner_id, name)
      values (${crypto.randomUUID()}, ${user.id}, ${input.gardenName})
      returning id, name
    `;

    for (const table of tables) {
      await tx.unsafe(`update ${table} set garden_id = $1 where garden_id is null`, [garden.id]);
      await tx.unsafe(`alter table ${table} alter column garden_id set not null`);
    }
    return { user, garden };
  });
  console.log(`Benutzer ${result.user.email} und Garten „${result.garden.name}“ wurden angelegt.`);
  console.log("Vorhandene Daten wurden diesem Garten zugeordnet. Du kannst dich jetzt in der App anmelden.");
} catch (error) {
  if (error instanceof UserInputError) {
    console.error(error.message);
  } else {
    console.error("Benutzer konnte nicht angelegt werden. Bitte Datenbankverbindung und Migrationen prüfen.");
  }
  process.exitCode = 1;
} finally {
  await sql.end();
}
