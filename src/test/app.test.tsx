import { describe, it, expect, beforeEach, vi } from 'vitest';
import { render, screen, fireEvent, act, cleanup } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import App from '@/App';
import { ToastProvider } from '@/components/ui/toast';
import { AuthProvider } from '@/contexts/AuthContext';
import { PremiumModalProvider } from '@/contexts/PremiumContext';
import { NotebooksProvider } from '@/contexts/NotebooksContext';
import { parseBulk } from '@/components/editor/BulkAddModal';
import { countQuestions, parseAudioBlocks } from '@/utils/parseAudioBlocks';
import { spoken } from './setup';

function renderAt(path: string) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <ToastProvider><AuthProvider><PremiumModalProvider><NotebooksProvider><App /></NotebooksProvider></PremiumModalProvider></AuthProvider></ToastProvider>
    </MemoryRouter>
  );
}

beforeEach(() => { cleanup(); localStorage.clear(); spoken.length = 0; });

describe('utilitas', () => {
  it('parseBulk: mode kata + arti', () => {
    expect(parseBulk('1. apple = apel\nbanana - pisang\ncherry\n')).toEqual([['apple', 'apel'], ['banana', 'pisang'], ['cherry']]);
    expect(parseBulk('- a\n\n* b')).toEqual([['a'], ['b']]);
  });
  it('urutan pemutaran mengikuti dokumen & terjemahan tidak dihitung soal', () => {
    const doc = { type: 'doc', content: [
      { type: 'paragraph', content: [{ type: 'audioBlock', attrs: { word: 'cat', audioType: 'vocabulary' } }, { type: 'audioBlock', attrs: { word: 'kucing', audioType: 'translation' } }] },
      { type: 'paragraph', content: [{ type: 'audioBlock', attrs: { word: '', audioType: 'vocabulary' } }, { type: 'audioBlock', attrs: { word: 'anjing', audioType: 'translation' } }] },
    ] };
    expect(parseAudioBlocks(doc).map((w) => w.word)).toEqual(['cat', 'kucing', 'anjing']);
    expect(countQuestions(doc)).toBe(1);
  });
});

describe('alur tamu', () => {
  it('landing minimalis tanpa autoplay dan tanpa maskot', async () => {
    renderAt('/');
    expect(await screen.findByText('Mulai menulis')).toBeTruthy();
    expect(screen.getByText('notecatus.')).toBeTruthy();
    expect(document.querySelector('svg[aria-label*="Loop"]')).toBeNull();
    expect(spoken.length).toBe(0);
  });

  it('CTA landing → halaman Notebook', async () => {
    renderAt('/');
    fireEvent.click(await screen.findByText('Mulai menulis'));
    expect(await screen.findByText('Sudut kecilmu.')).toBeTruthy();
    expect(screen.getByText(/Kamu belum masuk/)).toBeTruthy();
  });

  it('tamu: buat notebook → 5 blok kosong tanpa terjemahan → Simpan meminta login', async () => {
    renderAt('/notes');
    await screen.findByText('Belum ada notebook');
    fireEvent.click(screen.getAllByText('+ Notebook baru')[0]);
    fireEvent.change(await screen.findByLabelText('Nama notebook'), { target: { value: 'Unit 1' } });
    fireEvent.click(screen.getByRole('button', { name: 'Buat notebook' }));
    expect(await screen.findByText(/cara mengisi/i)).toBeTruthy();
    const saved = JSON.parse(localStorage.getItem('vokaloop-notebooks')!)[0];
    expect(saved.title).toBe('Unit 1');
    const blocks = saved.content.content.flatMap((p: any) => p.content.filter((n: any) => n.type === 'audioBlock'));
    expect(blocks.length).toBe(5);
    expect(blocks.every((b: any) => b.attrs.audioType === 'vocabulary')).toBe(true);
    fireEvent.click(screen.getAllByText('Simpan')[0]);
    expect(await screen.findByText(/Masuk untuk menyimpan notebook ke akunmu/)).toBeTruthy();
  });

  it('tamu hanya boleh 1 notebook', async () => {
    renderAt('/notes');
    await screen.findByText('Belum ada notebook');
    fireEvent.click(screen.getAllByText('+ Notebook baru')[0]);
    fireEvent.click(await screen.findByRole('button', { name: 'Buat notebook' }));
    await screen.findByText(/cara mengisi/i);
    cleanup();
    renderAt('/notes');
    await screen.findByText(/0 kata/);
    fireEvent.click(screen.getAllByText('+ Notebook baru')[0]);
    expect(await screen.findByText(/Tamu bisa menyimpan 1 notebook/)).toBeTruthy();
  });

  it('pemutar audio di dalam notebook: putar, lanjut otomatis, mengulang; pengaturan di ikon kecil', async () => {
    const doc = { type: 'doc', content: [{ type: 'paragraph', content: [
      { type: 'audioBlock', attrs: { word: 'Haus', audioType: 'vocabulary', lang: 'de-DE', pairId: 'a' } },
      { type: 'audioBlock', attrs: { word: 'rumah', audioType: 'translation', lang: 'id-ID', pairId: 'a' } },
    ] }] };
    localStorage.setItem('vokaloop-notebooks', JSON.stringify([{ id: 'local-9', user_id: 'guest', title: 'DE', mode: 'translate', content: doc, sourceLang: 'de-DE', targetLang: 'id-ID', globalLang: 'de-DE', created_at: new Date().toISOString(), updated_at: new Date().toISOString() }]));
    vi.useFakeTimers({ shouldAdvanceTime: true });
    renderAt('/notes/local-9');
    fireEvent.click(await screen.findByLabelText('Pengaturan audio'));
    fireEvent.click(screen.getByText('2x'));
    fireEvent.click(await screen.findByLabelText('Putar audio'));
    await act(async () => { await vi.advanceTimersByTimeAsync(100); });
    expect(spoken[0]).toMatchObject({ text: 'Haus', lang: 'de-DE', rate: 2 });
    await act(async () => { spoken[0].end(); await vi.advanceTimersByTimeAsync(1100); });
    expect(spoken[1]).toMatchObject({ text: 'rumah', lang: 'id-ID' });
    await act(async () => { spoken[1].end(); await vi.advanceTimersByTimeAsync(1100); });
    expect(spoken[2].text).toBe('Haus'); // mengulang
    vi.useRealTimers();
  });

  it('tidak ada halaman Play; /play mengarah ke Notebook', async () => {
    renderAt('/play');
    expect(await screen.findByText('Sudut kecilmu.')).toBeTruthy();
  });

  it('Quest & Liga meminta login', async () => {
    renderAt('/quest');
    expect(await screen.findByText('Quest butuh akun')).toBeTruthy();
    cleanup();
    renderAt('/leaderboard');
    expect(await screen.findByText('Liga butuh akun')).toBeTruthy();
  });

  it('quiz tidak ditemukan tidak crash', async () => {
    renderAt('/quiz/tidak-ada');
    expect(await screen.findByText('Notebook tidak ditemukan')).toBeTruthy();
  });

  it('quiz tamu: skor 100%, ajak login, retry = latihan', async () => {
    const words = ['apple', 'banana', 'cherry', 'date', 'elder'];
    const doc = { type: 'doc', content: [{ type: 'paragraph', content: words.map((w) => ({ type: 'audioBlock', attrs: { word: w, audioType: 'vocabulary', lang: 'en-US' } })) }] };
    localStorage.setItem('vokaloop-notebooks', JSON.stringify([{ id: 'local-1', user_id: 'guest', title: 'Buah', mode: 'translate', content: doc, sourceLang: 'en-US', targetLang: 'id-ID', globalLang: 'en-US', created_at: '', updated_at: '' }]));
    renderAt('/quiz/local-1');
    const inputs = await screen.findAllByLabelText(/Jawaban \d dari 5/);
    inputs.forEach((el, i) => fireEvent.change(el, { target: { value: i === 4 ? '  ELDER ' : words[i] } }));
    fireEvent.click(screen.getByText('Periksa jawaban'));
    expect(await screen.findByText(/5 dari 5 benar/)).toBeTruthy();
    expect(screen.getByText(/Masuk dulu/)).toBeTruthy();
    fireEvent.click(screen.getByText(/Coba lagi \(latihan\)/));
    expect((await screen.findAllByLabelText(/Jawaban \d dari 5/)).length).toBe(5);
  });

  it('tema pink: kelas ter-set dan tersimpan', async () => {
    const { setTheme } = await import('@/hooks/useTheme');
    setTheme('pink');
    expect(document.documentElement.classList.contains('pink')).toBe(true);
    expect(localStorage.getItem('theme')).toBe('pink');
    setTheme('dark');
    expect(document.documentElement.classList.contains('pink')).toBe(false);
    expect(document.documentElement.classList.contains('dark')).toBe(true);
    setTheme('light');
  });
});
