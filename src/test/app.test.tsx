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
    expect(parseBulk('1. apple = apel\nbanana - pisang\ncherry\n', 'translate')).toEqual([['apple', 'apel'], ['banana', 'pisang'], ['cherry']]);
    expect(parseBulk('- a\n\n* b', 'focus')).toEqual([['a'], ['b']]);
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
  it('landing tidak langsung memutar & punya dua CTA jelas', async () => {
    renderAt('/');
    expect(await screen.findByText(/Mulai tulis catatan/)).toBeTruthy();
    expect(screen.getByText(/Coba putar dulu/)).toBeTruthy();
    expect(spoken.length).toBe(0);
  });

  it('CTA landing → halaman Catatan (bukan Play)', async () => {
    renderAt('/');
    fireEvent.click(await screen.findByText(/Mulai tulis catatan/));
    expect(await screen.findByText('Catatanku')).toBeTruthy();
    expect(screen.getByText(/Kamu belum masuk/)).toBeTruthy();
  });

  it('tamu: buat catatan → editor → Simpan meminta login', async () => {
    renderAt('/notes');
    await screen.findByText('Belum ada catatan');
    fireEvent.click(screen.getAllByText('Catatan baru')[0]);
    fireEvent.change(await screen.findByLabelText('Judul'), { target: { value: 'Unit 1' } });
    fireEvent.click(screen.getByRole('button', { name: 'Buat catatan' }));
    expect(await screen.findByText(/Cara mengisi catatan/)).toBeTruthy();
    expect(JSON.parse(localStorage.getItem('vokaloop-notebooks')!)[0].title).toBe('Unit 1');
    fireEvent.click(screen.getAllByText('Simpan')[0]);
    expect(await screen.findByText(/Masuk untuk menyimpan catatan ke akunmu/)).toBeTruthy();
  });

  it('tamu hanya boleh 1 catatan: yang kedua meminta login', async () => {
    renderAt('/notes');
    await screen.findByText('Belum ada catatan');
    fireEvent.click(screen.getAllByText('Catatan baru')[0]);
    fireEvent.click(await screen.findByRole('button', { name: 'Buat catatan' }));
    await screen.findByText(/Cara mengisi catatan/);
    cleanup();
    renderAt('/notes');
    await screen.findByText(/0 kata/); // kartu catatan draft sudah termuat
    fireEvent.click(screen.getAllByText('Catatan baru')[0]);
    expect(await screen.findByText(/Tamu bisa menyimpan 1 catatan/)).toBeTruthy();
  });

  it('Play: ketik bebas lalu putar membacakan kata pertama, lanjut otomatis, dan berulang', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    renderAt('/play');
    const box = await screen.findByLabelText('Kata yang akan diputar');
    fireEvent.change(box, { target: { value: 'apple\nbanana' } });
    await screen.findByText(/2 kata siap diputar/);
    fireEvent.click(screen.getByLabelText('Putar'));
    await act(async () => { await vi.advanceTimersByTimeAsync(100); });
    expect(spoken.map((s) => s.text)).toEqual(['apple']);
    await act(async () => { spoken[0].end(); await vi.advanceTimersByTimeAsync(1100); });
    expect(spoken.map((s) => s.text)).toEqual(['apple', 'banana']);
    await act(async () => { spoken[1].end(); await vi.advanceTimersByTimeAsync(1100); });
    expect(spoken.map((s) => s.text)).toEqual(['apple', 'banana', 'apple']); // loop
    vi.useRealTimers();
  });

  it('Play: kecepatan >1x terkunci untuk non-premium', async () => {
    renderAt('/play');
    fireEvent.click(await screen.findByText('2x'));
    expect(await screen.findByText('Vokaloop Premium')).toBeTruthy();
  });

  it('Quest & Liga meminta login', async () => {
    renderAt('/quest');
    expect(await screen.findByText('Quest butuh akun')).toBeTruthy();
    cleanup();
    renderAt('/leaderboard');
    expect(await screen.findByText('Liga butuh akun')).toBeTruthy();
  });

  it('quiz: kosong → pesan, tidak crash', async () => {
    renderAt('/quiz/tidak-ada');
    expect(await screen.findByText('Catatan tidak ditemukan')).toBeTruthy();
  });

  it('quiz tamu: isi benar semua → skor 100%, ajak login, retry = latihan', async () => {
    const words = ['apple', 'banana', 'cherry', 'date', 'elder'];
    const doc = { type: 'doc', content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Buah: ' }, ...words.map((w) => ({ type: 'audioBlock', attrs: { word: w, audioType: 'vocabulary', lang: 'en-US' } }))] }] };
    localStorage.setItem('vokaloop-notebooks', JSON.stringify([{ id: 'local-1', user_id: 'guest', title: 'Buah', mode: 'focus', content: doc, sourceLang: 'en-US', targetLang: 'id-ID', globalLang: 'en-US', created_at: '', updated_at: '' }]));
    renderAt('/quiz/local-1');
    const inputs = await screen.findAllByLabelText(/Jawaban \d dari 5/);
    expect(inputs.length).toBe(5);
    inputs.forEach((el, i) => fireEvent.change(el, { target: { value: i === 4 ? '  ELDER ' : words[i] } })); // spasi & huruf besar dimaafkan
    fireEvent.click(screen.getByText('Periksa jawaban'));
    expect(await screen.findByText(/5 dari 5 benar · 100%/)).toBeTruthy();
    expect(screen.getByText(/Masuk dulu/)).toBeTruthy();
    fireEvent.click(screen.getByText(/Coba lagi \(latihan\)/));
    expect((await screen.findAllByLabelText(/Jawaban \d dari 5/)).length).toBe(5);
  });
});
