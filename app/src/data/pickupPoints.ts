export const PICKUP_POINTS = [
  'Kütüphane önü',
  'Yemekhane girişi',
  'Merkez fakülte holü',
  'Mühendislik blok kapısı',
  'Spor salonu girişi',
  'Kampüs otobüs durağı',
] as const;

export type PickupPoint = (typeof PICKUP_POINTS)[number];
