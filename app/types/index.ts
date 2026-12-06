import type { ShareType, ItemStatus, RequestStatus, PickupPoint } from '../constants';

export type { ShareType, ItemStatus, RequestStatus, PickupPoint };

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
  trust_score: number;
  created_at: string;
  updated_at: string;
}

export interface Item {
  id: number;
  owner_id: number;
  title: string;
  description: string;
  share_type: ShareType;
  status: ItemStatus;
  pickup_point: PickupPoint;
  image_uri?: string;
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

export interface Draft {
  id: number;
  user_id: number;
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

export type RootStackParamList = {
  index: undefined;
  auth: undefined;
  '(tabs)': undefined;
  'item/[id]': { id: string };
  paylas: undefined;
  profil: undefined;
  hareketler: undefined;
  bildirimler: undefined;
  yardim: undefined;
};

export type TabParamList = {
  index: undefined;
  paylas: undefined;
  hareketler: undefined;
  profil: undefined;
};