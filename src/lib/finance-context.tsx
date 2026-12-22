"use client";

import { bootstrapAction, logoutAction } from "@/actions/auth";
import { addTransactionAction, deleteTransactionAction } from "@/actions/kas";
import { clearClientSessionToken } from "@/components/session-bridge";
import { nowISO, todayISO, uid } from "@/lib/ids";
import { showAppNotification } from "@/lib/notifications";
import { lockAppNow } from "@/lib/pin-lock";
import type { ActionResult, AppState, PublicUser } from "@/lib/types";
import { createRealtimeClient } from "@neon/realtime/client";
import { useRouter } from "next/navigation";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";

type OfflineTx = {
  tempId: string;
  type: "in" | "out";
  amount: number;
  date: string;
  accountId: string;
  categoryId?: string;
  note?: string;
};

const OFFLINE_KEY = "kas_offline_queue_v1";

function readOfflineQueue(): OfflineTx[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(OFFLINE_KEY);
    return raw ? (JSON.parse(raw) as OfflineTx[]) : [];
  } catch {
    return [];
  }
}

function writeOfflineQueue(items: OfflineTx[]) {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(OFFLINE_KEY, JSON.stringify(items));
  } catch {
    // Ignore storage quota errors
  }
}

type UndoInfo = {
  txId: string;
  label: string;
};

type Ctx = {
  state: AppState | null;
  user: PublicUser | null;
  loading: boolean;
  error: string | null;
  undoInfo: UndoInfo | null;
  pendingCount: number;
  apply: (result: ActionResult) => boolean;
  queueOfflineTx: (input: Omit<OfflineTx, "tempId">) => void;
  notifySaved: (txId: string, label: string) => void;
  undoLast: () => Promise<void>;
  dismissUndo: () => void;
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
  const [undoInfo, setUndoInfo] = useState<UndoInfo | null>(null);
  const [pendingCount, setPendingCount] = useState(0);
  const undoTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const syncingRef = useRef(false);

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
    let cancelled = false;
    async function init() {
      const res = await bootstrapAction();
      if (cancelled) return;
      if (!res.ok) {
        router.replace("/masuk");
        setLoading(false);
        return;
      }
      setState(res.state);
      setUser(res.user ?? null);
      setError(null);
      setLoading(false);

      try {
        const today = todayISO();
        if (
          typeof Notification !== "undefined" &&
          Notification.permission === "granted" &&
          localStorage.getItem("kas_daily_reminder") === "1" &&
          localStorage.getItem("kas_reminder_last_date") !== today &&
          !res.state.transactions.some((tx) => tx.date === today)
        ) {
          localStorage.setItem("kas_reminder_last_date", today);
          void showAppNotification(
            "Kas Harian",
            "Belum ada catatan hari ini. Yuk catat pengeluaranmu!",
          );
        }
      } catch {
        // Ignore notification errors on unsupported platforms
      }
    }
    void init();
    return () => {
      cancelled = true;
    };
  }, [router]);

  useEffect(() => {
    if (!user?.id || !user.usingNeon) return;
    let active = true;
    let stopSub: (() => void) | null = null;
    let client: ReturnType<typeof createRealtimeClient> | null = null;

    async function connectRealtime() {
      try {
        const res = await fetch("/api/realtime");
        if (!res.ok || !active) return;
        const json = (await res.json()) as {
          enabled?: boolean;
          url?: string;
          sealedQuery?: Parameters<
            ReturnType<typeof createRealtimeClient>["subscribe"]
          >[0];
        };
        if (!json.enabled || !json.url || !json.sealedQuery || !active) return;

        client = createRealtimeClient({ url: json.url, logLevel: "warn" });
        const sub = client.subscribe(json.sealedQuery);
        stopSub = sub.onChange(({ data }) => {
          const rows = data as { state?: AppState }[] | undefined;
          const nextState = rows?.[0]?.state;
          if (nextState && active) {
            setState(nextState);
          }
        });
      } catch {
        // Realtime is optional; ignore transient connection failures
      }
    }

    void connectRealtime();
    return () => {
      active = false;
      stopSub?.();
      client?.close();
    };
  }, [user?.id, user?.usingNeon]);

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

  const dismissUndo = useCallback(() => {
    if (undoTimer.current) clearTimeout(undoTimer.current);
    undoTimer.current = null;
    setUndoInfo(null);
  }, []);

  const notifySaved = useCallback(
    (txId: string, label: string) => {
      if (undoTimer.current) clearTimeout(undoTimer.current);
      setUndoInfo({ txId, label });
      undoTimer.current = setTimeout(() => {
        setUndoInfo(null);
        undoTimer.current = null;
      }, 5000);
    },
    [],
  );

  const undoLast = useCallback(async () => {
    if (!undoInfo) return;
    const id = undoInfo.txId;
    dismissUndo();
    const res = await deleteTransactionAction(id);
    apply(res);
  }, [undoInfo, dismissUndo, apply]);

  const flushOfflineQueue = useCallback(async () => {
    await Promise.resolve();
    const queue = readOfflineQueue();
    setPendingCount(queue.length);
    if (syncingRef.current) return;
    if (typeof navigator !== "undefined" && !navigator.onLine) return;
    if (queue.length === 0) return;

    syncingRef.current = true;
    try {
      const remaining = [...queue];
      while (remaining.length > 0) {
        const item = remaining[0];
        const res = await addTransactionAction({
          type: item.type,
          amount: item.amount,
          date: item.date,
          accountId: item.accountId,
          categoryId: item.categoryId,
          note: item.note,
        });
        if (!res.ok) break;
        remaining.shift();
        writeOfflineQueue(remaining);
        setPendingCount(remaining.length);
        setState(res.state);
      }
    } catch {
      // Will retry on next online event or refresh
    } finally {
      syncingRef.current = false;
    }
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      void flushOfflineQueue();
    }, 0);
    const onOnline = () => {
      void flushOfflineQueue();
    };
    window.addEventListener("online", onOnline);
    return () => {
      clearTimeout(timer);
      window.removeEventListener("online", onOnline);
    };
  }, [flushOfflineQueue]);

  const queueOfflineTx = useCallback((input: Omit<OfflineTx, "tempId">) => {
    const tempId = `offline-${uid()}`;
    const nextQueue = [...readOfflineQueue(), { ...input, tempId }];
    writeOfflineQueue(nextQueue);
    setPendingCount(nextQueue.length);
    setState((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        transactions: [
          {
            id: tempId,
            type: input.type,
            amount: Math.round(input.amount),
            date: input.date || todayISO(),
            accountId: input.accountId,
            categoryId: input.categoryId,
            note: input.note?.trim() || "",
            createdAt: nowISO(),
          },
          ...prev.transactions,
        ],
      };
    });
  }, []);

  const logout = useCallback(async () => {
    if (user?.id) lockAppNow(user.id);
    clearClientSessionToken();
    await logoutAction();
    router.replace("/masuk");
  }, [router, user]);

  const value = useMemo(
    () => ({
      state,
      user,
      loading,
      error,
      undoInfo,
      pendingCount,
      apply,
      queueOfflineTx,
      notifySaved,
      undoLast,
      dismissUndo,
      refresh,
      logout,
    }),
    [
      state,
      user,
      loading,
      error,
      undoInfo,
      pendingCount,
      apply,
      queueOfflineTx,
      notifySaved,
      undoLast,
      dismissUndo,
      refresh,
      logout,
    ],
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
