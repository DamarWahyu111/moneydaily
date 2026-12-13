import { mkdir, readFile, writeFile } from "fs/promises";
import path from "path";
import { neon } from "@neondatabase/serverless";
import { emptyState } from "./defaults";
import { applyRecurring } from "./finance";
import type { AppState, StoredUser } from "./types";

const FILE = path.join(process.cwd(), ".data", "kas.json");

type FileDb = { users: StoredUser[] };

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
    fileCache = { users: [] };
  }
  return fileCache;
}

async function writeFileDb(db: FileDb) {
  fileCache = db;
  await mkdir(path.dirname(FILE), { recursive: true });
  await writeFile(FILE, JSON.stringify(db, null, 2), "utf8");
}

async function neonSql() {
  const url = process.env.DATABASE_URL;
  if (!url) return null;
  const sql = neon(url);
  if (!neonReady) {
    await sql`
      CREATE TABLE IF NOT EXISTS kas_users (
        id TEXT PRIMARY KEY,
        email TEXT UNIQUE NOT NULL,
        name TEXT NOT NULL,
        password_hash TEXT NOT NULL,
        state JSONB NOT NULL DEFAULT '{}'::jsonb,
        created_at TIMESTAMPTZ NOT NULL DEFAULT now()
      )
    `;
    neonReady = true;
  }
  return sql;
}

function rowToUser(row: {
  id: string;
  email: string;
  name: string;
  password_hash: string;
  state: AppState;
  created_at: string;
}): StoredUser {
  return {
    id: row.id,
    email: row.email,
    name: row.name,
    passwordHash: row.password_hash,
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
      SELECT id, email, name, password_hash, state, created_at
      FROM kas_users WHERE email = ${key} LIMIT 1
    `;
    const row = rows[0] as
      | {
          id: string;
          email: string;
          name: string;
          password_hash: string;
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
      SELECT id, email, name, password_hash, state, created_at
      FROM kas_users WHERE id = ${id} LIMIT 1
    `;
    const row = rows[0] as
      | {
          id: string;
          email: string;
          name: string;
          password_hash: string;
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
    await sql`
      INSERT INTO kas_users (id, email, name, password_hash, state, created_at)
      VALUES (
        ${user.id},
        ${user.email},
        ${user.name},
        ${user.passwordHash},
        ${JSON.stringify(user.state)},
        ${user.createdAt}
      )
    `;
    return;
  }
  const db = await readFileDb();
  db.users.push(user);
  await writeFileDb(db);
}

export async function saveUserState(id: string, state: AppState) {
  const sql = await neonSql();
  if (sql) {
    await sql`
      UPDATE kas_users SET state = ${JSON.stringify(state)} WHERE id = ${id}
    `;
    return;
  }
  const db = await readFileDb();
  const user = db.users.find((u) => u.id === id);
  if (!user) throw new Error("User tidak ditemukan");
  user.state = state;
  await writeFileDb(db);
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
