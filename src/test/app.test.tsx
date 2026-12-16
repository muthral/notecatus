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
import { setLang } from '@/i18n';
import { id as idDict } from '@/i18n/id';
import { getWeekStart } from '@/lib/dates';
import { limitsFor } from '@/lib/limits';
import { spoken } from './setup';

function renderAt(p: string) {
  return render(
    <MemoryRouter initialEntries={[p]}>
      <ToastProvider><AuthProvider><PremiumModalProvider><NotebooksProvider><App /></NotebooksProvider></PremiumModalProvider></AuthProvider></ToastProvider>
    </MemoryRouter>
  );
}

beforeEach(() => { cleanup(); localStorage.clear(); setLang('en'); spoken.length = 0; });

describe('utilitas', () => {
  it('parseBulk', () => {
    expect(parseBulk('1. apple = apel\nbanana - pisang\ncherry\n')).toEqual([['apple', 'apel'], ['banana', 'pisang'], ['cherry']]);
    expect(parseBulk('- a\n\n* b')).toEqual([['a'], ['b']]);
  });
  it('urutan putar mengikuti dokumen; terjemahan bukan soal', () => {
    const doc = { type: 'doc', content: [
      { type: 'paragraph', content: [{ type: 'audioBlock', attrs: { word: 'cat', audioType: 'vocabulary' } }, { type: 'audioBlock', attrs: { word: 'kucing', audioType: 'translation' } }] },
      { type: 'paragraph', content: [{ type: 'audioBlock', attrs: { word: '', audioType: 'vocabulary' } }, { type: 'audioBlock', attrs: { word: 'anjing', audioType: 'translation' } }] },
    ] };
    expect(parseAudioBlocks(doc).map((w) => w.word)).toEqual(['cat', 'kucing', 'anjing']);
    expect(countQuestions(doc)).toBe(1);
  });
  it('batas paket', () => {
    expect(limitsFor(false)).toEqual({ notebooks: 50, folders: 50 });
    expect(limitsFor(true)).toEqual({ notebooks: 1000, folders: 500 });
  });
  it('getWeekStart = hari Senin', () => {
    expect(getWeekStart(new Date(2026, 11, 16))).toBe('2026-12-14'); // Rabu → Senin
    expect(getWeekStart(new Date(2026, 11, 14))).toBe('2026-12-14');
    expect(getWeekStart(new Date(2026, 11, 20))).toBe('2026-12-14'); // Minggu → Senin sebelumnya
  });
});

describe('i18n', () => {
  it('semua teks t(...) di kode punya terjemahan Indonesia', () => {
    const pat = /\b(?:t|tr|translate)\(\s*(?:'((?:[^'\\]|\\.)*)'|"((?:[^"\\]|\\.)*)")/g;
    const files = import.meta.glob('/src/**/*.{ts,tsx}', { query: '?raw', import: 'default', eager: true }) as Record<string, string>;
    const missing: string[] = [];
    for (const [file, code] of Object.entries(files)) {
      if (file.includes('/test/') || file.includes('/i18n/')) continue;
      for (const m of code.matchAll(pat)) {
        const key = (m[1] ?? m[2]).replace(/\\'/g, "'");
        if (!(key in idDict)) missing.push(`${file}: ${key}`);
      }
    }
    expect(missing).toEqual([]);
  });
});

describe('landing', () => {
  it('default Inggris, tanpa maskot & tanpa autoplay', async () => {
    renderAt('/');
    expect(await screen.findByText('Your personal vocabulary notebook.')).toBeTruthy();
    expect(screen.getByText('notecatus.')).toBeTruthy();
    expect(spoken.length).toBe(0);
  });

  it('pilihan bahasa EN/ID mengganti seluruh teks', async () => {
    renderAt('/');
    await screen.findByText('Your personal vocabulary notebook.');
    fireEvent.click(screen.getAllByRole('radio', { name: 'ID' })[0] ?? screen.getByTitle('Bahasa Indonesia'));
    expect(await screen.findByText('Catatan kosakata pribadi Anda.')).toBeTruthy();
    expect(screen.getByText('Masuk')).toBeTruthy();
  });

  it('REGRESI: tombol Sign in dan Create free account membuka dialog di landing', async () => {
    renderAt('/');
    fireEvent.click(await screen.findByRole('button', { name: 'Sign in' }));
    expect(await screen.findByText('Sign in to your account.')).toBeTruthy();
    cleanup();
    renderAt('/');
    fireEvent.click(await screen.findByRole('button', { name: 'Create free account' }));
    expect(await screen.findByText('Create an account to save your notebooks to the cloud.')).toBeTruthy();
    expect(screen.getByLabelText('Name')).toBeTruthy(); // tampilan daftar
  });

  it('Get started → halaman Notebooks', async () => {
    renderAt('/');
    fireEvent.click(await screen.findByRole('button', { name: /Get started/ }));
    expect(await screen.findByRole('heading', { name: 'Notebooks' })).toBeTruthy();
    expect(screen.getByText(/You are not signed in/)).toBeTruthy();
  });
});

describe('alur tamu', () => {
  it('buat notebook → 5 blok tanpa terjemahan → Save meminta login', async () => {
    renderAt('/notes');
    await screen.findByText('No notebooks yet');
    fireEvent.click(screen.getAllByText('New notebook')[0]);
    fireEvent.change(await screen.findByLabelText('Name'), { target: { value: 'Unit 1' } });
    fireEvent.click(screen.getByRole('button', { name: 'Create' }));
    expect(await screen.findByText(/Click a box to type/)).toBeTruthy();
    const saved = JSON.parse(localStorage.getItem('vokaloop-notebooks')!)[0];
    expect(saved.title).toBe('Unit 1');
    const blocks = saved.content.content.flatMap((p: any) => p.content.filter((n: any) => n.type === 'audioBlock'));
    expect(blocks.length).toBe(5);
    expect(blocks.every((b: any) => b.attrs.audioType === 'vocabulary')).toBe(true);
    fireEvent.click(screen.getAllByText('Save')[0]);
    expect(await screen.findByText(/Sign in to save this notebook to your account\. Your draft will be carried over\./)).toBeTruthy();
  });

  it('tamu hanya boleh 1 notebook', async () => {
    renderAt('/notes');
    await screen.findByText('No notebooks yet');
    fireEvent.click(screen.getAllByText('New notebook')[0]);
    fireEvent.click(await screen.findByRole('button', { name: 'Create' }));
    await screen.findByText(/Click a box to type/);
    cleanup();
    renderAt('/notes');
    await screen.findByText(/0 words · Today/);
    fireEvent.click(screen.getAllByText('New notebook')[0]);
    expect(await screen.findByText(/Guests can keep 1 notebook/)).toBeTruthy();
  });

  it('pemutar audio di notebook: putar, lanjut, mengulang; pengaturan lewat ikon', async () => {
    const doc = { type: 'doc', content: [{ type: 'paragraph', content: [
      { type: 'audioBlock', attrs: { word: 'Haus', audioType: 'vocabulary', lang: 'de-DE', pairId: 'a' } },
      { type: 'audioBlock', attrs: { word: 'rumah', audioType: 'translation', lang: 'id-ID', pairId: 'a' } },
    ] }] };
    localStorage.setItem('vokaloop-notebooks', JSON.stringify([{ id: 'local-9', user_id: 'guest', title: 'DE', mode: 'translate', content: doc, sourceLang: 'de-DE', targetLang: 'id-ID', globalLang: 'de-DE', created_at: new Date().toISOString(), updated_at: new Date().toISOString() }]));
    vi.useFakeTimers({ shouldAdvanceTime: true });
    renderAt('/notes/local-9');
    fireEvent.click(await screen.findByLabelText('Audio settings'));
    fireEvent.click(screen.getByText('2x'));
    fireEvent.click(await screen.findByLabelText('Play audio'));
    await act(async () => { await vi.advanceTimersByTimeAsync(100); });
    expect(spoken[0]).toMatchObject({ text: 'Haus', lang: 'de-DE', rate: 2 });
    await act(async () => { spoken[0].end(); await vi.advanceTimersByTimeAsync(1100); });
    expect(spoken[1]).toMatchObject({ text: 'rumah', lang: 'id-ID' });
    await act(async () => { spoken[1].end(); await vi.advanceTimersByTimeAsync(1100); });
    expect(spoken[2].text).toBe('Haus');
    vi.useRealTimers();
  });

  it('tidak ada halaman Play; /play → Notebooks', async () => {
    renderAt('/play');
    expect(await screen.findByRole('heading', { name: 'Notebooks' })).toBeTruthy();
  });

  it('Quests & Leaderboard meminta login', async () => {
    renderAt('/quest');
    expect(await screen.findByText('Quests require an account')).toBeTruthy();
    cleanup();
    renderAt('/leaderboard');
    expect(await screen.findByText('Leaderboard requires an account')).toBeTruthy();
  });

  it('quiz tidak ditemukan tidak crash', async () => {
    renderAt('/quiz/tidak-ada');
    expect(await screen.findByText('Notebook not found')).toBeTruthy();
  });

  it('quiz tamu: 100%, ajak login, retry = latihan', async () => {
    const words = ['apple', 'banana', 'cherry', 'date', 'elder'];
    const doc = { type: 'doc', content: [{ type: 'paragraph', content: words.map((w) => ({ type: 'audioBlock', attrs: { word: w, audioType: 'vocabulary', lang: 'en-US' } })) }] };
    localStorage.setItem('vokaloop-notebooks', JSON.stringify([{ id: 'local-1', user_id: 'guest', title: 'Fruit', mode: 'translate', content: doc, sourceLang: 'en-US', targetLang: 'id-ID', globalLang: 'en-US', created_at: '', updated_at: '' }]));
    renderAt('/quiz/local-1');
    const inputs = await screen.findAllByLabelText(/Answer \d of 5/);
    inputs.forEach((el, i) => fireEvent.change(el, { target: { value: i === 4 ? '  ELDER ' : words[i] } }));
    fireEvent.click(screen.getByText('Check answers'));
    expect(await screen.findByText('5 of 5 correct')).toBeTruthy();
    expect(screen.getByText(/Want to earn points/)).toBeTruthy();
    fireEvent.click(screen.getByText(/Try again \(practice\)/));
    expect((await screen.findAllByLabelText(/Answer \d of 5/)).length).toBe(5);
  });

  it('tema: light/dark/pink', async () => {
    const { setTheme } = await import('@/hooks/useTheme');
    setTheme('pink');
    expect(document.documentElement.classList.contains('pink')).toBe(true);
    setTheme('dark');
    expect(document.documentElement.classList.contains('pink')).toBe(false);
    expect(document.documentElement.classList.contains('dark')).toBe(true);
    setTheme('light');
    expect(localStorage.getItem('theme')).toBe('light');
  });
});
