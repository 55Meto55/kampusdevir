export const PICKUP_POINTS = [
  'Kütüphane Önü',
  'Yemekhane Girişi',
  'Fakülte Girişi',
  'Otobüs Durağı',
  'Spor Salonu',
  'Derslikler Koridoru',
] as const;

export type PickupPoint = (typeof PICKUP_POINTS)[number];

export const ITEM_CATEGORIES = [
  'Ders Kitabı',
  'Ders Notu',
  'Elektronik',
  'Çizim Ekipmanı',
  'Laboratuvar',
  'Yurt & Yaşam',
  'Diğer',
] as const;

export type ItemCategory = (typeof ITEM_CATEGORIES)[number];

export const REPORT_REASONS = [
  'Ücretli satış / ticari ilan',
  'Uygunsuz veya kırıcı içerik',
  'Sahte / yanıltıcı ilan',
  'Spam veya mükerrer ilan',
] as const;

export type ReportReason = (typeof REPORT_REASONS)[number];

export const SHARE_TYPES = ['free', 'swap'] as const;
export type ShareType = (typeof SHARE_TYPES)[number];

export const ITEM_STATUSES = ['available', 'reserved', 'completed'] as const;
export type ItemStatus = (typeof ITEM_STATUSES)[number];

export const REQUEST_STATUSES = ['pending', 'accepted', 'completed', 'cancelled'] as const;
export type RequestStatus = (typeof REQUEST_STATUSES)[number];

export const TRUST_START = 100;
export const TRUST_COMPLETED_BONUS = 5;
export const TRUST_CANCEL_PENALTY = -10;

export const OTP_LENGTH = 6;
export const OTP_EXPIRY_SECONDS = 300;
export const EDU_TR_REGEX = /^[a-zA-Z0-9._%+-]+@([a-zA-Z0-9-]+\.)+edu\.tr$/i;

export const TABS = [
  { name: 'Keşfet', href: '/(tabs)/index', icon: 'search' },
  { name: 'Paylaş', href: '/(tabs)/paylas', icon: 'add' },
  { name: 'Hareketler', href: '/(tabs)/hareketler', icon: 'activity' },
  { name: 'Profil', href: '/(tabs)/profil', icon: 'user' },
] as const;
