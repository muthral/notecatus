/** Tanggal lokal pengguna (YYYY-MM-DD). */
export function localDate(d: Date = new Date()): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone, year: 'numeric', month: '2-digit', day: '2-digit' }).format(d);
}

/** Awal minggu (Senin) dalam zona waktu pengguna. */
export function getWeekStart(d: Date = new Date()): string {
  const [y, m, day] = localDate(d).split('-').map(Number);
  const local = new Date(y, m - 1, day);
  const diff = local.getDay() === 0 ? 6 : local.getDay() - 1;
  local.setDate(local.getDate() - diff);
  return localDate(local);
}
