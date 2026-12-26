import {
  supabase,
  uploadMediaIfLocal,
  uploadPrivateVisualSearchImage,
  getOrCreateDeviceHash,
  SUPABASE_URL,
  SUPABASE_ANON_KEY,
} from '@/lib/supabase';
import { sendPushNotificationToUser } from '@/lib/notifications';
import type { User, Item, Request, ChatMessage, VisualMatchResult } from '@/types';

export type ItemWithOwner = Item & { owner: User };
export type RequestWithRelations = Request & {
  item: Item & { owner: User };
  requester: User;
};

export interface ConversationSummary {
  requestId: number;
  requestStatus: Request['status'];
  item: Item & { owner: User };
  otherUser: User;
  isOwner: boolean;
  lastMessage: ChatMessage | null;
  messageCount: number;
  lastActivityAt: string;
}

export const cloudUsersRepo = {
  async findByAuthUid(authUid: string): Promise<User | null> {
    const { data, error } = await supabase
      .from('kd_users')
      .select('*')
      .eq('auth_user_id', authUid)
      .maybeSingle();

    if (error) throw new Error(error.message);
    return data as User | null;
  },

  async findByEmail(email: string): Promise<User | null> {
    const { data, error } = await supabase
      .from('kd_users')
      .select('*')
      .eq('edu_email', email.trim().toLowerCase())
      .maybeSingle();

    if (error) throw new Error(error.message);
    return data as User | null;
  },

  async findById(id: number): Promise<User | null> {
    const { data, error } = await supabase
      .from('kd_users')
      .select('*')
      .eq('id', id)
      .maybeSingle();

    if (error) throw new Error(error.message);
    return data as User | null;
  },

  async ensureProfile(authUid: string, eduEmail: string, displayName?: string): Promise<User> {
    const normalizedEmail = eduEmail.trim().toLowerCase();
    const existing = await this.findByAuthUid(authUid);
    const trimmedName = displayName?.trim();

    if (existing) {
      if (trimmedName && trimmedName.length >= 2 && existing.display_name !== trimmedName) {
        return this.updateProfile(existing.id, { display_name: trimmedName });
      }
      return existing;
    }

    const fallbackName = normalizedEmail.split('@')[0] || 'Öğrenci';
    const finalName =
      trimmedName && trimmedName.length >= 2
        ? trimmedName
        : fallbackName.length >= 2
          ? fallbackName
          : `${fallbackName} Öğrenci`;
    const universityDomain = normalizedEmail.split('@')[1] || '';

    const { data, error } = await supabase
      .from('kd_users')
      .insert({
        auth_user_id: authUid,
        edu_email: normalizedEmail,
        university_domain: universityDomain,
        display_name: finalName,
        trust_score: 100,
      })
      .select('*')
      .single();

    if (error) {
      if (error.code === '23505') {
        const refetched = await this.findByAuthUid(authUid);
        if (refetched) return refetched;
      }
      throw new Error(error.message);
    }

    return data as User;
  },

  async updateProfile(
    userId: number,
    data: Partial<
      Pick<
        User,
        'display_name' | 'avatar_uri' | 'department' | 'class_year' | 'preferred_pickup' | 'bio'
      >
    >
  ): Promise<User> {
    const updates: Record<string, unknown> = {
      updated_at: new Date().toISOString(),
    };
    if (data.display_name !== undefined) {
      updates.display_name = data.display_name.trim();
    }
    if (data.avatar_uri !== undefined) {
      updates.avatar_uri = data.avatar_uri
        ? await uploadMediaIfLocal(data.avatar_uri, 'avatars')
        : null;
    }
    if (data.department !== undefined) {
      updates.department = data.department?.trim() || null;
    }
    if (data.class_year !== undefined) {
      updates.class_year = data.class_year?.trim() || null;
    }
    if (data.preferred_pickup !== undefined) {
      updates.preferred_pickup = data.preferred_pickup?.trim() || null;
    }
    if (data.bio !== undefined) {
      updates.bio = data.bio?.trim() || null;
    }

    const { data: updated, error } = await supabase
      .from('kd_users')
      .update(updates)
      .eq('id', userId)
      .select('*')
      .single();

    if (error) throw new Error(error.message);
    return updated as User;
  },

  async savePushToken(userId: number, expoPushToken: string): Promise<void> {
    await supabase
      .from('kd_users')
      .update({ expo_push_token: expoPushToken, updated_at: new Date().toISOString() })
      .eq('id', userId);
  },

  async deleteMyAccount(): Promise<void> {
    const { error } = await supabase.rpc('kd_delete_my_account');
    if (error) throw new Error(error.message);
  },

  async recordDeviceSignal(
    action: 'session_open' | 'confirm_delivery' = 'session_open'
  ): Promise<void> {
    try {
      const deviceHash = await getOrCreateDeviceHash();
      await supabase.rpc('kd_record_device_signal', {
        p_device_hash: deviceHash,
        p_action: action,
      });
    } catch {
      // Security signal telemetry must never interrupt user flow
    }
  },
};

export const cloudItemsRepo = {
  async create(
    data: Omit<Item, 'id' | 'created_at' | 'updated_at' | 'owner'>
  ): Promise<number> {
    const uploadedImageUri = await uploadMediaIfLocal(data.image_uri, 'items');
    const { data: inserted, error } = await supabase
      .from('kd_items')
      .insert({
        owner_id: data.owner_id,
        category: data.category || 'Diğer',
        title: data.title,
        description: data.description,
        share_type: data.share_type,
        status: data.status,
        pickup_point: data.pickup_point,
        image_uri: uploadedImageUri ?? null,
        client_draft_id: data.client_draft_id ?? null,
      })
      .select('id')
      .single();

    if (error) {
      // Idempotent offline sync: if this draft was already published before a crash/retry, return existing item ID
      if (error.code === '23505' && data.client_draft_id) {
        const { data: existing } = await supabase
          .from('kd_items')
          .select('id')
          .eq('owner_id', data.owner_id)
          .eq('client_draft_id', data.client_draft_id)
          .maybeSingle();
        if (existing?.id) {
          return existing.id as number;
        }
      }
      throw new Error(error.message);
    }
    return inserted.id as number;
  },

  async findById(id: number): Promise<ItemWithOwner | null> {
    const { data, error } = await supabase
      .from('kd_items')
      .select('*, owner:kd_users!owner_id(*)')
      .eq('id', id)
      .maybeSingle();

    if (error) throw new Error(error.message);
    return data as ItemWithOwner | null;
  },

  async findAvailableByUniversity(
    universityDomain: string,
    excludeUserId: number,
    onlySameCampus = false
  ): Promise<ItemWithOwner[]> {
    let query = supabase
      .from('kd_items')
      .select('*, owner:kd_users!inner(*)')
      .eq('status', 'available')
      .neq('owner_id', excludeUserId)
      .order('created_at', { ascending: false });

    if (onlySameCampus && universityDomain) {
      query = query.eq('owner.university_domain', universityDomain);
    }

    const { data, error } = await query;

    if (error) throw new Error(error.message);
    const items = (data || []) as ItemWithOwner[];
    if (!onlySameCampus && universityDomain) {
      items.sort((a, b) => {
        const aSame = a.owner?.university_domain === universityDomain ? 0 : 1;
        const bSame = b.owner?.university_domain === universityDomain ? 0 : 1;
        return aSame - bSame;
      });
    }
    return items;
  },

  async findByOwner(ownerId: number): Promise<Item[]> {
    const { data, error } = await supabase
      .from('kd_items')
      .select('*')
      .eq('owner_id', ownerId)
      .order('created_at', { ascending: false });

    if (error) throw new Error(error.message);
    return (data || []) as Item[];
  },

  async update(
    itemId: number,
    data: Partial<
      Pick<Item, 'category' | 'title' | 'description' | 'share_type' | 'pickup_point' | 'image_uri'>
    >
  ): Promise<void> {
    const updates: Record<string, unknown> = { ...data, updated_at: new Date().toISOString() };
    if (data.image_uri !== undefined) {
      updates.image_uri = data.image_uri
        ? await uploadMediaIfLocal(data.image_uri, 'items')
        : null;
    }

    const { error } = await supabase.from('kd_items').update(updates).eq('id', itemId);
    if (error) throw new Error(error.message);
  },

  async delete(itemId: number): Promise<void> {
    const { error } = await supabase.from('kd_items').delete().eq('id', itemId);
    if (error) throw new Error(error.message);
  },
};

export const cloudRequestsRepo = {
  async create(itemId: number, requesterId: number): Promise<number> {
    const { data, error } = await supabase
      .from('kd_requests')
      .insert({
        item_id: itemId,
        requester_id: requesterId,
        status: 'pending',
        owner_confirmed: false,
        requester_confirmed: false,
      })
      .select('id')
      .single();

    if (error) {
      if (error.code === '23505') {
        throw new Error('Bu ilan için zaten talep gönderdiniz');
      }
      throw new Error(error.message);
    }

    const item = await cloudItemsRepo.findById(itemId);
    if (item?.owner_id) {
      void sendPushNotificationToUser(
        item.owner_id,
        'Yeni İlan Talebi!',
        `"${item.title}" ilanınız için yeni bir öğrenci talebi geldi.`,
        { type: 'new_request', requestId: data.id, itemId }
      );
    }

    return data.id as number;
  },

  async findById(requestId: number): Promise<RequestWithRelations | null> {
    const { data, error } = await supabase
      .from('kd_requests')
      .select(
        '*, item:kd_items!inner(*, owner:kd_users!owner_id(*)), requester:kd_users!requester_id(*)'
      )
      .eq('id', requestId)
      .maybeSingle();

    if (error) throw new Error(error.message);
    return data as RequestWithRelations | null;
  },

  async findByRequester(requesterId: number): Promise<RequestWithRelations[]> {
    const { data, error } = await supabase
      .from('kd_requests')
      .select(
        '*, item:kd_items!inner(*, owner:kd_users!owner_id(*)), requester:kd_users!requester_id(*)'
      )
      .eq('requester_id', requesterId)
      .order('created_at', { ascending: false });

    if (error) throw new Error(error.message);
    return (data || []) as RequestWithRelations[];
  },

  async findReceivedByOwner(ownerId: number): Promise<RequestWithRelations[]> {
    const { data, error } = await supabase
      .from('kd_requests')
      .select(
        '*, item:kd_items!inner(*, owner:kd_users!owner_id(*)), requester:kd_users!requester_id(*)'
      )
      .eq('item.owner_id', ownerId)
      .order('created_at', { ascending: false });

    if (error) throw new Error(error.message);
    return (data || []) as RequestWithRelations[];
  },

  async accept(requestId: number): Promise<void> {
    const { error } = await supabase.rpc('kd_accept_request', { p_request_id: requestId });
    if (error) throw new Error(error.message);

    const req = await this.findById(requestId);
    if (req?.requester_id) {
      void sendPushNotificationToUser(
        req.requester_id,
        'Talebiniz Onaylandı!',
        `"${req.item.title}" sizin için ayrıldı. Sohbetten buluşma saatini belirleyebilirsiniz.`,
        { type: 'request_accepted', requestId }
      );
    }
  },

  async confirmDelivery(requestId: number, actorUserId?: number): Promise<void> {
    await cloudUsersRepo.recordDeviceSignal('confirm_delivery');
    const before = await this.findById(requestId);
    const { error } = await supabase.rpc('kd_confirm_delivery', { p_request_id: requestId });
    if (error) throw new Error(error.message);

    const after = await this.findById(requestId);
    const ref = after || before;
    if (!ref) return;

    const targetUserId =
      actorUserId && actorUserId === ref.item.owner_id ? ref.requester_id : ref.item.owner_id;

    if (after?.status === 'completed') {
      void sendPushNotificationToUser(
        targetUserId,
        'Teslimat Tamamlandı! 🎉',
        `"${ref.item.title}" teslimatı her iki tarafça onaylandı. Güven puanınız ve teslim rozetiniz güncellendi.`,
        { type: 'delivery_completed', requestId }
      );
    } else {
      void sendPushNotificationToUser(
        targetUserId,
        'Teslim Onayı Bekleniyor',
        `"${ref.item.title}" için karşı taraf teslimi onayladı. Hareketler ekranından siz de onaylayabilirsiniz.`,
        { type: 'delivery_confirmed', requestId }
      );
    }
  },

  async cancel(requestId: number, actorUserId?: number, isOwner?: boolean): Promise<void> {
    const req = await this.findById(requestId);
    const { error } = await supabase.rpc('kd_cancel_request', { p_request_id: requestId });
    if (error) throw new Error(error.message);

    if (!req) return;
    const ownerCancelled =
      isOwner !== undefined ? isOwner : actorUserId === req.item.owner_id;
    const targetUserId = ownerCancelled ? req.requester_id : req.item.owner_id;

    if (ownerCancelled) {
      void sendPushNotificationToUser(
        targetUserId,
        'Talebiniz Reddedildi',
        `"${req.item.title}" için gönderdiğiniz talep ilan sahibi tarafından reddedildi veya iptal edildi.`,
        { type: 'request_rejected', requestId }
      );
    } else {
      void sendPushNotificationToUser(
        targetUserId,
        'Talep İptal Edildi',
        `"${req.item.title}" için gelen talep talep eden öğrenci tarafından iptal edildi.`,
        { type: 'request_cancelled', requestId }
      );
    }
  },
};

export const cloudMessagesRepo = {
  async listConversations(userId: number): Promise<ConversationSummary[]> {
    const [sent, received] = await Promise.all([
      cloudRequestsRepo.findByRequester(userId),
      cloudRequestsRepo.findReceivedByOwner(userId),
    ]);

    const byId = new Map<number, RequestWithRelations>();
    for (const req of [...sent, ...received]) {
      if (!byId.has(req.id)) byId.set(req.id, req);
    }

    const allRequests = Array.from(byId.values());
    if (allRequests.length === 0) return [];

    const requestIds = allRequests.map(r => r.id);
    const { data: msgRows, error } = await supabase
      .from('kd_messages')
      .select('*, sender:kd_users!sender_id(id, display_name, avatar_uri)')
      .in('request_id', requestIds)
      .order('created_at', { ascending: false });

    if (error) throw new Error(error.message);

    const latestByReq = new Map<number, ChatMessage>();
    const countByReq = new Map<number, number>();
    for (const msg of (msgRows || []) as ChatMessage[]) {
      countByReq.set(msg.request_id, (countByReq.get(msg.request_id) || 0) + 1);
      if (!latestByReq.has(msg.request_id)) {
        latestByReq.set(msg.request_id, msg);
      }
    }

    const conversations: ConversationSummary[] = [];
    for (const req of allRequests) {
      const lastMessage = latestByReq.get(req.id) ?? null;
      const messageCount = countByReq.get(req.id) ?? 0;
      const isActive = req.status === 'pending' || req.status === 'accepted';
      if (!isActive && messageCount === 0) continue;

      const isOwner = req.item.owner_id === userId;
      const otherUser = isOwner ? req.requester : req.item.owner;

      conversations.push({
        requestId: req.id,
        requestStatus: req.status,
        item: req.item,
        otherUser,
        isOwner,
        lastMessage,
        messageCount,
        lastActivityAt: lastMessage?.created_at || req.updated_at || req.created_at,
      });
    }

    conversations.sort(
      (a, b) => new Date(b.lastActivityAt).getTime() - new Date(a.lastActivityAt).getTime()
    );
    return conversations;
  },

  async listByRequest(requestId: number): Promise<ChatMessage[]> {
    const { data, error } = await supabase
      .from('kd_messages')
      .select('*, sender:kd_users!sender_id(id, display_name, avatar_uri)')
      .eq('request_id', requestId)
      .order('created_at', { ascending: true });

    if (error) throw new Error(error.message);
    return (data || []) as ChatMessage[];
  },

  async send(
    requestId: number,
    senderId: number,
    body: string,
    targetUserId?: number,
    itemTitle?: string
  ): Promise<ChatMessage> {
    const clean = body.trim();
    if (!clean) throw new Error('Mesaj boş olamaz.');

    const { data, error } = await supabase
      .from('kd_messages')
      .insert({
        request_id: requestId,
        sender_id: senderId,
        body: clean,
      })
      .select('*, sender:kd_users!sender_id(id, display_name, avatar_uri)')
      .single();

    if (error) throw new Error(error.message);

    if (targetUserId) {
      void sendPushNotificationToUser(
        targetUserId,
        itemTitle ? `Mesaj: ${itemTitle}` : 'Yeni Buluşma Mesajı',
        clean,
        { type: 'new_message', requestId }
      );
    }

    return data as ChatMessage;
  },

  async sendPickupArrival(
    requestId: number,
    senderId: number,
    senderName: string,
    pickupPoint: string,
    itemTitle: string,
    targetUserId?: number
  ): Promise<ChatMessage> {
    const body = `📍 ${pickupPoint} teslim noktasındayım, seni bekliyorum!`;
    const { data, error } = await supabase
      .from('kd_messages')
      .insert({
        request_id: requestId,
        sender_id: senderId,
        body,
      })
      .select('*, sender:kd_users!sender_id(id, display_name, avatar_uri)')
      .single();

    if (error) throw new Error(error.message);

    if (targetUserId) {
      void sendPushNotificationToUser(
        targetUserId,
        `📍 Teslim Noktası Bildirimi`,
        `${senderName} şu an ${pickupPoint} noktasında seni bekliyor (${itemTitle}).`,
        { type: 'pickup_arrival', requestId }
      );
    }

    return data as ChatMessage;
  },
};

export const cloudVisualSearchRepo = {
  async findSimilarByImage(
    localImageUri: string,
    excludeOwnerId?: number
  ): Promise<{
    storagePath: string;
    totalScanned: number;
    matches: VisualMatchResult[];
  }> {
    const storagePath = await uploadPrivateVisualSearchImage(localImageUri);

    const {
      data: { session },
    } = await supabase.auth.getSession();
    if (!session?.access_token) {
      throw new Error('Görsel arama için oturum gerekli.');
    }

    const res = await fetch(`${SUPABASE_URL}/functions/v1/kd-image-match`, {
      method: 'POST',
      headers: {
        apikey: SUPABASE_ANON_KEY,
        Authorization: `Bearer ${session.access_token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        storagePath,
        excludeOwnerId,
        limit: 8,
      }),
    });

    const json = await res.json();
    if (!res.ok || !json?.ok) {
      throw new Error(json?.error || 'Görsel benzerlik analizi başarısız oldu.');
    }

    return {
      storagePath,
      totalScanned: Number(json.totalScanned || 0),
      matches: (json.matches || []) as VisualMatchResult[],
    };
  },
};

export const cloudReportsRepo = {
  async reportItem(
    itemId: number,
    reporterId: number,
    reason: string,
    details?: string
  ): Promise<void> {
    const { error } = await supabase.from('kd_reports').insert({
      item_id: itemId,
      reporter_id: reporterId,
      reason,
      details: details?.trim() || null,
    });

    if (error) {
      if (error.code === '23505') {
        throw new Error('Bu ilanı daha önce bildirdiniz. İnceleme sırasındadır.');
      }
      throw new Error(error.message);
    }
  },
};
