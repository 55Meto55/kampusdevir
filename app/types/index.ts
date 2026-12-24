import type { ShareType, ItemStatus, RequestStatus, PickupPoint, ItemCategory } from '../constants';

export type { ShareType, ItemStatus, RequestStatus, PickupPoint, ItemCategory };

export interface User {
  id: number;
  edu_email: string;
  university_domain: string;
  display_name: string;
  avatar_uri?: string | null;
  department?: string | null;
  class_year?: string | null;
  preferred_pickup?: string | null;
  bio?: string | null;
  expo_push_token?: string | null;
  trust_score: number;
  completed_deliveries?: number;
  open_reports_count?: number;
  created_at: string;
  updated_at: string;
}

export interface Item {
  id: number;
  owner_id: number;
  category?: string;
  title: string;
  description: string;
  share_type: ShareType;
  status: ItemStatus;
  pickup_point: PickupPoint;
  image_uri?: string;
  client_draft_id?: string | null;
  created_at: string;
  updated_at: string;
  owner?: User;
}

export interface Request {
  id: number;
  item_id: number;
  requester_id: number;
  status: RequestStatus;
  owner_confirmed: boolean;
  requester_confirmed: boolean;
  created_at: string;
  updated_at: string;
  item?: Item;
  requester?: User;
}

export interface ChatMessage {
  id: number;
  request_id: number;
  sender_id: number;
  body: string;
  created_at: string;
  sender?: Pick<User, 'id' | 'display_name' | 'avatar_uri'>;
}

export interface Draft {
  id: number;
  user_id: number;
  client_draft_id?: string | null;
  category?: string;
  title: string;
  description: string;
  share_type: ShareType;
  pickup_point: PickupPoint;
  image_uri?: string;
  pending_publish: boolean;
  created_at: string;
  updated_at: string;
}

export interface AuthState {
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
}

export interface OTPState {
  email: string;
  otp: string;
  expiresAt: number;
}

export interface VisualMatchResult {
  item: Item & { owner: User };
  similarity: number;
  reason: string;
}

export type RootStackParamList = {
  index: undefined;
  auth: undefined;
  '(tabs)': undefined;
  'item/[id]': { id: string };
  'item/[id]/edit': { id: string };
  'sohbet/[requestId]': { requestId: string };
  'gorsel-ara': undefined;
  paylas: undefined;
  profil: undefined;
  hareketler: undefined;
  bildirimler: undefined;
  yardim: undefined;
  kvkk: undefined;
};

export type TabParamList = {
  index: undefined;
  paylas: undefined;
  mesajlar: undefined;
  hareketler: undefined;
  profil: undefined;
};
