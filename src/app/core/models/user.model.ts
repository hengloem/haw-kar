export type UserTier = 'free' | 'premium';
export type AuthProvider = 'email' | 'google' | 'telegram';

export interface User {
  id: string;
  name: string;
  email: string;
  phone?: string;
  avatarUrl?: string;
  tier: UserTier;
  maxEvents: number; // 3 for free, 999 for premium
  joinedDate: string; // ISO or formatted date
  createdAt: string;
  provider?: AuthProvider;
  telegramUsername?: string;
}

export interface LoginCredentials {
  email: string;
  password: string;
}

export interface RegisterData {
  name: string;
  email: string;
  password: string;
  phone?: string;
}

export interface ProfileUpdateData {
  name: string;
  phone?: string;
  avatarUrl?: string;
}

export interface PasswordChangeData {
  currentPassword: string;
  newPassword: string;
  confirmPassword: string;
}
