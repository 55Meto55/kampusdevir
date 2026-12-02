import { CATEGORY_META, type FilterKey } from '../data/categories';
import { PICKUP_POINTS } from '../data/pickupPoints';
import { getDb, newId } from '../lib/db';
import { TRUST } from '../lib/trust';
import type {
  Item,
  ItemCategory,
  ItemDraft,
  ItemStatus,
  ItemWithOwner,
  ShareType,
} from '../types';
import { upsertUser } from './usersRepo';

type ItemRow = {
  id: string;
  owner_id: string;
  university_domain: string;
  title: string;
  category: ItemCategory;
  course_tag: string | null;
  share_type: ShareType;
  swap_note: string | null;
  condition_note: string | null;
  pickup_point: string;
  status: ItemStatus;
  image_url: string | null;
  created_at: number;
};

type ItemOwnerRow = ItemRow & {
  owner_name: string;
  owner_trust: number;
};

function mapItem(row: ItemRow): Item {
  return {
    id: row.id,
    ownerId: row.owner_id,
    universityDomain: row.university_domain,
    title: row.title,
    category: row.category,
    courseTag: row.course_tag,
    shareType: row.share_type,
    swapNote: row.swap_note,
    conditionNote: row.condition_note,
    pickupPoint: row.pickup_point,
    status: row.status,
    imageUrl: row.image_url,
    createdAt: row.created_at,
  };
}

function mapItemWithOwner(row: ItemOwnerRow): ItemWithOwner {
  return {
    ...mapItem(row),
    ownerName: row.owner_name,
    ownerTrust: row.owner_trust,
  };
}

export async function upsertItem(item: Item): Promise<void> {
  const db = await getDb();
  await db.runAsync(
    `INSERT OR REPLACE INTO items (
      id, owner_id, university_domain, title, category, course_tag,
      share_type, swap_note, condition_note, pickup_point, status, image_url, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      item.id,
      item.ownerId,
      item.universityDomain,
      item.title,
      item.category,
      item.courseTag,
      item.shareType,
      item.swapNote,
      item.conditionNote,
      item.pickupPoint,
      item.status,
      item.imageUrl,
      item.createdAt,
    ],
  );
}

export async function createItem(input: {
  ownerId: string;
  universityDomain: string;
  title: string;
  category: ItemCategory;
  courseTag?: string | null;
  shareType: ShareType;
  swapNote?: string | null;
  conditionNote?: string | null;
  pickupPoint: string;
  imageUrl?: string | null;
}): Promise<Item> {
  const item: Item = {
    id: newId('itm'),
    ownerId: input.ownerId,
    universityDomain: input.universityDomain,
    title: input.title.trim(),
    category: input.category,
    courseTag: input.courseTag?.trim() || null,
    shareType: input.shareType,
    swapNote: input.shareType === 'swap' ? input.swapNote?.trim() || null : null,
    conditionNote: input.conditionNote?.trim() || null,
    pickupPoint: input.pickupPoint,
    status: 'available',
    imageUrl: input.imageUrl ?? null,
    createdAt: Date.now(),
  };
  await upsertItem(item);
  return item;
}

type DraftRow = {
  localId: string;
  share_type: ShareType;
  category: ItemCategory;
  title: string;
  course_tag: string | null;
  condition_note: string | null;
  swap_note: string | null;
  pickup_point: string;
  photo_local_uri: string | null;
  pendingPublish: number;
  updatedAt: number;
};

function mapDraft(row: DraftRow): ItemDraft {
  return {
    localId: row.localId,
    shareType: row.share_type,
    category: row.category,
    title: row.title,
    courseTag: row.course_tag,
    conditionNote: row.condition_note,
    swapNote: row.swap_note,
    pickupPoint: row.pickup_point,
    photoLocalUri: row.photo_local_uri,
    pendingPublish: row.pendingPublish,
    updatedAt: row.updatedAt,
  };
}

export async function saveDraft(
  draft: Omit<ItemDraft, 'localId' | 'updatedAt'> & { localId?: string },
): Promise<ItemDraft> {
  const db = await getDb();
  const localId = draft.localId ?? newId('drf');
  const updatedAt = Date.now();
  await db.runAsync(
    `INSERT OR REPLACE INTO drafts (
      localId, share_type, category, title, course_tag, condition_note,
      swap_note, pickup_point, photo_local_uri, pendingPublish, updatedAt
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      localId,
      draft.shareType,
      draft.category,
      draft.title,
      draft.courseTag,
      draft.conditionNote,
      draft.swapNote,
      draft.pickupPoint,
      draft.photoLocalUri,
      draft.pendingPublish,
      updatedAt,
    ],
  );
  return { ...draft, localId, updatedAt };
}

export async function listPendingDrafts(): Promise<ItemDraft[]> {
  const db = await getDb();
  const rows = await db.getAllAsync<DraftRow>(
    `SELECT * FROM drafts WHERE pendingPublish = 1 ORDER BY updatedAt ASC`,
  );
  return rows.map(mapDraft);
}

export async function clearDraft(localId: string) {
  const db = await getDb();
  await db.runAsync(`DELETE FROM drafts WHERE localId = ?`, [localId]);
}

export async function flushPendingDrafts(user: {
  id: string;
  universityDomain: string;
}): Promise<number> {
  const pending = await listPendingDrafts();
  let flushed = 0;
  for (const d of pending) {
    if (!d.title.trim()) continue;
    await createItem({
      ownerId: user.id,
      universityDomain: user.universityDomain,
      title: d.title,
      category: d.category,
      courseTag: d.courseTag,
      shareType: d.shareType,
      swapNote: d.swapNote,
      conditionNote: d.conditionNote,
      pickupPoint: d.pickupPoint,
      imageUrl: d.photoLocalUri,
    });
    await clearDraft(d.localId);
    flushed += 1;
  }
  return flushed;
}

export async function getItemById(id: string): Promise<ItemWithOwner | null> {
  const db = await getDb();
  const row = await db.getFirstAsync<ItemOwnerRow>(
    `SELECT i.*, u.full_name AS owner_name, u.trust_score AS owner_trust
     FROM items i
     JOIN users u ON u.id = i.owner_id
     WHERE i.id = ?`,
    [id],
  );
  return row ? mapItemWithOwner(row) : null;
}

export async function listDiscover(
  universityDomain: string,
): Promise<ItemWithOwner[]> {
  const db = await getDb();
  const rows = await db.getAllAsync<ItemOwnerRow>(
    `SELECT i.*, u.full_name AS owner_name, u.trust_score AS owner_trust
     FROM items i
     JOIN users u ON u.id = i.owner_id
     WHERE i.university_domain = ?
       AND i.status IN ('available', 'reserved')
     ORDER BY i.created_at DESC`,
    [universityDomain],
  );
  return rows.map(mapItemWithOwner);
}

export async function listByOwner(ownerId: string): Promise<Item[]> {
  const db = await getDb();
  const rows = await db.getAllAsync<ItemRow>(
    `SELECT * FROM items WHERE owner_id = ? ORDER BY created_at DESC`,
    [ownerId],
  );
  return rows.map(mapItem);
}

export async function setItemStatus(id: string, status: ItemStatus): Promise<void> {
  const db = await getDb();
  await db.runAsync(`UPDATE items SET status = ? WHERE id = ?`, [status, id]);
}

export function filterItems(
  items: ItemWithOwner[],
  opts: { filter: FilterKey; query?: string },
): ItemWithOwner[] {
  const q = opts.query?.trim().toLocaleLowerCase('tr') ?? '';
  return items.filter((item) => {
    if (opts.filter === 'free' && item.shareType !== 'free') return false;
    if (opts.filter === 'swap' && item.shareType !== 'swap') return false;
    if (
      opts.filter === 'book_notes' ||
      opts.filter === 'electronics' ||
      opts.filter === 'dorm_home'
    ) {
      if (item.category !== opts.filter) return false;
    }
    if (!q) return true;
    const hay = [
      item.title,
      item.conditionNote ?? '',
      item.courseTag ?? '',
      item.ownerName,
      item.pickupPoint,
      CATEGORY_META[item.category].label,
    ]
      .join(' ')
      .toLocaleLowerCase('tr');
    return hay.includes(q);
  });
}

export async function seedIfEmpty(universityDomain: string): Promise<void> {
  const db = await getDb();
  const count = await db.getFirstAsync<{ c: number }>(
    'SELECT COUNT(*) as c FROM items WHERE university_domain = ?',
    [universityDomain],
  );
  if ((count?.c ?? 0) > 0) return;

  const now = Date.now();
  const seedUsers = [
    {
      id: 'seed_zeynep',
      eduEmail: `zeynep@${universityDomain}`,
      universityDomain,
      fullName: 'Zeynep Kaya',
      department: 'Bilgisayar Mühendisliği',
      classYear: '3',
      defaultPickupPoint: PICKUP_POINTS[0],
      trustScore: TRUST.initial + 5,
      completedCount: 2,
      isVerified: true,
      createdAt: now - 10 * 24 * 60 * 60 * 1000,
    },
    {
      id: 'seed_emre',
      eduEmail: `emre@${universityDomain}`,
      universityDomain,
      fullName: 'Emre Demir',
      department: 'Elektrik-Elektronik',
      classYear: '2',
      defaultPickupPoint: PICKUP_POINTS[1],
      trustScore: TRUST.initial,
      completedCount: 1,
      isVerified: true,
      createdAt: now - 8 * 24 * 60 * 60 * 1000,
    },
  ];

  for (const u of seedUsers) {
    await upsertUser(u);
  }

  const seeds: Item[] = [
    {
      id: newId('itm'),
      ownerId: 'seed_zeynep',
      universityDomain,
      title: 'Diferansiyel denklemler notları',
      category: 'book_notes',
      courseTag: 'MAT 201',
      shareType: 'free',
      swapNote: null,
      conditionNote: 'PDF çıktı, işaretli sayfalar var.',
      pickupPoint: PICKUP_POINTS[0],
      status: 'available',
      imageUrl: null,
      createdAt: now - 40 * 60 * 1000,
    },
    {
      id: newId('itm'),
      ownerId: 'seed_emre',
      universityDomain,
      title: 'USB-C hub (4 port)',
      category: 'electronics',
      courseTag: null,
      shareType: 'swap',
      swapNote: 'HDMI adaptör veya mouse arıyorum.',
      conditionNote: 'Çalışır durumda, kutu yok.',
      pickupPoint: PICKUP_POINTS[3],
      status: 'available',
      imageUrl: null,
      createdAt: now - 3 * 60 * 60 * 1000,
    },
    {
      id: newId('itm'),
      ownerId: 'seed_zeynep',
      universityDomain,
      title: 'Masa lambası',
      category: 'dorm_home',
      courseTag: null,
      shareType: 'free',
      swapNote: null,
      conditionNote: 'LED, hafif sarı ışık.',
      pickupPoint: PICKUP_POINTS[1],
      status: 'available',
      imageUrl: null,
      createdAt: now - 6 * 60 * 60 * 1000,
    },
    {
      id: newId('itm'),
      ownerId: 'seed_emre',
      universityDomain,
      title: 'Algoritma analizi kitabı',
      category: 'book_notes',
      courseTag: 'BLM 302',
      shareType: 'free',
      swapNote: null,
      conditionNote: 'İyi durumda, kenar notları az.',
      pickupPoint: PICKUP_POINTS[0],
      status: 'available',
      imageUrl: null,
      createdAt: now - 22 * 60 * 60 * 1000,
    },
    {
      id: newId('itm'),
      ownerId: 'seed_zeynep',
      universityDomain,
      title: 'Kablosuz kulaklık',
      category: 'electronics',
      courseTag: null,
      shareType: 'swap',
      swapNote: 'Powerbank ile takas olur.',
      conditionNote: 'Şarj kutusu dahil.',
      pickupPoint: PICKUP_POINTS[4],
      status: 'available',
      imageUrl: null,
      createdAt: now - 30 * 60 * 60 * 1000,
    },
    {
      id: newId('itm'),
      ownerId: 'seed_emre',
      universityDomain,
      title: 'Yorgan kılıfı (tek kişilik)',
      category: 'dorm_home',
      courseTag: null,
      shareType: 'free',
      swapNote: null,
      conditionNote: 'Yıkanmış, temiz.',
      pickupPoint: PICKUP_POINTS[5],
      status: 'available',
      imageUrl: null,
      createdAt: now - 2 * 24 * 60 * 60 * 1000,
    },
    {
      id: newId('itm'),
      ownerId: 'seed_zeynep',
      universityDomain,
      title: 'Çizim seti (kalem + cetvel)',
      category: 'other',
      courseTag: null,
      shareType: 'free',
      swapNote: null,
      conditionNote: 'Teknik resim dersi için uygun.',
      pickupPoint: PICKUP_POINTS[2],
      status: 'available',
      imageUrl: null,
      createdAt: now - 4 * 24 * 60 * 60 * 1000,
    },
  ];

  for (const item of seeds) {
    await upsertItem(item);
  }
}
