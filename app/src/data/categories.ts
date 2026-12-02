import type { ItemCategory, ShareType } from '../types';

export const CATEGORY_META: Record<
  ItemCategory,
  { label: string; emoji: string }
> = {
  book_notes: { label: 'Kitap / Not', emoji: '📚' },
  electronics: { label: 'Elektronik', emoji: '🔌' },
  dorm_home: { label: 'Oda / Yaşam', emoji: '🛏️' },
  other: { label: 'Diğer', emoji: '📦' },
};

export const SHARE_TYPE_META: Record<
  ShareType,
  { label: string; short: string }
> = {
  free: { label: 'Ücretsiz', short: 'Ücretsiz' },
  swap: { label: 'Takas', short: 'Takas' },
};

export const STATUS_META = {
  available: { label: 'Müsait', tone: 'free' as const },
  reserved: { label: 'Rezerve', tone: 'reserved' as const },
  completed: { label: 'Teslim Edildi', tone: 'muted' as const },
  removed: { label: 'Kaldırıldı', tone: 'muted' as const },
};

export const REQUEST_STATUS_META = {
  pending: { label: 'Beklemede' },
  accepted: { label: 'Onaylandı' },
  rejected: { label: 'Reddedildi' },
  completed: { label: 'Teslim Edildi' },
  cancelled: { label: 'İptal' },
};

export const FILTER_CHIPS = [
  { key: 'all', label: 'Tümü' },
  { key: 'free', label: 'Ücretsiz' },
  { key: 'swap', label: 'Takas' },
  { key: 'book_notes', label: 'Kitap/Not' },
  { key: 'electronics', label: 'Elektronik' },
  { key: 'dorm_home', label: 'Oda/Yaşam' },
] as const;

export type FilterKey = (typeof FILTER_CHIPS)[number]['key'];
