// Batas penggunaan. Premium hanya menaikkan batas ini (diaktifkan manual lewat DM Instagram).
export const INSTAGRAM_URL = 'https://instagram.com/notecatus';
export const GUEST_NOTEBOOK_LIMIT = 3;

export const limitsFor = (isPremium?: boolean) => ({
  notebooks: isPremium ? 1000 : 50,
  folders: isPremium ? 500 : 50,
});

/** Batas blok audio per notebook (berlaku untuk semua paket). Blok kata/bebas dan blok terjemahan dihitung terpisah. */
export const MAX_WORD_BLOCKS = 50;
export const MAX_TRANSLATION_BLOCKS = 50;
