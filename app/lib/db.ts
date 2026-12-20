import * as SQLite from 'expo-sqlite';
import type { User, Item, Request, Draft } from '@/types';

const db = SQLite.openDatabaseSync('kampusdevir.db');

export function initDatabase() {
  db.execSync(`
    PRAGMA journal_mode = WAL;
    PRAGMA foreign_keys = ON;

    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      edu_email TEXT UNIQUE NOT NULL,
      university_domain TEXT NOT NULL,
      display_name TEXT NOT NULL,
      avatar_uri TEXT,
      trust_score INTEGER NOT NULL DEFAULT 100,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS items (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      owner_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      title TEXT NOT NULL,
      description TEXT NOT NULL,
      share_type TEXT NOT NULL CHECK (share_type IN ('free', 'swap')),
      status TEXT NOT NULL CHECK (status IN ('available', 'reserved', 'completed')) DEFAULT 'available',
      pickup_point TEXT NOT NULL,
      image_uri TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS requests (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      item_id INTEGER NOT NULL REFERENCES items(id) ON DELETE CASCADE,
      requester_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      status TEXT NOT NULL CHECK (status IN ('pending', 'accepted', 'completed', 'cancelled')) DEFAULT 'pending',
      owner_confirmed INTEGER NOT NULL DEFAULT 0,
      requester_confirmed INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now')),
      UNIQUE(item_id, requester_id)
    );

    CREATE TABLE IF NOT EXISTS drafts (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      client_draft_id TEXT,
      category TEXT DEFAULT 'Diğer',
      title TEXT NOT NULL,
      description TEXT NOT NULL,
      share_type TEXT NOT NULL CHECK (share_type IN ('free', 'swap')),
      pickup_point TEXT NOT NULL,
      image_uri TEXT,
      pending_publish INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE INDEX IF NOT EXISTS idx_items_owner ON items(owner_id);
    CREATE INDEX IF NOT EXISTS idx_items_status ON items(status);
    CREATE INDEX IF NOT EXISTS idx_items_university ON items(owner_id);
    CREATE INDEX IF NOT EXISTS idx_requests_item ON requests(item_id);
    CREATE INDEX IF NOT EXISTS idx_requests_requester ON requests(requester_id);
    CREATE INDEX IF NOT EXISTS idx_drafts_user ON drafts(user_id);
  `);

  // Safe schema evolution for existing local SQLite databases
  const draftCols = db.getAllSync<{ name: string }>('PRAGMA table_info(drafts)');
  const colNames = new Set(draftCols.map(c => c.name));
  if (!colNames.has('client_draft_id')) {
    db.execSync('ALTER TABLE drafts ADD COLUMN client_draft_id TEXT');
  }
  if (!colNames.has('category')) {
    db.execSync("ALTER TABLE drafts ADD COLUMN category TEXT DEFAULT 'Diğer'");
  }
}

export function getDatabase() {
  return db;
}

export const usersRepo = {
  create: (eduEmail: string, universityDomain: string, displayName: string): number => {
    const result = db.runSync(
      'INSERT INTO users (edu_email, university_domain, display_name, trust_score) VALUES (?, ?, ?, 100)',
      [eduEmail, universityDomain, displayName]
    );
    return result.lastInsertRowId;
  },

  findByEmail: (eduEmail: string): User | null => {
    return db.getFirstSync<User>('SELECT * FROM users WHERE edu_email = ?', [eduEmail]);
  },

  findById: (id: number): User | null => {
    return db.getFirstSync<User>('SELECT * FROM users WHERE id = ?', [id]);
  },

  updateTrustScore: (userId: number, delta: number): void => {
    db.runSync('UPDATE users SET trust_score = trust_score + ?, updated_at = datetime(\'now\') WHERE id = ?', [delta, userId]);
  },

  updateProfile: (userId: number, data: Partial<Pick<User, 'display_name' | 'avatar_uri'>>): void => {
    const fields = Object.keys(data).map(k => `${k} = ?`).join(', ');
    const values = Object.values(data);
    if (fields) {
      db.runSync(`UPDATE users SET ${fields}, updated_at = datetime('now') WHERE id = ?`, [...values, userId]);
    }
  },

  getAll: (): User[] => {
    return db.getAllSync<User>('SELECT * FROM users ORDER BY created_at DESC');
  },
};

export const itemsRepo = {
  create: (data: Omit<Item, 'id' | 'created_at' | 'updated_at' | 'owner'>): number => {
    const result = db.runSync(
      `INSERT INTO items (owner_id, title, description, share_type, status, pickup_point, image_uri)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [data.owner_id, data.title, data.description, data.share_type, data.status, data.pickup_point, data.image_uri || null]
    );
    return result.lastInsertRowId;
  },

  findById: (id: number): (Item & { owner: User }) | null => {
    return db.getFirstSync<any>(`
      SELECT i.*, u.id as owner_id, u.edu_email, u.university_domain, u.display_name, u.avatar_uri, u.trust_score, u.created_at as owner_created_at, u.updated_at as owner_updated_at
      FROM items i
      JOIN users u ON i.owner_id = u.id
      WHERE i.id = ?
    `, [id]);
  },

  findAvailableByUniversity: (universityDomain: string, excludeUserId: number): (Item & { owner: User })[] => {
    return db.getAllSync<any>(`
      SELECT i.*, u.id as owner_id, u.edu_email, u.university_domain, u.display_name, u.avatar_uri, u.trust_score, u.created_at as owner_created_at, u.updated_at as owner_updated_at
      FROM items i
      JOIN users u ON i.owner_id = u.id
      WHERE u.university_domain = ? AND i.owner_id != ? AND i.status = 'available'
      ORDER BY i.created_at DESC
    `, [universityDomain, excludeUserId]);
  },

  findByOwner: (ownerId: number): Item[] => {
    return db.getAllSync<Item>('SELECT * FROM items WHERE owner_id = ? ORDER BY created_at DESC', [ownerId]);
  },

  updateStatus: (itemId: number, status: Item['status']): void => {
    db.runSync('UPDATE items SET status = ?, updated_at = datetime(\'now\') WHERE id = ?', [status, itemId]);
  },

  update: (itemId: number, data: Partial<Pick<Item, 'title' | 'description' | 'share_type' | 'pickup_point' | 'image_uri'>>): void => {
    const fields = Object.keys(data).map(k => `${k} = ?`).join(', ');
    const values = Object.values(data);
    if (fields) {
      db.runSync(`UPDATE items SET ${fields}, updated_at = datetime('now') WHERE id = ?`, [...values, itemId]);
    }
  },

  delete: (itemId: number): void => {
    db.runSync('DELETE FROM items WHERE id = ?', [itemId]);
  },
};

export const requestsRepo = {
  create: (itemId: number, requesterId: number): number => {
    try {
      const result = db.runSync(
        'INSERT INTO requests (item_id, requester_id, status) VALUES (?, ?, \'pending\')',
        [itemId, requesterId]
      );
      return result.lastInsertRowId;
    } catch (e) {
      throw new Error('Bu ilan için zaten talep gönderdiniz');
    }
  },

  findById: (id: number): (Request & { item: Item; requester: User }) | null => {
    return db.getFirstSync<any>(`
      SELECT r.*, i.*, u.id as requester_id, u.edu_email, u.university_domain, u.display_name, u.avatar_uri, u.trust_score, u.created_at as requester_created_at, u.updated_at as requester_updated_at
      FROM requests r
      JOIN items i ON r.item_id = i.id
      JOIN users u ON r.requester_id = u.id
      WHERE r.id = ?
    `, [id]);
  },

  findByItem: (itemId: number): (Request & { requester: User })[] => {
    return db.getAllSync<any>(`
      SELECT r.*, u.id as requester_id, u.edu_email, u.university_domain, u.display_name, u.avatar_uri, u.trust_score, u.created_at as requester_created_at, u.updated_at as requester_updated_at
      FROM requests r
      JOIN users u ON r.requester_id = u.id
      WHERE r.item_id = ?
      ORDER BY r.created_at ASC
    `, [itemId]);
  },

  findByRequester: (requesterId: number): (Request & { item: Item & { owner: User } })[] => {
    return db.getAllSync<any>(`
      SELECT r.*, i.*, u.id as owner_id, u.edu_email, u.university_domain, u.display_name, u.avatar_uri, u.trust_score, u.created_at as owner_created_at, u.updated_at as owner_updated_at
      FROM requests r
      JOIN items i ON r.item_id = i.id
      JOIN users u ON i.owner_id = u.id
      WHERE r.requester_id = ?
      ORDER BY r.created_at DESC
    `, [requesterId]);
  },

  findPendingByItem: (itemId: number): Request[] => {
    return db.getAllSync<Request>('SELECT * FROM requests WHERE item_id = ? AND status = \'pending\'', [itemId]);
  },

  accept: (requestId: number): void => {
    db.runSync('UPDATE requests SET status = \'accepted\', owner_confirmed = 1, updated_at = datetime(\'now\') WHERE id = ?', [requestId]);
    db.runSync('UPDATE items SET status = \'reserved\', updated_at = datetime(\'now\') WHERE id = (SELECT item_id FROM requests WHERE id = ?)', [requestId]);
    db.runSync('UPDATE requests SET status = \'cancelled\', updated_at = datetime(\'now\') WHERE item_id = (SELECT item_id FROM requests WHERE id = ?) AND id != ? AND status = \'pending\'', [requestId, requestId]);
  },

  confirmBoth: (requestId: number): void => {
    db.runSync('UPDATE requests SET requester_confirmed = 1, updated_at = datetime(\'now\') WHERE id = ?', [requestId]);
    db.runSync('UPDATE requests SET status = \'completed\', updated_at = datetime(\'now\') WHERE id = ? AND owner_confirmed = 1 AND requester_confirmed = 1', [requestId]);
    db.runSync('UPDATE items SET status = \'completed\', updated_at = datetime(\'now\') WHERE id = (SELECT item_id FROM requests WHERE id = ?)', [requestId]);
  },

  cancel: (requestId: number, _userId: number, isOwner: boolean): void => {
    if (isOwner) {
      db.runSync('UPDATE requests SET status = \'cancelled\', updated_at = datetime(\'now\') WHERE id = ?', [requestId]);
      db.runSync('UPDATE items SET status = \'available\', updated_at = datetime(\'now\') WHERE id = (SELECT item_id FROM requests WHERE id = ?)', [requestId]);
    } else {
      db.runSync('UPDATE requests SET status = \'cancelled\', updated_at = datetime(\'now\') WHERE id = ?', [requestId]);
    }
  },
};

export const draftsRepo = {
  create: (data: Omit<Draft, 'id' | 'created_at' | 'updated_at'>): number => {
    const clientDraftId =
      data.client_draft_id ||
      `draft_${data.user_id}_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
    const result = db.runSync(
      `INSERT INTO drafts (user_id, client_draft_id, category, title, description, share_type, pickup_point, image_uri, pending_publish)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        data.user_id,
        clientDraftId,
        data.category || 'Diğer',
        data.title,
        data.description,
        data.share_type,
        data.pickup_point,
        data.image_uri || null,
        data.pending_publish ? 1 : 0,
      ]
    );
    return result.lastInsertRowId;
  },

  findByUser: (userId: number): Draft[] => {
    return db.getAllSync<Draft>('SELECT * FROM drafts WHERE user_id = ? ORDER BY updated_at DESC', [userId]);
  },

  findPendingPublish: (userId: number): Draft[] => {
    return db.getAllSync<Draft>('SELECT * FROM drafts WHERE user_id = ? AND pending_publish = 1', [userId]);
  },

  update: (
    draftId: number,
    data: Partial<
      Pick<
        Draft,
        'client_draft_id' | 'category' | 'title' | 'description' | 'share_type' | 'pickup_point' | 'image_uri' | 'pending_publish'
      >
    >
  ): void => {
    const fields = Object.keys(data).map(k => `${k} = ?`).join(', ');
    const values = Object.values(data).map(v => (typeof v === 'boolean' ? (v ? 1 : 0) : v));
    if (fields) {
      db.runSync(`UPDATE drafts SET ${fields}, updated_at = datetime('now') WHERE id = ?`, [...values, draftId]);
    }
  },

  delete: (draftId: number): void => {
    db.runSync('DELETE FROM drafts WHERE id = ?', [draftId]);
  },

  markPublished: (draftId: number): void => {
    db.runSync('UPDATE drafts SET pending_publish = 0, updated_at = datetime(\'now\') WHERE id = ?', [draftId]);
  },
};

export function resetDatabase() {
  db.execSync(`
    DROP TABLE IF EXISTS requests;
    DROP TABLE IF EXISTS items;
    DROP TABLE IF EXISTS drafts;
    DROP TABLE IF EXISTS users;
  `);
  initDatabase();
}