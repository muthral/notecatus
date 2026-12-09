import { createContext, useContext, useMemo, useState } from 'react';

const Ctx = createContext<{ open: boolean; openPremium: () => void; closePremium: () => void }>({ open: false, openPremium: () => {}, closePremium: () => {} });

export function PremiumModalProvider({ children }: { children: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  const value = useMemo(() => ({ open, openPremium: () => setOpen(true), closePremium: () => setOpen(false) }), [open]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export const usePremiumModal = () => useContext(Ctx);
