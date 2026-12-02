export type ShareType = 'free' | 'swap';
export type ItemCategory = 'book_notes' | 'electronics' | 'dorm_home' | 'other';
export type ItemStatus = 'available' | 'reserved' | 'completed' | 'removed';
export type RequestStatus =
  | 'pending'
  | 'accepted'
  | 'rejected'
  | 'completed'
  | 'cancelled';

export type User = {
  id: string;
  eduEmail: string;
  universityDomain: string;
  fullName: string;
  department: string | null;
  classYear: string | null;
  defaultPickupPoint: string | null;
  trustScore: number;
  completedCount: number;
  isVerified: boolean;
  createdAt: number;
};

export type Item = {
  id: string;
  ownerId: string;
  universityDomain: string;
  title: string;
  category: ItemCategory;
  courseTag: string | null;
  shareType: ShareType;
  swapNote: string | null;
  conditionNote: string | null;
  pickupPoint: string;
  status: ItemStatus;
  imageUrl: string | null;
  createdAt: number;
};

export type ItemRequest = {
  id: string;
  itemId: string;
  requesterId: string;
  message: string | null;
  status: RequestStatus;
  ownerConfirmed: boolean;
  requesterConfirmed: boolean;
  createdAt: number;
};

export type Session = {
  userId: string | null;
  pendingEmail: string | null;
};

/** Offline yayın kuyruğu (kişisel kısıt prototipi). */
export type ItemDraft = {
  localId: string;
  shareType: ShareType;
  category: ItemCategory;
  title: string;
  courseTag: string | null;
  conditionNote: string | null;
  swapNote: string | null;
  pickupPoint: string;
  photoLocalUri: string | null;
  pendingPublish: number;
  updatedAt: number;
};

export type ItemWithOwner = Item & {
  ownerName: string;
  ownerTrust: number;
};

export type RequestView = ItemRequest & {
  itemTitle: string;
  itemStatus: ItemStatus;
  counterpartName: string;
  pickupPoint: string;
  shareType: ShareType;
};
