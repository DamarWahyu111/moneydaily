"use client";

import { bootstrapAction, logoutAction } from "@/actions/auth";
import type { ActionResult, AppState, PublicUser } from "@/lib/types";
import { useRouter } from "next/navigation";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";

type Ctx = {
  state: AppState | null;
  user: PublicUser | null;
  loading: boolean;
  error: string | null;
  apply: (result: ActionResult) => boolean;
  refresh: () => Promise<void>;
  logout: () => Promise<void>;
};

const FinanceContext = createContext<Ctx | null>(null);

export function FinanceProvider({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const [state, setState] = useState<AppState | null>(null);
  const [user, setUser] = useState<PublicUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    const res = await bootstrapAction();
    if (!res.ok) {
      router.replace("/masuk");
      return;
    }
    setState(res.state);
    setUser(res.user ?? null);
    setError(null);
  }, [router]);

  useEffect(() => {
    refresh().finally(() => setLoading(false));
  }, [refresh]);

  const apply = useCallback((result: ActionResult) => {
    if (!result.ok) {
      setError(result.error);
      return false;
    }
    setState(result.state);
    if (result.user) setUser(result.user);
    setError(null);
    return true;
  }, []);

  const logout = useCallback(async () => {
    await logoutAction();
    router.replace("/masuk");
  }, [router]);

  const value = useMemo(
    () => ({ state, user, loading, error, apply, refresh, logout }),
    [state, user, loading, error, apply, refresh, logout],
  );

  return (
    <FinanceContext.Provider value={value}>{children}</FinanceContext.Provider>
  );
}

export function useFinance() {
  const ctx = useContext(FinanceContext);
  if (!ctx) throw new Error("useFinance must be inside provider");
  return ctx;
}
