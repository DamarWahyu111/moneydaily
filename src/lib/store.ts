import { mkdir, readFile, writeFile } from "fs/promises";
import path from "path";
import { neon } from "@neondatabase/serverless";
import { emptyState } from "./defaults";
import { applyRecurring } from "./finance";
import type { AppState, StoredUser } from "./types";

const FILE = path.join(process.cwd(), ".data", "kas.json");

type AuthCodeRecord = {
  email: string;
  purpose: "reset" | "verify";
  code: string;
  expiresAt: string;
};

type FileDb = { users: StoredUser[]; authCodes?: AuthCodeRecord[] };

let fileCache: FileDb | null = null;
let neonReady = false;

export function usingNeon() {
  return Boolean(process.env.DATABASE_URL);
}

async function readFileDb(): Promise<FileDb> {
  if (fileCache) return fileCache;
  try {
    const raw = await readFile(FILE, "utf8");
    fileCache = JSON.parse(raw) as FileDb;
  } catch {
    fileCache = { users: [], authCodes: [] };
  }
  return fileCache;
}

async function writeFileDb(db: FileDb) {
  fileCache = db;
  await mkdir(path.dirname(FILE), { recursive: true });
  await writeFile(FILE, JSON.stringify(db, null, 2), "utf8");
}

export async function neonSql() {
  const url = process.env.DATABASE_URL;
  if (!url) return null;
  const sql = neon(url);
  if (!neonReady) {
    await sql`
      CREATE TABLE IF NOT EXISTS kas_users (
        id TEXT PRIMARY KEY,
        email TEXT UNIQUE NOT NULL,
        name TEXT NOT NULL,
        avatar_data TEXT,
        password_hash TEXT NOT NULL,
        email_verified BOOLEAN NOT NULL DEFAULT false,
        state JSONB NOT NULL DEFAULT '{}'::jsonb,
        created_at TIMESTAMPTZ NOT NULL DEFAULT now()
      )
    `;
    await sql`
      ALTER TABLE kas_users
      ADD COLUMN IF NOT EXISTS email_verified BOOLEAN NOT NULL DEFAULT false
    `;
    await sql`
      ALTER TABLE kas_users
      ADD COLUMN IF NOT EXISTS avatar_data TEXT
    `;
    await sql`
      CREATE TABLE IF NOT EXISTS kas_accounts (
        id TEXT PRIMARY KEY,
        user_id TEXT NOT NULL REFERENCES kas_users(id) ON DELETE CASCADE,
        name TEXT NOT NULL,
        type TEXT NOT NULL
      )
    `;
    await sql`
      CREATE TABLE IF NOT EXISTS kas_categories (
        id TEXT PRIMARY KEY,
        user_id TEXT NOT NULL REFERENCES kas_users(id) ON DELETE CASCADE,
        name TEXT NOT NULL,
        kind TEXT NOT NULL
      )
    `;
    await sql`
      CREATE TABLE IF NOT EXISTS kas_transactions (
        id TEXT PRIMARY KEY,
        user_id TEXT NOT NULL REFERENCES kas_users(id) ON DELETE CASCADE,
        type TEXT NOT NULL,
        amount BIGINT NOT NULL,
        date TEXT NOT NULL,
        account_id TEXT NOT NULL,
        category_id TEXT,
        note TEXT NOT NULL DEFAULT '',
        transfer_id TEXT,
        receipt_json JSONB,
        recurring_id TEXT,
        created_at TIMESTAMPTZ NOT NULL DEFAULT now()
      )
    `;
    await sql`
      CREATE TABLE IF NOT EXISTS kas_budgets (
        id TEXT PRIMARY KEY,
        user_id TEXT NOT NULL REFERENCES kas_users(id) ON DELETE CASCADE,
        category_id TEXT NOT NULL,
        monthly_limit BIGINT NOT NULL
      )
    `;
    await sql`
      CREATE TABLE IF NOT EXISTS kas_debts (
        id TEXT PRIMARY KEY,
        user_id TEXT NOT NULL REFERENCES kas_users(id) ON DELETE CASCADE,
        name TEXT NOT NULL,
        kind TEXT NOT NULL,
        total BIGINT NOT NULL,
        paid BIGINT NOT NULL DEFAULT 0,
        note TEXT NOT NULL DEFAULT ''
      )
    `;
    await sql`
      CREATE TABLE IF NOT EXISTS kas_goals (
        id TEXT PRIMARY KEY,
        user_id TEXT NOT NULL REFERENCES kas_users(id) ON DELETE CASCADE,
        name TEXT NOT NULL,
        target BIGINT NOT NULL,
        saved BIGINT NOT NULL DEFAULT 0,
        note TEXT NOT NULL DEFAULT ''
      )
    `;
    await sql`
      CREATE TABLE IF NOT EXISTS kas_recurring (
        id TEXT PRIMARY KEY,
        user_id TEXT NOT NULL REFERENCES kas_users(id) ON DELETE CASCADE,
        type TEXT NOT NULL,
        amount BIGINT NOT NULL,
        account_id TEXT NOT NULL,
        category_id TEXT NOT NULL,
        note TEXT NOT NULL DEFAULT '',
        next_date TEXT NOT NULL,
        active BOOLEAN NOT NULL DEFAULT true
      )
    `;
    await sql`
      CREATE TABLE IF NOT EXISTS kas_auth_codes (
        id TEXT PRIMARY KEY,
        email TEXT NOT NULL,
        purpose TEXT NOT NULL,
        code TEXT NOT NULL,
        expires_at TIMESTAMPTZ NOT NULL,
        created_at TIMESTAMPTZ NOT NULL DEFAULT now()
      )
    `;
    neonReady = true;
  }
  return sql;
}

type SqlClient = NonNullable<Awaited<ReturnType<typeof neonSql>>>;

function relationalSyncQueries(
  sql: SqlClient,
  userId: string,
  state: AppState,
) {
  const queries = [
    sql`DELETE FROM kas_accounts WHERE user_id = ${userId}`,
    sql`DELETE FROM kas_categories WHERE user_id = ${userId}`,
    sql`DELETE FROM kas_transactions WHERE user_id = ${userId}`,
    sql`DELETE FROM kas_budgets WHERE user_id = ${userId}`,
    sql`DELETE FROM kas_debts WHERE user_id = ${userId}`,
    sql`DELETE FROM kas_goals WHERE user_id = ${userId}`,
    sql`DELETE FROM kas_recurring WHERE user_id = ${userId}`,
  ];

  for (const a of state.accounts) {
    queries.push(sql`
      INSERT INTO kas_accounts (id, user_id, name, type)
      VALUES (${a.id}, ${userId}, ${a.name}, ${a.type})
    `);
  }
  for (const c of state.categories) {
    queries.push(sql`
      INSERT INTO kas_categories (id, user_id, name, kind)
      VALUES (${c.id}, ${userId}, ${c.name}, ${c.kind})
    `);
  }
  for (const t of state.transactions) {
    queries.push(sql`
      INSERT INTO kas_transactions (
        id, user_id, type, amount, date, account_id, category_id,
        note, transfer_id, receipt_json, recurring_id, created_at
      )
      VALUES (
        ${t.id}, ${userId}, ${t.type}, ${t.amount}, ${t.date}, ${t.accountId},
        ${t.categoryId ?? null}, ${t.note}, ${t.transferId ?? null},
        ${t.receipt ? JSON.stringify(t.receipt) : null},
        ${t.recurringId ?? null}, ${t.createdAt}
      )
    `);
  }
  for (const b of state.budgets) {
    queries.push(sql`
      INSERT INTO kas_budgets (id, user_id, category_id, monthly_limit)
      VALUES (${b.id}, ${userId}, ${b.categoryId}, ${b.monthlyLimit})
    `);
  }
  for (const d of state.debts) {
    queries.push(sql`
      INSERT INTO kas_debts (id, user_id, name, kind, total, paid, note)
      VALUES (${d.id}, ${userId}, ${d.name}, ${d.kind}, ${d.total}, ${d.paid}, ${d.note})
    `);
  }
  for (const g of state.goals) {
    queries.push(sql`
      INSERT INTO kas_goals (id, user_id, name, target, saved, note)
      VALUES (${g.id}, ${userId}, ${g.name}, ${g.target}, ${g.saved}, ${g.note})
    `);
  }
  for (const r of state.recurring) {
    queries.push(sql`
      INSERT INTO kas_recurring (
        id, user_id, type, amount, account_id, category_id, note, next_date, active
      )
      VALUES (
        ${r.id}, ${userId}, ${r.type}, ${r.amount}, ${r.accountId},
        ${r.categoryId}, ${r.note}, ${r.nextDate}, ${r.active}
      )
    `);
  }

  return queries;
}

function rowToUser(row: {
  id: string;
  email: string;
  name: string;
  avatar_data?: string | null;
  password_hash: string;
  email_verified?: boolean;
  state: AppState;
  created_at: string;
}): StoredUser {
  return {
    id: row.id,
    email: row.email,
    name: row.name,
    avatarData: row.avatar_data ?? undefined,
    passwordHash: row.password_hash,
    emailVerified: Boolean(row.email_verified),
    state: normalizeState(row.state),
    createdAt: row.created_at,
  };
}

function normalizeState(raw: unknown): AppState {
  const base = emptyState();
  if (!raw || typeof raw !== "object") return base;
  const s = raw as Partial<AppState>;
  return {
    accounts: s.accounts ?? base.accounts,
    categories: s.categories ?? base.categories,
    transactions: s.transactions ?? [],
    budgets: s.budgets ?? [],
    debts: s.debts ?? [],
    goals: s.goals ?? [],
    recurring: s.recurring ?? [],
  };
}

export async function findUserByEmail(email: string) {
  const sql = await neonSql();
  const key = email.trim().toLowerCase();
  if (sql) {
    const rows = await sql`
      SELECT id, email, name, avatar_data, password_hash, email_verified, state, created_at
      FROM kas_users WHERE email = ${key} LIMIT 1
    `;
    const row = rows[0] as
      | {
          id: string;
          email: string;
          name: string;
          avatar_data?: string | null;
          password_hash: string;
          email_verified?: boolean;
          state: AppState;
          created_at: string;
        }
      | undefined;
    return row ? rowToUser(row) : null;
  }
  const db = await readFileDb();
  return db.users.find((u) => u.email === key) ?? null;
}

export async function findUserById(id: string) {
  const sql = await neonSql();
  if (sql) {
    const rows = await sql`
      SELECT id, email, name, avatar_data, password_hash, email_verified, state, created_at
      FROM kas_users WHERE id = ${id} LIMIT 1
    `;
    const row = rows[0] as
      | {
          id: string;
          email: string;
          name: string;
          avatar_data?: string | null;
          password_hash: string;
          email_verified?: boolean;
          state: AppState;
          created_at: string;
        }
      | undefined;
    return row ? rowToUser(row) : null;
  }
  const db = await readFileDb();
  return db.users.find((u) => u.id === id) ?? null;
}

export async function insertUser(user: StoredUser) {
  const sql = await neonSql();
  if (sql) {
    await sql.transaction([
      sql`INSERT INTO kas_users (id, email, name, avatar_data, password_hash, email_verified, state, created_at)
        VALUES (${user.id}, ${user.email}, ${user.name}, ${user.avatarData ?? null}, ${user.passwordHash}, ${Boolean(user.emailVerified)}, ${JSON.stringify(user.state)}, ${user.createdAt})`,
      ...relationalSyncQueries(sql, user.id, user.state),
    ]);
    return;
  }
  const db = await readFileDb();
  db.users.push(user);
  await writeFileDb(db);
}

export async function saveUserState(id: string, state: AppState) {
  const sql = await neonSql();
  if (sql) {
    await sql.transaction([
      sql`UPDATE kas_users SET state = ${JSON.stringify(state)} WHERE id = ${id}`,
      ...relationalSyncQueries(sql, id, state),
    ]);
    return;
  }
  const db = await readFileDb();
  const user = db.users.find((u) => u.id === id);
  if (!user) throw new Error("User tidak ditemukan");
  user.state = state;
  await writeFileDb(db);
}

export async function updateUserName(id: string, name: string) {
  const sql = await neonSql();
  if (sql) {
    await sql`UPDATE kas_users SET name = ${name} WHERE id = ${id}`;
    return;
  }
  const db = await readFileDb();
  const user = db.users.find((u) => u.id === id);
  if (!user) throw new Error("User tidak ditemukan");
  user.name = name;
  await writeFileDb(db);
}

export async function updateUserPasswordHash(id: string, passwordHash: string) {
  const sql = await neonSql();
  if (sql) {
    await sql`UPDATE kas_users SET password_hash = ${passwordHash} WHERE id = ${id}`;
    return;
  }
  const db = await readFileDb();
  const user = db.users.find((u) => u.id === id);
  if (!user) throw new Error("User tidak ditemukan");
  user.passwordHash = passwordHash;
  await writeFileDb(db);
}

export async function markUserEmailVerified(id: string) {
  const sql = await neonSql();
  if (sql) {
    await sql`UPDATE kas_users SET email_verified = true WHERE id = ${id}`;
    return;
  }
  const db = await readFileDb();
  const user = db.users.find((u) => u.id === id);
  if (!user) throw new Error("User tidak ditemukan");
  user.emailVerified = true;
  await writeFileDb(db);
}

export async function saveAuthCode(
  id: string,
  email: string,
  purpose: "reset" | "verify",
  code: string,
  expiresAt: string,
) {
  const key = email.trim().toLowerCase();
  const sql = await neonSql();
  if (sql) {
    await sql`
      DELETE FROM kas_auth_codes WHERE email = ${key} AND purpose = ${purpose}
    `;
    await sql`
      INSERT INTO kas_auth_codes (id, email, purpose, code, expires_at)
      VALUES (${id}, ${key}, ${purpose}, ${code}, ${expiresAt})
    `;
    return;
  }
  const db = await readFileDb();
  db.authCodes = (db.authCodes ?? []).filter(
    (c) => !(c.email === key && c.purpose === purpose),
  );
  db.authCodes.push({ email: key, purpose, code, expiresAt });
  await writeFileDb(db);
}

export async function consumeAuthCode(
  email: string,
  purpose: "reset" | "verify",
  code: string,
): Promise<boolean> {
  const key = email.trim().toLowerCase();
  const now = new Date().toISOString();
  const sql = await neonSql();
  if (sql) {
    const rows = await sql`
      SELECT id, expires_at FROM kas_auth_codes
      WHERE email = ${key} AND purpose = ${purpose} AND code = ${code}
      LIMIT 1
    `;
    const row = rows[0] as { id: string; expires_at: string } | undefined;
    if (!row) return false;
    await sql`DELETE FROM kas_auth_codes WHERE id = ${row.id}`;
    return new Date(row.expires_at).getTime() >= Date.now();
  }
  const db = await readFileDb();
  const list = db.authCodes ?? [];
  const idx = list.findIndex(
    (c) => c.email === key && c.purpose === purpose && c.code === code,
  );
  if (idx === -1) return false;
  const item = list[idx];
  list.splice(idx, 1);
  db.authCodes = list;
  await writeFileDb(db);
  return item.expiresAt >= now;
}

export async function loadFreshState(id: string) {
  const user = await findUserById(id);
  if (!user) return null;
  const next = applyRecurring(user.state);
  if (JSON.stringify(next) !== JSON.stringify(user.state)) {
    await saveUserState(id, next);
  }
  return { user, state: next };
}

export async function updateUserAvatar(id: string, avatarData: string) {
  const sql = await neonSql();
  if (sql) {
    await sql`UPDATE kas_users SET avatar_data = ${avatarData} WHERE id = ${id}`;
    return;
  }
  const db = await readFileDb();
  const user = db.users.find((u) => u.id === id);
  if (!user) throw new Error("User tidak ditemukan");
  user.avatarData = avatarData;
  await writeFileDb(db);
}

export async function deleteUserById(id: string, email?: string) {
  const sql = await neonSql();
  if (sql) {
    await sql`DELETE FROM kas_users WHERE id = ${id}`;
    if (email) {
      await sql`DELETE FROM kas_auth_codes WHERE email = ${email.trim().toLowerCase()}`;
    }
    return;
  }
  const db = await readFileDb();
  db.users = db.users.filter((u) => u.id !== id);
  if (email) {
    const key = email.trim().toLowerCase();
    db.authCodes = (db.authCodes ?? []).filter((c) => c.email !== key);
  }
  await writeFileDb(db);
}
