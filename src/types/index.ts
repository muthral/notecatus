// src/types/index.ts

export type PlaybackStatus = 'idle' | 'playing' | 'paused';

export interface PlaybackSettings {
  rate: number;
  pauseDuration: number;
  voiceURI: string | null;
  loop: boolean;
  lang: string;
  sleepTimer: number;
  shuffle: boolean;
  repeatEach: number;
}

export interface UseWakeLockReturn {
  isActive: boolean;
  isSupported: boolean;
}

export interface User {
  id: string;
  email: string;
  full_name: string;
  avatar_url: string;
  is_premium: boolean;
}

export type NotebookMode = 'focus' | 'translate' | 'custom';

export interface Notebook {
  id: string;
  user_id: string;
  title: string;
  mode: NotebookMode;
  content: any;
  sourceLang: string;
  targetLang: string;
  globalLang: string;
  is_published: boolean;
  is_public: boolean;
  share_id: string | null;
  created_at: string;
  updated_at: string;
  origin_user_id?: string | null;
  origin_notebook_id?: string | null;
}

export interface Subscription {
  id: string;
  user_id: string;
  status: 'inactive' | 'active' | 'cancelled' | 'expired';
  provider: 'midtrans' | 'stripe' | null;
  provider_subscription_id: string | null;
  started_at: string | null;
  expires_at: string | null;
}

export interface PremiumFeatures {
  customLoop: boolean;
  speedBoost: boolean;
  sleepTimer: boolean;
  shuffle: boolean;
  repeatWord: boolean;
  unlimitedCollections: boolean;
  noAds: boolean;
  unlimitedPlayTime: boolean;
}

export type AudioBlockType = 'vocabulary' | 'translation' | 'custom';

export interface AudioBlockData {
  word: string;
  audioType: AudioBlockType;
  lang?: string;
  pairId?: string;
}

export interface Collection {
  id: string;
  user_id: string;
  name: string;
  share_id?: string | null;
  is_published?: boolean;
  show_on_profile?: boolean;
  created_at: string;
  notebook_count?: number;
}