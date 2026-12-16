import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { supabase } from '@/lib/supabase';
import { useT } from '@/i18n';

export default function ResetPasswordPage() {
  const t = useT();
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
      setError(/session/i.test(err?.message || '') ? t('This link has expired. Request a new one from Sign in → Forgot password.') : err?.message || t('Something went wrong. Please try again.'));
    } finally { setLoading(false); }
  };

  return (
    <div className="mx-auto flex max-w-sm flex-col gap-4 py-6">
      {success ? (
        <>
          <h1 className="font-heading text-3xl">{t('Password updated')}</h1>
          <p className="text-muted-foreground">{t('You can now use your new password.')}</p>
          <Button render={<Link to="/notes" />} className="h-11 px-6">{t('Go to notebooks')}</Button>
        </>
      ) : (
        <>
          <h1 className="font-heading text-3xl">{t('Reset password')}</h1>
          {error && <p role="alert" className="rounded-lg bg-destructive/10 px-3 py-2 text-sm text-destructive">{error}</p>}
          <form onSubmit={submit} className="w-full space-y-3">
            <div className="space-y-1.5"><Label htmlFor="pw">{t('New password')}</Label><Input id="pw" className="h-10" type="password" autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} minLength={6} required /><p className="text-xs text-muted-foreground">{t('At least 6 characters.')}</p></div>
            <Button type="submit" className="h-10 w-full" disabled={loading}>{loading ? t('Please wait…') : t('Save password')}</Button>
          </form>
        </>
      )}
    </div>
  );
}
