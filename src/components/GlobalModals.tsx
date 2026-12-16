import AuthModal from '@/components/AuthModal';
import PremiumModal from '@/components/premium/PremiumModal';
import { useAuth } from '@/hooks/useAuth';
import { usePremiumModal } from '@/contexts/PremiumContext';

/** Dialog yang bisa dibuka dari halaman mana pun (termasuk landing, di luar AppShell). */
export default function GlobalModals() {
  const { authRequest, closeAuth } = useAuth();
  const { open, closePremium } = usePremiumModal();
  return (
    <>
      <AuthModal isOpen={authRequest.open} onClose={closeAuth} message={authRequest.message} initialView={authRequest.view} />
      <PremiumModal isOpen={open} onClose={closePremium} />
    </>
  );
}
