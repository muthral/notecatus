export interface AvatarOption { id: string; name: string; url: string }

/** Foto profil bawaan (tidak ada akses galeri). Nilai yang disimpan di profiles.avatar_url adalah `url`. */
export const AVATARS: AvatarOption[] = [
  { id: 'opal', name: 'Opal', url: '/avatars/opal.webp' },
  { id: 'peach-glow', name: 'Peach glow', url: '/avatars/peach-glow.webp' },
  { id: 'morning-dew', name: 'Morning dew', url: '/avatars/morning-dew.webp' },
  { id: 'night-sky', name: 'Night sky', url: '/avatars/night-sky.webp' },
  { id: 'deep-sea', name: 'Deep sea', url: '/avatars/deep-sea.webp' },
  { id: 'amber-tea', name: 'Amber tea', url: '/avatars/amber-tea.webp' },
  { id: 'rose-gold', name: 'Rose gold', url: '/avatars/rose-gold.webp' },
  { id: 'indigo-dye', name: 'Indigo dye', url: '/avatars/indigo-dye.webp' },
  { id: 'peach-silk', name: 'Peach silk', url: '/avatars/peach-silk.webp' },
  { id: 'madder-dusk', name: 'Madder dusk', url: '/avatars/madder-dusk.webp' },
  { id: 'golden-hour', name: 'Golden hour', url: '/avatars/golden-hour.webp' },
  { id: 'ink-sky', name: 'Ink sky', url: '/avatars/ink-sky.webp' },
  { id: 'deep-sea-ii', name: 'Deep sea II', url: '/avatars/deep-sea-ii.webp' },
];

/** Avatar default deterministik (dari id) bila pengguna belum memilih. */
export function defaultAvatar(seed: string): string {
  const n = [...seed].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7);
  return AVATARS[n % AVATARS.length].url;
}
