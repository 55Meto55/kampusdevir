import * as Network from 'expo-network';
import { useEffect, useState } from 'react';
import { getDb } from '../lib/db';
import { getSession } from '../lib/session';
import { flushPendingDrafts, seedIfEmpty } from '../repository/itemsRepo';
import { getUserById, needsOnboarding } from '../repository/usersRepo';
import type { Session, User } from '../types';

export type BootstrapState = {
  ready: boolean;
  session: Session | null;
  user: User | null;
  needsAuth: boolean;
  needsProfile: boolean;
  error: string | null;
  refresh: () => Promise<void>;
};

export function useAppBootstrap(): BootstrapState {
  const [ready, setReady] = useState(false);
  const [session, setSession] = useState<Session | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function maybeFlush(u: User) {
    try {
      const state = await Network.getNetworkStateAsync();
      const online = !!(state.isConnected && state.isInternetReachable !== false);
      if (online) {
        await flushPendingDrafts({
          id: u.id,
          universityDomain: u.universityDomain,
        });
      }
    } catch {
      /* ağ API yoksa flush atlanır */
    }
  }

  async function boot() {
    await getDb();
    const s = await getSession();
    let u: User | null = null;
    if (s.userId) {
      u = await getUserById(s.userId);
      if (u?.universityDomain) {
        await seedIfEmpty(u.universityDomain);
        await maybeFlush(u);
      }
    }
    setSession(s);
    setUser(u);
  }

  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        await boot();
        if (!alive) return;
        setReady(true);
      } catch (e) {
        if (!alive) return;
        setError(e instanceof Error ? e.message : 'Başlatılamadı');
      }
    })();
    return () => {
      alive = false;
    };
  }, []);

  const refresh = async () => {
    try {
      await boot();
      setError(null);
      setReady(true);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Yenilenemedi');
    }
  };

  return {
    ready,
    session,
    user,
    needsAuth: !session?.userId || !user,
    needsProfile: !!user && needsOnboarding(user),
    error,
    refresh,
  };
}
