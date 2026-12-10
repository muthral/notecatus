// Batas penggunaan. Premium hanya menaikkan batas ini (diaktifkan manual lewat DM Instagram).
export const INSTAGRAM_URL = 'https://instagram.com/notecatus';
export const GUEST_NOTEBOOK_LIMIT = 1;

export const limitsFor = (isPremium?: boolean) => ({
  notebooks: isPremium ? 1000 : 50,
  folders: isPremium ? 500 : 50,
});
