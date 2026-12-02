import { getDb, newId } from '../lib/db';
import { TRUST } from '../lib/trust';
import type { User } from '../types';

type UserRow = {
  id: string;
  edu_email: string;
  university_domain: string;
  full_name: string;
  department: string | null;
  class_year: string | null;
  default_pickup_point: string | null;
  trust_score: number;
  completed_count: number;
  is_verified: number;
  created_at: number;
};

function mapUser(row: UserRow): User {
  return {
    id: row.id,
    eduEmail: row.edu_email,
    universityDomain: row.university_domain,
    fullName: row.full_name,
    department: row.department,
    classYear: row.class_year,
    defaultPickupPoint: row.default_pickup_point,
    trustScore: row.trust_score,
    completedCount: row.completed_count,
    isVerified: !!row.is_verified,
    createdAt: row.created_at,
  };
}

export async function getUserById(id: string): Promise<User | null> {
  const db = await getDb();
  const row = await db.getFirstAsync<UserRow>(
    'SELECT * FROM users WHERE id = ?',
    [id],
  );
  return row ? mapUser(row) : null;
}

export async function getUserByEmail(email: string): Promise<User | null> {
  const db = await getDb();
  const row = await db.getFirstAsync<UserRow>(
    'SELECT * FROM users WHERE edu_email = ?',
    [email.trim().toLocaleLowerCase('tr')],
  );
  return row ? mapUser(row) : null;
}

export async function upsertUser(user: User): Promise<void> {
  const db = await getDb();
  await db.runAsync(
    `INSERT OR REPLACE INTO users (
      id, edu_email, university_domain, full_name, department, class_year,
      default_pickup_point, trust_score, completed_count, is_verified, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      user.id,
      user.eduEmail,
      user.universityDomain,
      user.fullName,
      user.department,
      user.classYear,
      user.defaultPickupPoint,
      user.trustScore,
      user.completedCount,
      user.isVerified ? 1 : 0,
      user.createdAt,
    ],
  );
}

export async function findOrCreateByEmail(input: {
  email: string;
  universityDomain: string;
}): Promise<User> {
  const existing = await getUserByEmail(input.email);
  if (existing) return existing;

  const user: User = {
    id: newId('usr'),
    eduEmail: input.email.trim().toLocaleLowerCase('tr'),
    universityDomain: input.universityDomain,
    fullName: '',
    department: null,
    classYear: null,
    defaultPickupPoint: null,
    trustScore: TRUST.initial,
    completedCount: 0,
    isVerified: true,
    createdAt: Date.now(),
  };
  await upsertUser(user);
  return user;
}

export async function completeOnboarding(
  userId: string,
  data: {
    fullName: string;
    department: string;
    classYear: string;
    defaultPickupPoint: string;
  },
): Promise<User | null> {
  const db = await getDb();
  await db.runAsync(
    `UPDATE users SET
      full_name = ?,
      department = ?,
      class_year = ?,
      default_pickup_point = ?,
      is_verified = 1
     WHERE id = ?`,
    [
      data.fullName.trim(),
      data.department.trim(),
      data.classYear.trim(),
      data.defaultPickupPoint,
      userId,
    ],
  );
  return getUserById(userId);
}

export async function adjustTrust(userId: string, delta: number): Promise<void> {
  const db = await getDb();
  await db.runAsync(
    `UPDATE users SET trust_score = MAX(0, MIN(200, trust_score + ?)) WHERE id = ?`,
    [delta, userId],
  );
}

export async function bumpCompleted(userId: string): Promise<void> {
  const db = await getDb();
  await db.runAsync(
    `UPDATE users SET completed_count = completed_count + 1 WHERE id = ?`,
    [userId],
  );
}

export function needsOnboarding(user: User): boolean {
  return !user.fullName.trim() || !user.defaultPickupPoint;
}
