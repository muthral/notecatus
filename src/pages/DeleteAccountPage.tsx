import { useState } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { supabase } from '@/lib/supabase';
import { AlertCircle, CheckCircle, Trash2, ArrowLeft } from 'lucide-react';

export default function DeleteAccountPage() {
  const { user } = useAuth();
  const [email, setEmail] = useState('');
  const [step, setStep] = useState<'form' | 'confirm' | 'done'>('form');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleRequestDelete = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!user) {
      setError('Sign in first to delete your account.');
      return;
    }

    if (email !== user.email) {
      setError('Email does not match your account email.');
      return;
    }

    setStep('confirm');
  };

  const handleConfirmDelete = async () => {
    setLoading(true);
    setError('');

    try {
      const { error: deleteError } = await supabase.rpc('delete_user_account', {
        user_id: user?.id,
      });

      if (deleteError) throw deleteError;

      await supabase.auth.signOut();
      setStep('done');
    } catch (err: any) {
      setError(err.message || 'Failed to delete account. Please contact support.');
    } finally {
      setLoading(false);
    }
  };

  if (!user && step !== 'done') {
    return (
      <div className="flex min-h-[70vh] items-center justify-center">
        <div className="max-w-md w-full bg-card rounded-lg border p-6 text-center space-y-4">
          <Trash2 className="h-12 w-12 text-muted-foreground mx-auto" />
          <h1 className="text-xl font-bold">Delete Account</h1>
          <p className="text-muted-foreground">Sign in to delete your account. If you cannot sign in, email notecatus@gmail.com from your account email.</p>
          <Button onClick={() => window.location.href = '/'}>Go to Home</Button>
        </div>
      </div>
    );
  }

  if (step === 'done') {
    return (
      <div className="flex min-h-[70vh] items-center justify-center">
        <div className="max-w-md w-full bg-card rounded-lg border p-6 text-center space-y-4">
          <CheckCircle className="h-12 w-12 text-success mx-auto" />
          <h1 className="text-xl font-bold">Account deleted</h1>
          <p className="text-muted-foreground">Your notecatus account and its cloud data have been deleted.</p>
          <Button onClick={() => window.location.href = '/'}>Go to Home</Button>
        </div>
      </div>
    );
  }

  if (step === 'confirm') {
    return (
      <div className="flex min-h-[70vh] items-center justify-center">
        <div className="max-w-md w-full bg-card rounded-lg border p-6 space-y-4">
          <div className="text-center">
            <Trash2 className="h-12 w-12 text-primary mx-auto" />
            <h1 className="text-xl font-bold mt-2">Confirm Account Deletion</h1>
            <p className="text-sm text-muted-foreground mt-1">
              This action cannot be undone. All your data will be permanently deleted.
            </p>
          </div>

          <div className="bg-destructive/10 border border-destructive/30 rounded-lg p-4 space-y-2">
            <p className="text-sm font-semibold text-destructive">Data that will be deleted:</p>
            <ul className="text-sm text-destructive space-y-1 list-disc list-inside">
              <li>Your account and profile information</li>
              <li>All notebooks and collections</li>
              <li>Quiz, quest and leaderboard progress</li>
              <li>Followers and following</li>
              <li>Shared links to your notebooks and folders</li>
            </ul>
          </div>

          {error && (
            <div className="bg-destructive/10 border border-destructive/30 rounded-lg p-3 flex items-start gap-2">
              <AlertCircle className="h-4 w-4 text-destructive flex-shrink-0 mt-0.5" />
              <p className="text-sm text-destructive">{error}</p>
            </div>
          )}

          <div className="flex gap-3">
            <Button
              variant="outline"
              className="flex-1"
              onClick={() => setStep('form')}
            >
              Cancel
            </Button>
            <Button
              variant="destructive"
              className="flex-1"
              onClick={handleConfirmDelete}
              disabled={loading}
            >
              {loading ? 'Processing...' : 'Delete Account'}
            </Button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-[70vh] items-center justify-center">
      <div className="max-w-md w-full bg-card rounded-lg border p-6 space-y-4">
        <div className="flex items-center gap-2">
          <Button
            variant="ghost"
            size="icon"
            className="h-8 w-8"
            onClick={() => window.location.href = '/'}
          >
            <ArrowLeft className="h-4 w-4" />
          </Button>
          <h1 className="text-xl font-bold">Delete Account</h1>
        </div>

        <p className="text-sm text-muted-foreground">
          Enter your account email to continue.
        </p>

        {error && (
          <div className="bg-destructive/10 border border-destructive/30 rounded-lg p-3 flex items-start gap-2">
            <AlertCircle className="h-4 w-4 text-destructive flex-shrink-0 mt-0.5" />
            <p className="text-sm text-destructive">{error}</p>
          </div>
        )}

        <form onSubmit={handleRequestDelete} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="email">Confirm your email</Label>
            <Input
              id="email"
              type="email"
              placeholder={user?.email || 'Enter your email'}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
            <p className="text-xs text-muted-foreground">
              Please enter your account email to confirm.
            </p>
          </div>

          <Button
            type="submit"
            variant="destructive"
            className="w-full"
            disabled={loading}
          >
            Continue
          </Button>
        </form>

        <p className="text-xs text-muted-foreground text-center">
          You will be asked to confirm before anything is deleted.
        </p>
      </div>
    </div>
  );
}