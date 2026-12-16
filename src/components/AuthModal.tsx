import { useEffect, useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/lib/supabase';
import { useT } from '@/i18n';

interface AuthModalProps { isOpen: boolean; onClose: () => void; message?: string; initialView?: View }
type View = 'login' | 'register' | 'forgot';

export default function AuthModal({ isOpen, onClose, message, initialView = 'login' }: AuthModalProps) {
  const t = useT();
  const { signIn, signUp, signInWithGoogle } = useAuth();
  const [view, setView] = useState<View>(initialView);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => { if (isOpen) { setView(initialView); setError(''); setSuccess(''); } }, [isOpen, initialView]);

  const friendly = (msg: string) => {
    if (/invalid login/i.test(msg)) return t('Incorrect email or password.');
    if (/already registered|already been registered/i.test(msg)) return t('This email is already registered. Try signing in.');
    if (/email not confirmed/i.test(msg)) return t('Email not confirmed. Check your inbox.');
    if (/rate limit/i.test(msg)) return t('Too many attempts. Please wait and try again.');
    return msg || t('Something went wrong. Please try again.');
  };

  const close = () => { setView('login'); setError(''); setSuccess(''); setPassword(''); onClose(); };
  const go = (v: View) => { setView(v); setError(''); };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(''); setSuccess(''); setBusy(true);
    try {
      if (view === 'forgot') {
        const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo: `${window.location.origin}/reset-password` });
        if (error) throw error;
        setSuccess(t('A reset link has been sent. Check your email.'));
      } else if (view === 'register') {
        await signUp({ email, password, username: '', full_name: fullName });
        setSuccess(t('Almost done. Check your email and click the confirmation link to activate your account.'));
      } else {
        await signIn(email, password);
        close();
      }
    } catch (err: any) { setError(friendly(err?.message)); } finally { setBusy(false); }
  };

  const google = async () => { setError(''); try { await signInWithGoogle(); } catch (err: any) { setError(friendly(err?.message)); } };

  const title = view === 'forgot' ? t('Reset password') : view === 'register' ? t('Create account') : t('Sign in');
  const desc = message ?? (view === 'register' ? t('Save notebooks to the cloud, join quests, and climb the league.') : view === 'forgot' ? t('We will email you a reset link.') : t('Sign in to your account.'));

  return (
    <Dialog open={isOpen} onOpenChange={(o) => !o && close()}>
      <DialogContent className="max-h-[92vh] overflow-y-auto sm:max-w-sm">
        <DialogHeader>
          <DialogTitle className="font-heading text-2xl">{title}</DialogTitle>
          <DialogDescription>{desc}</DialogDescription>
        </DialogHeader>

        {error && <p role="alert" className="rounded-lg bg-destructive/10 px-3 py-2 text-sm text-destructive">{error}</p>}
        {success ? (
          <>
            <p className="rounded-lg bg-success/15 px-3 py-2 text-sm">{success}</p>
            <Button className="h-10 w-full" onClick={close}>OK</Button>
          </>
        ) : (
          <>
            <form onSubmit={submit} className="space-y-3">
              {view === 'register' && (
                <div className="space-y-1.5"><Label htmlFor="auth-name">{t('Name')}</Label><Input id="auth-name" className="h-10" autoComplete="name" value={fullName} onChange={(e) => setFullName(e.target.value)} required /></div>
              )}
              <div className="space-y-1.5"><Label htmlFor="auth-email">Email</Label><Input id="auth-email" className="h-10" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} required /></div>
              {view !== 'forgot' && (
                <div className="space-y-1.5">
                  <Label htmlFor="auth-pass">{t('Password')}</Label>
                  <Input id="auth-pass" className="h-10" type="password" autoComplete={view === 'register' ? 'new-password' : 'current-password'} value={password} onChange={(e) => setPassword(e.target.value)} minLength={6} required />
                  {view === 'register' && <p className="text-xs text-muted-foreground">{t('At least 6 characters.')}</p>}
                </div>
              )}
              <Button type="submit" className="h-10 w-full" disabled={busy}>{busy ? t('Please wait…') : view === 'forgot' ? t('Send reset link') : view === 'register' ? t('Create account') : t('Sign in')}</Button>
            </form>

            {view !== 'forgot' && (
              <>
                <div className="relative text-center text-xs uppercase text-muted-foreground"><span className="absolute inset-x-0 top-1/2 border-t" /><span className="relative bg-popover px-2">{t('or')}</span></div>
                <Button variant="outline" className="h-10 w-full gap-2" onClick={google}>
                  <svg viewBox="0 0 24 24" className="h-4 w-4" aria-hidden><path fill="#4285F4" d="M23 12.3c0-.8-.1-1.5-.2-2.2H12v4.2h6.2a5.3 5.3 0 0 1-2.3 3.5v2.9h3.7c2.2-2 3.4-5 3.4-8.4z"/><path fill="#34A853" d="M12 24c3.1 0 5.7-1 7.6-2.8l-3.7-2.9c-1 .7-2.3 1.1-3.9 1.1-3 0-5.5-2-6.4-4.7H1.8v3C3.7 21.5 7.5 24 12 24z"/><path fill="#FBBC05" d="M5.6 14.7a7.2 7.2 0 0 1 0-4.6v-3H1.8a12 12 0 0 0 0 10.6l3.8-3z"/><path fill="#EA4335" d="M12 4.8c1.7 0 3.2.6 4.4 1.7l3.3-3.3A11.5 11.5 0 0 0 12 0C7.5 0 3.7 2.5 1.8 6.1l3.8 3C6.500 6.800 9 4.800 12 4.800z"/></svg>
                  {t('Continue with Google')}
                </Button>
              </>
            )}

            <div className="space-y-1 text-center text-sm text-muted-foreground">
              {view !== 'forgot' && (
                <p>{view === 'register' ? t('Already have an account?') : t("Don't have an account?")}{' '}
                  <button className="font-semibold text-primary hover:underline" onClick={() => go(view === 'register' ? 'login' : 'register')}>{view === 'register' ? t('Sign in') : t('Sign up')}</button></p>
              )}
              {view !== 'register' && (
                <p><button className="font-semibold text-primary hover:underline" onClick={() => go(view === 'forgot' ? 'login' : 'forgot')}>{view === 'forgot' ? t('Back to sign in') : t('Forgot password?')}</button></p>
              )}
            </div>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
