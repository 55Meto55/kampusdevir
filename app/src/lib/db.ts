import * as SQLite from 'expo-sqlite';

let db: SQLite.SQLiteDatabase | null = null;

export async function getDb() {
  if (db) return db;
  db = await SQLite.openDatabaseAsync('kampusdevir.db');
  await db.execAsync(`
    PRAGMA journal_mode = WAL;
    PRAGMA foreign_keys = ON;

    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY NOT NULL,
      edu_email TEXT NOT NULL UNIQUE,
      university_domain TEXT NOT NULL,
      full_name TEXT NOT NULL,
      department TEXT,
      class_year TEXT,
      default_pickup_point TEXT,
      trust_score INTEGER NOT NULL DEFAULT 100,
      completed_count INTEGER NOT NULL DEFAULT 0,
      is_verified INTEGER NOT NULL DEFAULT 0,
      created_at INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS items (
      id TEXT PRIMARY KEY NOT NULL,
      owner_id TEXT NOT NULL,
      university_domain TEXT NOT NULL,
      title TEXT NOT NULL,
      category TEXT NOT NULL,
      course_tag TEXT,
      share_type TEXT NOT NULL,
      swap_note TEXT,
      condition_note TEXT,
      pickup_point TEXT NOT NULL,
      status TEXT NOT NULL,
      image_url TEXT,
      created_at INTEGER NOT NULL,
      FOREIGN KEY (owner_id) REFERENCES users(id)
    );

    CREATE TABLE IF NOT EXISTS requests (
      id TEXT PRIMARY KEY NOT NULL,
      item_id TEXT NOT NULL,
      requester_id TEXT NOT NULL,
      message TEXT,
      status TEXT NOT NULL,
      owner_confirmed INTEGER NOT NULL DEFAULT 0,
      requester_confirmed INTEGER NOT NULL DEFAULT 0,
      created_at INTEGER NOT NULL,
      FOREIGN KEY (item_id) REFERENCES items(id),
      FOREIGN KEY (requester_id) REFERENCES users(id)
    );

    CREATE TABLE IF NOT EXISTS meta (
      key TEXT PRIMARY KEY NOT NULL,
      value TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS drafts (
      localId TEXT PRIMARY KEY NOT NULL,
      share_type TEXT NOT NULL,
      category TEXT NOT NULL,
      title TEXT NOT NULL,
      course_tag TEXT,
      condition_note TEXT,
      swap_note TEXT,
      pickup_point TEXT NOT NULL,
      photo_local_uri TEXT,
      pendingPublish INTEGER NOT NULL DEFAULT 0,
      updatedAt INTEGER NOT NULL
    );
  `);
  return db;
}

export async function metaGet(key: string): Promise<string | null> {
  const database = await getDb();
  const row = await database.getFirstAsync<{ value: string }>(
    'SELECT value FROM meta WHERE key = ?',
    [key],
  );
  return row?.value ?? null;
}

export async function metaSet(key: string, value: string) {
  const database = await getDb();
  await database.runAsync(
    'INSERT OR REPLACE INTO meta (key, value) VALUES (?, ?)',
    [key, value],
  );
}

export function newId(prefix: string) {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}
