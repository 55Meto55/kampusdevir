'use client';

import { useState, useEffect, useCallback } from 'react';
import { cloudItemsRepo } from '@/lib/cloudRepo';
import { useAuth } from '@/lib/auth';
import type { Item } from '@/types';

export function useItems() {
  const { user } = useAuth();
  const [items, setItems] = useState<Item[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadItems = useCallback(async () => {
    if (!user) {
      setItems([]);
      setLoading(false);
      return;
    }
    try {
      setLoading(true);
      const data = await cloudItemsRepo.findAvailableByUniversity(user.university_domain, user.id);
      setItems(data);
      setError(null);
    } catch (e: any) {
      const msg = String(e?.message || '').toLowerCase();
      setError(
        msg.includes('network') || msg.includes('fetch')
          ? 'İnternet bağlantısı kurulamadı. Bağlantınızı kontrol edip tekrar deneyin.'
          : 'İlanlar yüklenirken bir hata oluştu. Lütfen tekrar deneyin.'
      );
      console.error(e);
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    void loadItems();
  }, [loadItems]);

  const createItem = useCallback(
    async (data: Omit<Item, 'id' | 'created_at' | 'updated_at' | 'owner' | 'owner_id' | 'status'>) => {
      if (!user) throw new Error('Kullanıcı bulunamadı');
      const id = await cloudItemsRepo.create({ ...data, owner_id: user.id, status: 'available' });
      await loadItems();
      return id;
    },
    [user, loadItems]
  );

  const updateItem = useCallback(
    async (itemId: number, data: Partial<Item>) => {
      await cloudItemsRepo.update(itemId, data);
      await loadItems();
    },
    [loadItems]
  );

  const deleteItem = useCallback(
    async (itemId: number) => {
      await cloudItemsRepo.delete(itemId);
      await loadItems();
    },
    [loadItems]
  );

  return { items, loading, error, refetch: loadItems, createItem, updateItem, deleteItem };
}

export function useMyItems() {
  const { user } = useAuth();
  const [items, setItems] = useState<Item[]>([]);
  const [loading, setLoading] = useState(true);

  const loadItems = useCallback(async () => {
    if (!user) {
      setItems([]);
      setLoading(false);
      return;
    }
    try {
      setLoading(true);
      const data = await cloudItemsRepo.findByOwner(user.id);
      setItems(data);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    void loadItems();
  }, [loadItems]);

  return { items, loading, refetch: loadItems };
}

export function useItem(itemId: number) {
  const [item, setItem] = useState<Item | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        setLoading(true);
        const data = await cloudItemsRepo.findById(itemId);
        if (active) setItem(data);
      } catch (e) {
        console.error(e);
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [itemId]);

  return { item, loading };
}
