import AsyncStorage from '@react-native-async-storage/async-storage';
import { metaGet, metaSet } from './db';
import type { Session } from '../types';

const KEY = 'session_v1';
const AS_KEY = '@kampusdevir/session_v1';

const empty: Session = {
  userId: null,
  pendingEmail: null,
};

export async function getSession(): Promise<Session> {
  const raw = (await metaGet(KEY)) ?? (await AsyncStorage.getItem(AS_KEY));
  if (!raw) {
    await persist(empty);
    return { ...empty };
  }
  return JSON.parse(raw) as Session;
}

export async function updateSession(patch: Partial<Session>): Promise<Session> {
  const current = await getSession();
  const next = { ...current, ...patch };
  await persist(next);
  return next;
}

export async function clearSession(): Promise<Session> {
  await persist(empty);
  return { ...empty };
}

async function persist(session: Session) {
  const raw = JSON.stringify(session);
  await metaSet(KEY, raw);
  await AsyncStorage.setItem(AS_KEY, raw);
}
