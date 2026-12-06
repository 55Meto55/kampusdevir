import { supabase, uploadMediaIfLocal } from '@/lib/supabase';
import type { User, Item, Request } from '@/types';

export type ItemWithOwner = Item & { owner: User };
export type RequestWithRelations = Request & {
  item: Item & { owner: User };
  requester: User;
};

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
        title: data.title,
        description: data.description,
        share_type: data.share_type,
        status: data.status,
        pickup_point: data.pickup_point,
        image_uri: uploadedImageUri ?? null,
      })
      .select('id')
      .single();

    if (error) throw new Error(error.message);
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
    data: Partial<Pick<Item, 'title' | 'description' | 'share_type' | 'pickup_point' | 'image_uri'>>
  ): Promise<void> {
    const updates: Record<string, unknown> = { ...data, updated_at: new Date().toISOString() };
    if (data.image_uri !== undefined) {
      updates.image_uri = await uploadMediaIfLocal(data.image_uri, 'items');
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
    return data.id as number;
  },

  async findByRequester(requesterId: number): Promise<RequestWithRelations[]> {
    const { data, error } = await supabase
      .from('kd_requests')
      .select('*, item:kd_items!inner(*, owner:kd_users!owner_id(*)), requester:kd_users!requester_id(*)')
      .eq('requester_id', requesterId)
      .order('created_at', { ascending: false });

    if (error) throw new Error(error.message);
    return (data || []) as RequestWithRelations[];
  },

  async findReceivedByOwner(ownerId: number): Promise<RequestWithRelations[]> {
    const { data, error } = await supabase
      .from('kd_requests')
      .select('*, item:kd_items!inner(*, owner:kd_users!owner_id(*)), requester:kd_users!requester_id(*)')
      .eq('item.owner_id', ownerId)
      .order('created_at', { ascending: false });

    if (error) throw new Error(error.message);
    return (data || []) as RequestWithRelations[];
  },

  async accept(requestId: number): Promise<void> {
    const { error } = await supabase.rpc('kd_accept_request', { p_request_id: requestId });
    if (error) throw new Error(error.message);
  },

  async confirmDelivery(requestId: number): Promise<void> {
    const { error } = await supabase.rpc('kd_confirm_delivery', { p_request_id: requestId });
    if (error) throw new Error(error.message);
  },

  async cancel(requestId: number): Promise<void> {
    const { error } = await supabase.rpc('kd_cancel_request', { p_request_id: requestId });
    if (error) throw new Error(error.message);
  },
};
