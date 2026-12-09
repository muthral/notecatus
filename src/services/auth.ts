// src/services/auth.ts
import { Capacitor } from '@capacitor/core';
import { Browser } from '@capacitor/browser';
import { supabase } from '../lib/supabase';

export interface SignUpParams {
  email: string;
  password: string;
  username: string;
  full_name: string;
}

export async function signUp({ email, password, username, full_name }: SignUpParams) {
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      data: { full_name, username: username || '' },
      emailRedirectTo: Capacitor.isNativePlatform() ? 'vokaloop://callback' : window.location.origin,
    },
  });
  if (error) throw error;
  return data;
}

export async function signIn(email: string, password: string) {
  const { data, error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) throw error;
  return data;
}

/**
 * Di aplikasi Android: buka in-app browser lalu kembali lewat deep link vokaloop://callback.
 * Di web: redirect biasa ke origin yang sama (sebelumnya selalu memakai deep link sehingga login Google gagal di web).
 */
export async function signInWithGoogle() {
  if (Capacitor.isNativePlatform()) {
    const { data, error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo: 'vokaloop://callback', skipBrowserRedirect: true },
    });
    if (error) throw error;
    if (data.url) await Browser.open({ url: data.url });
    return data;
  }
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: 'google',
    options: { redirectTo: window.location.origin + window.location.pathname },
  });
  if (error) throw error;
  return data;
}

export async function signOut() {
  const { error } = await supabase.auth.signOut();
  if (error) throw error;
}

export async function getSession() {
  const { data, error } = await supabase.auth.getSession();
  if (error) throw error;
  return data.session;
}
