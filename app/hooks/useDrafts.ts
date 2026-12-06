'use client';

import { useState, useEffect, useCallback } from 'react';
import { draftsRepo } from '@/lib/db';
import { cloudItemsRepo } from '@/lib/cloudRepo';
import { useAuth } from '@/lib/auth';
import { useNetInfo } from '@react-native-community/netinfo';
import type { Draft } from '@/types';

export function useDrafts() {
  const { user } = useAuth();
  const [drafts, setDrafts] = useState<Draft[]>([]);
  const [loading, setLoading] = useState(true);
  const isConnected = useNetInfo().isConnected ?? true;

  const loadDrafts = useCallback(async () => {
    if (!user) {
      setDrafts([]);
      setLoading(false);
      return;
    }
    try {
      setLoading(true);
      const data = draftsRepo.findByUser(user.id);
      setDrafts(data);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    void loadDrafts();
  }, [loadDrafts]);

  const createDraft = useCallback(
    async (data: Omit<Draft, 'id' | 'created_at' | 'updated_at' | 'user_id' | 'pending_publish'>) => {
      if (!user) throw new Error('Kullanıcı bulunamadı');
      const id = draftsRepo.create({ ...data, user_id: user.id, pending_publish: !isConnected });
      await loadDrafts();
      return id;
    },
    [user, isConnected, loadDrafts]
  );

  const updateDraft = useCallback(
    async (draftId: number, data: Partial<Draft>) => {
      draftsRepo.update(draftId, data);
      await loadDrafts();
    },
    [loadDrafts]
  );

  const deleteDraft = useCallback(
    async (draftId: number) => {
      draftsRepo.delete(draftId);
      await loadDrafts();
    },
    [loadDrafts]
  );

  const publishDraft = useCallback(
    async (draftId: number) => {
      if (!user) throw new Error('Kullanıcı bulunamadı');
      const draft = draftsRepo.findByUser(user.id).find(d => d.id === draftId);
      if (!draft) throw new Error('Taslak bulunamadı');

      const itemId = await cloudItemsRepo.create({
        owner_id: user.id,
        title: draft.title,
        description: draft.description,
        share_type: draft.share_type,
        status: 'available',
        pickup_point: draft.pickup_point,
        image_uri: draft.image_uri,
      });

      draftsRepo.delete(draftId);
      await loadDrafts();
      return itemId;
    },
    [user, loadDrafts]
  );

  const flushPendingDrafts = useCallback(async () => {
    if (!user || !isConnected) return;
    const pending = draftsRepo.findPendingPublish(user.id);
    for (const draft of pending) {
      try {
        await publishDraft(draft.id);
      } catch (e) {
        console.error('Pending draft publish failed:', e);
      }
    }
  }, [user, isConnected, publishDraft]);

  useEffect(() => {
    if (isConnected) {
      void flushPendingDrafts();
    }
  }, [isConnected, flushPendingDrafts]);

  return {
    drafts,
    loading,
    isConnected,
    refetch: loadDrafts,
    createDraft,
    updateDraft,
    deleteDraft,
    publishDraft,
    flushPendingDrafts,
  };
}
