import { getDb, newId } from '../lib/db';
import { TRUST } from '../lib/trust';
import type { ItemRequest, RequestStatus, RequestView, ShareType, ItemStatus } from '../types';
import { adjustTrust, bumpCompleted } from './usersRepo';
import { setItemStatus } from './itemsRepo';

type RequestRow = {
  id: string;
  item_id: string;
  requester_id: string;
  message: string | null;
  status: RequestStatus;
  owner_confirmed: number;
  requester_confirmed: number;
  created_at: number;
};

type RequestViewRow = RequestRow & {
  item_title: string;
  item_status: ItemStatus;
  pickup_point: string;
  share_type: ShareType;
  owner_id: string;
  counterpart_name: string;
};

function mapRequest(row: RequestRow): ItemRequest {
  return {
    id: row.id,
    itemId: row.item_id,
    requesterId: row.requester_id,
    message: row.message,
    status: row.status,
    ownerConfirmed: !!row.owner_confirmed,
    requesterConfirmed: !!row.requester_confirmed,
    createdAt: row.created_at,
  };
}

function mapRequestView(row: RequestViewRow): RequestView {
  return {
    ...mapRequest(row),
    itemTitle: row.item_title,
    itemStatus: row.item_status,
    counterpartName: row.counterpart_name,
    pickupPoint: row.pickup_point,
    shareType: row.share_type,
  };
}

export async function createRequest(input: {
  itemId: string;
  requesterId: string;
  message?: string | null;
}): Promise<ItemRequest> {
  const db = await getDb();
  const item = await db.getFirstAsync<{
    owner_id: string;
    status: ItemStatus;
  }>('SELECT owner_id, status FROM items WHERE id = ?', [input.itemId]);

  if (!item) throw new Error('Paylaşım bulunamadı.');
  if (item.status !== 'available') {
    throw new Error('Bu paylaşım şu an talep kabul etmiyor.');
  }
  if (item.owner_id === input.requesterId) {
    throw new Error('Kendi paylaşımına talep gönderemezsin.');
  }

  const existing = await db.getFirstAsync<{ id: string }>(
    `SELECT id FROM requests
     WHERE item_id = ? AND requester_id = ? AND status IN ('pending', 'accepted')`,
    [input.itemId, input.requesterId],
  );
  if (existing) throw new Error('Bu paylaşım için zaten açık bir talebin var.');

  const request: ItemRequest = {
    id: newId('req'),
    itemId: input.itemId,
    requesterId: input.requesterId,
    message: input.message?.trim() || null,
    status: 'pending',
    ownerConfirmed: false,
    requesterConfirmed: false,
    createdAt: Date.now(),
  };

  await db.runAsync(
    `INSERT INTO requests (
      id, item_id, requester_id, message, status,
      owner_confirmed, requester_confirmed, created_at
    ) VALUES (?, ?, ?, ?, ?, 0, 0, ?)`,
    [
      request.id,
      request.itemId,
      request.requesterId,
      request.message,
      request.status,
      request.createdAt,
    ],
  );

  return request;
}

export async function acceptRequest(requestId: string, ownerId: string): Promise<void> {
  const db = await getDb();
  const row = await db.getFirstAsync<{
    id: string;
    item_id: string;
    status: RequestStatus;
    owner_id: string;
  }>(
    `SELECT r.id, r.item_id, r.status, i.owner_id
     FROM requests r
     JOIN items i ON i.id = r.item_id
     WHERE r.id = ?`,
    [requestId],
  );

  if (!row) throw new Error('Talep bulunamadı.');
  if (row.owner_id !== ownerId) throw new Error('Bu talebi yalnızca sahibi onaylayabilir.');
  if (row.status !== 'pending') throw new Error('Talep artık bekleyen durumda değil.');

  await db.runAsync(`UPDATE requests SET status = 'accepted' WHERE id = ?`, [requestId]);
  await setItemStatus(row.item_id, 'reserved');
  await db.runAsync(
    `UPDATE requests SET status = 'rejected'
     WHERE item_id = ? AND id != ? AND status = 'pending'`,
    [row.item_id, requestId],
  );
}

export async function rejectRequest(
  requestId: string,
  actorId: string,
): Promise<void> {
  const db = await getDb();
  const row = await db.getFirstAsync<{
    id: string;
    item_id: string;
    status: RequestStatus;
    owner_id: string;
  }>(
    `SELECT r.id, r.item_id, r.status, i.owner_id
     FROM requests r
     JOIN items i ON i.id = r.item_id
     WHERE r.id = ?`,
    [requestId],
  );
  if (!row) throw new Error('Talep bulunamadı.');
  if (row.owner_id !== actorId) throw new Error('Reddetme yetkisi yok.');
  if (row.status !== 'pending') throw new Error('Yalnızca bekleyen talepler reddedilebilir.');

  await db.runAsync(`UPDATE requests SET status = 'rejected' WHERE id = ?`, [requestId]);
}

export async function cancelRequest(
  requestId: string,
  actorId: string,
  opts?: { penalize?: boolean },
): Promise<void> {
  const db = await getDb();
  const row = await db.getFirstAsync<{
    id: string;
    item_id: string;
    status: RequestStatus;
    requester_id: string;
    owner_id: string;
  }>(
    `SELECT r.id, r.item_id, r.status, r.requester_id, i.owner_id
     FROM requests r
     JOIN items i ON i.id = r.item_id
     WHERE r.id = ?`,
    [requestId],
  );
  if (!row) throw new Error('Talep bulunamadı.');
  if (row.requester_id !== actorId && row.owner_id !== actorId) {
    throw new Error('İptal yetkisi yok.');
  }
  if (row.status !== 'pending' && row.status !== 'accepted') {
    throw new Error('Bu talep iptal edilemez.');
  }

  const wasAccepted = row.status === 'accepted';
  await db.runAsync(`UPDATE requests SET status = 'cancelled' WHERE id = ?`, [requestId]);

  if (wasAccepted) {
    await setItemStatus(row.item_id, 'available');
    if (opts?.penalize !== false) {
      await adjustTrust(actorId, -TRUST.cancelPenalty);
    }
  }
}

export async function confirmDelivery(
  requestId: string,
  role: 'owner' | 'requester',
  actorId: string,
): Promise<void> {
  const db = await getDb();
  const row = await db.getFirstAsync<{
    id: string;
    item_id: string;
    status: RequestStatus;
    requester_id: string;
    owner_id: string;
    owner_confirmed: number;
    requester_confirmed: number;
  }>(
    `SELECT r.id, r.item_id, r.status, r.requester_id, i.owner_id,
            r.owner_confirmed, r.requester_confirmed
     FROM requests r
     JOIN items i ON i.id = r.item_id
     WHERE r.id = ?`,
    [requestId],
  );

  if (!row) throw new Error('Talep bulunamadı.');
  if (row.status !== 'accepted') {
    throw new Error('Yalnızca onaylanmış talepler teslim edilebilir.');
  }
  if (role === 'owner' && row.owner_id !== actorId) {
    throw new Error('Sahip onayı için yetki yok.');
  }
  if (role === 'requester' && row.requester_id !== actorId) {
    throw new Error('Talep eden onayı için yetki yok.');
  }

  const ownerConfirmed = role === 'owner' ? 1 : row.owner_confirmed;
  const requesterConfirmed = role === 'requester' ? 1 : row.requester_confirmed;

  await db.runAsync(
    `UPDATE requests SET owner_confirmed = ?, requester_confirmed = ? WHERE id = ?`,
    [ownerConfirmed, requesterConfirmed, requestId],
  );

  if (ownerConfirmed && requesterConfirmed) {
    await db.runAsync(`UPDATE requests SET status = 'completed' WHERE id = ?`, [requestId]);
    await setItemStatus(row.item_id, 'completed');
    await adjustTrust(row.owner_id, TRUST.completeBonus);
    await adjustTrust(row.requester_id, TRUST.completeBonus);
    await bumpCompleted(row.owner_id);
    await bumpCompleted(row.requester_id);
  }
}

export async function listIncoming(ownerId: string): Promise<RequestView[]> {
  const db = await getDb();
  const rows = await db.getAllAsync<RequestViewRow>(
    `SELECT r.*,
            i.title AS item_title,
            i.status AS item_status,
            i.pickup_point AS pickup_point,
            i.share_type AS share_type,
            i.owner_id AS owner_id,
            u.full_name AS counterpart_name
     FROM requests r
     JOIN items i ON i.id = r.item_id
     JOIN users u ON u.id = r.requester_id
     WHERE i.owner_id = ?
     ORDER BY r.created_at DESC`,
    [ownerId],
  );
  return rows.map(mapRequestView);
}

export async function listOutgoing(requesterId: string): Promise<RequestView[]> {
  const db = await getDb();
  const rows = await db.getAllAsync<RequestViewRow>(
    `SELECT r.*,
            i.title AS item_title,
            i.status AS item_status,
            i.pickup_point AS pickup_point,
            i.share_type AS share_type,
            i.owner_id AS owner_id,
            u.full_name AS counterpart_name
     FROM requests r
     JOIN items i ON i.id = r.item_id
     JOIN users u ON u.id = i.owner_id
     WHERE r.requester_id = ?
     ORDER BY r.created_at DESC`,
    [requesterId],
  );
  return rows.map(mapRequestView);
}

export async function getRequestById(id: string): Promise<ItemRequest | null> {
  const db = await getDb();
  const row = await db.getFirstAsync<RequestRow>(
    'SELECT * FROM requests WHERE id = ?',
    [id],
  );
  return row ? mapRequest(row) : null;
}
