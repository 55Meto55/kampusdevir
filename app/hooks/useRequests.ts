'use client';

import { useState, useEffect, useCallback } from 'react';
import { cloudRequestsRepo } from '@/lib/cloudRepo';
import { useAuth } from '@/lib/auth';
import type { Request } from '@/types';

export function useRequests() {
  const { user, refreshUser } = useAuth();
  const [sentRequests, setSentRequests] = useState<Request[]>([]);
  const [receivedRequests, setReceivedRequests] = useState<Request[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadRequests = useCallback(async () => {
    if (!user) {
      setSentRequests([]);
      setReceivedRequests([]);
      setLoading(false);
      return;
    }
    try {
      setLoading(true);
      const [sent, received] = await Promise.all([
        cloudRequestsRepo.findByRequester(user.id),
        cloudRequestsRepo.findReceivedByOwner(user.id),
      ]);
      setSentRequests(sent);
      setReceivedRequests(received);
      setError(null);
    } catch (e: any) {
      const msg = String(e?.message || '').toLowerCase();
      setError(
        msg.includes('network') || msg.includes('fetch')
          ? 'İnternet bağlantısı yok. Talepler güncellenemedi.'
          : 'Hareketler yüklenirken bir sorun oluştu.'
      );
      console.error(e);
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    void loadRequests();
  }, [loadRequests]);

  const createRequest = useCallback(
    async (itemId: number) => {
      if (!user) throw new Error('Kullanıcı bulunamadı');
      const requestId = await cloudRequestsRepo.create(itemId, user.id);
      await loadRequests();
      return requestId;
    },
    [user, loadRequests]
  );

  const acceptRequest = useCallback(
    async (requestId: number) => {
      if (!user) return;
      await cloudRequestsRepo.accept(requestId);
      await loadRequests();
    },
    [user, loadRequests]
  );

  const confirmDelivery = useCallback(
    async (requestId: number) => {
      await cloudRequestsRepo.confirmDelivery(requestId, user?.id);
      await Promise.all([loadRequests(), refreshUser()]);
    },
    [user, loadRequests, refreshUser]
  );

  const cancelRequest = useCallback(
    async (requestId: number, isOwner: boolean) => {
      if (!user) return;
      await cloudRequestsRepo.cancel(requestId, user.id, isOwner);
      await Promise.all([loadRequests(), refreshUser()]);
    },
    [user, loadRequests, refreshUser]
  );

  return {
    sentRequests,
    receivedRequests,
    loading,
    error,
    refetch: loadRequests,
    createRequest,
    acceptRequest,
    confirmDelivery,
    cancelRequest,
  };
}
