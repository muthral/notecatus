import { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Mascot } from '@/components/brand/Mascot';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/lib/supabase';

interface AuthModalProps { isOpen: boolean; onClose: () => void; message?: string }

type View = 'login' | 'register' | 'forgot';

const friendly = (msg: string) => {
  if (/invalid login/i.test(msg)) return 'Email atau kata sandi salah.';
  if (/already registered|already been registered/i.test(msg)) return 'Email ini sudah terdaftar. Coba masuk.';
  if (/email not confirmed/i.test(msg)) return 'Email belum dikonfirmasi. Cek kotak masukmu.';
  if (/rate limit/i.test(msg)) return 'Terlalu banyak percobaan. Tunggu sebentar lalu coba lagi.';
  return msg || 'Terjadi kesalahan. Coba lagi.';
};

export default function AuthModal({ isOpen, onClose, message }: AuthModalProps) {
  const { signIn, signUp, signInWithGoogle } = useAuth();
  const [view, setView] = useState<View>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [busy, setBusy] = useState(false);

  const reset = () => { setView('login'); setError(''); setSuccess(''); setPassword(''); };
  const close = () => { reset(); onClose(); };
  const go = (v: View) => { setView(v); setError(''); };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(''); setSuccess(''); setBusy(true);
    try {
      if (view === 'forgot') {
        const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo: `${window.location.origin}/reset-password` });
        if (error) throw error;
        setSuccess('Tautan atur ulang kata sandi sudah dikirim. Cek emailmu.');
      } else if (view === 'register') {
        await signUp({ email, password, username: '', full_name: fullName });
        setSuccess('Hampir selesai! Cek emailmu dan klik tautan konfirmasi untuk mengaktifkan akun.');
      } else {
        await signIn(email, password);
        close();
      }
    } catch (err: any) {
      setError(friendly(err?.message));
    } finally {
      setBusy(false);
    }
  };

  const google = async () => {
    setError('');
    try { await signInWithGoogle(); } catch (err: any) { setError(friendly(err?.message)); }
  };

  const title = view === 'forgot' ? 'Lupa kata sandi' : view === 'register' ? 'Buat akun' : 'Masuk';

  return (
    <Dialog open={isOpen} onOpenChange={(o) => !o && close()}>
      <DialogContent className="max-h-[92vh] overflow-y-auto sm:max-w-sm">
        <DialogHeader className="items-center text-center">
          <Mascot mood={success ? 'cheer' : 'happy'} size={84} float />
          <DialogTitle className="font-heading text-xl font-extrabold">{title}</DialogTitle>
          <DialogDescription className="text-balance">
            {message ?? (view === 'register' ? 'Simpan catatan di cloud, ikut quest, dan naik liga.' : 'Selamat datang kembali!')}
          </DialogDescription>
        </DialogHeader>

        {error && <p role="alert" className="rounded-lg bg-destructive/10 px-3 py-2 text-center text-sm text-destructive">{error}</p>}
        {success ? (
          <>
            <p className="rounded-lg bg-success/15 px-3 py-2 text-center text-sm">{success}</p>
            <Button className="h-10 w-full" onClick={close}>Oke</Button>
          </>
        ) : (
          <>
            <form onSubmit={submit} className="space-y-3">
              {view === 'register' && (
                <div className="space-y-1.5">
                  <Label htmlFor="auth-name">Nama</Label>
                  <Input id="auth-name" className="h-10" autoComplete="name" value={fullName} onChange={(e) => setFullName(e.target.value)} required />
                </div>
              )}
              <div className="space-y-1.5">
                <Label htmlFor="auth-email">Email</Label>
                <Input id="auth-email" className="h-10" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
              </div>
              {view !== 'forgot' && (
                <div className="space-y-1.5">
                  <Label htmlFor="auth-pass">Kata sandi</Label>
                  <Input id="auth-pass" className="h-10" type="password" autoComplete={view === 'register' ? 'new-password' : 'current-password'}
                    value={password} onChange={(e) => setPassword(e.target.value)} minLength={6} required />
                  {view === 'register' && <p className="text-xs text-muted-foreground">Minimal 6 karakter.</p>}
                </div>
              )}
              <Button type="submit" className="h-10 w-full" disabled={busy}>
                {busy ? 'Sebentar…' : view === 'forgot' ? 'Kirim tautan' : view === 'register' ? 'Daftar' : 'Masuk'}
              </Button>
            </form>

            {view !== 'forgot' && (
              <>
                <div className="relative text-center text-xs uppercase text-muted-foreground">
                  <span className="absolute inset-x-0 top-1/2 border-t" />
                  <span className="relative bg-popover px-2">atau</span>
                </div>
                <Button variant="outline" className="h-10 w-full" onClick={google}>
                  <svg viewBox="0 0 24 24" className="h-4 w-4" aria-hidden><path fill="#4285F4" d="M23 12.3c0-.8-.1-1.5-.2-2.2H12v4.2h6.2a5.3 5.3 0 0 1-2.3 3.5v2.9h3.7c2.2-2 3.4-5 3.4-8.4z"/><path fill="#34A853" d="M12 24c3.1 0 5.7-1 7.6-2.8l-3.7-2.9c-1 .7-2.3 1.1-3.9 1.1-3 0-5.5-2-6.4-4.7H1.8v3C3.7 21.5 7.5 24 12 24z"/><path fill="#FBBC05" d="M5.6 14.7a7.2 7.2 0 0 1 0-4.6v-3H1.8a12 12 0 0 0 0 10.6l3.8-3z"/><path fill="#EA4335" d="M12 4.8c1.7 0 3.2.6 4.4 1.7l3.3-3.3A11.5 11.5 0 0 0 12 0C7.500 0 3.700 2.500 1.800 6.100l3.800 3C6.500 6.800 9 4.800 12 4.800z"/></svg>
                  Lanjut dengan Google
                </Button>
              </>
            )}

            <div className="space-y-1 text-center text-sm text-muted-foreground">
              {view !== 'forgot' && (
                <p>
                  {view === 'register' ? 'Sudah punya akun?' : 'Belum punya akun?'}{' '}
                  <button className="font-semibold text-primary hover:underline" onClick={() => go(view === 'register' ? 'login' : 'register')}>
                    {view === 'register' ? 'Masuk' : 'Daftar gratis'}
                  </button>
                </p>
              )}
              {view !== 'register' && (
                <p><button className="font-semibold text-primary hover:underline" onClick={() => go(view === 'forgot' ? 'login' : 'forgot')}>
                  {view === 'forgot' ? 'Kembali ke halaman masuk' : 'Lupa kata sandi?'}
                </button></p>
              )}
            </div>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
