import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Mascot } from '@/components/brand/Mascot';
import { supabase } from '@/lib/supabase';

export default function ResetPasswordPage() {
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);
  const [loading, setLoading] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(''); setLoading(true);
    try {
      const { error } = await supabase.auth.updateUser({ password });
      if (error) throw error;
      setSuccess(true);
    } catch (err: any) {
      setError(/session/i.test(err?.message || '') ? 'Tautan sudah kedaluwarsa. Minta tautan baru dari halaman Masuk → Lupa kata sandi.' : err?.message || 'Terjadi kesalahan. Coba lagi.');
    } finally { setLoading(false); }
  };

  return (
    <div className="mx-auto flex max-w-sm flex-col items-center gap-4 py-6 text-center">
      <Mascot mood={success ? 'cheer' : 'think'} size={110} float />
      {success ? (
        <>
          <h1 className="font-heading text-2xl font-extrabold">Kata sandi diperbarui!</h1>
          <p className="text-muted-foreground">Kamu sudah bisa memakai kata sandi barumu.</p>
          <Button render={<Link to="/notes" />} className="h-11 px-6 font-bold">Ke catatanku</Button>
        </>
      ) : (
        <>
          <div><h1 className="font-heading text-2xl font-extrabold">Atur ulang kata sandi</h1><p className="text-sm text-muted-foreground">Masukkan kata sandi barumu.</p></div>
          {error && <p role="alert" className="rounded-lg bg-destructive/10 px-3 py-2 text-sm text-destructive">{error}</p>}
          <form onSubmit={submit} className="w-full space-y-3 text-left">
            <div className="space-y-1.5"><Label htmlFor="pw">Kata sandi baru</Label><Input id="pw" className="h-10" type="password" autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} minLength={6} required /><p className="text-xs text-muted-foreground">Minimal 6 karakter.</p></div>
            <Button type="submit" className="h-10 w-full font-bold" disabled={loading}>{loading ? 'Menyimpan…' : 'Simpan kata sandi'}</Button>
          </form>
        </>
      )}
    </div>
  );
}
