import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import type { ReactNode } from 'react';

import { api } from '@/data/api';
import type { Database, User } from '@/types';

const EMPTY_DB: Database = {
  users: [],
  profiles: [],
  metrics: [],
  programs: [],
  assignments: [],
  workouts: [],
  templates: [],
};

type AppValue = {
  /** False until storage has been read; the root layout shows a splash. */
  ready: boolean;
  db: Database;
  session: User | null;
  signIn: (email: string, password: string) => Promise<void>;
  signOut: () => Promise<void>;
  /** Runs a mutating api call and swaps in the database it returns. */
  apply: (op: Promise<Database>) => Promise<void>;
  /** Re-reads everything from storage. */
  refresh: () => Promise<void>;
  refreshing: boolean;
  resetDemoData: () => Promise<void>;
};

const AppContext = createContext<AppValue | null>(null);

export function AppProvider({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(false);
  const [db, setDb] = useState<Database>(EMPTY_DB);
  /**
   * Only the id is held. The signed-in user is looked up from the database on
   * every render, so editing your own name, nickname or picture — or a coach
   * editing yours — shows up immediately everywhere instead of leaving a stale
   * copy behind.
   */
  const [sessionId, setSessionId] = useState<string | null>(null);
  const session: User | null = sessionId
    ? (db.users.find((u) => u.id === sessionId) ?? null)
    : null;

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const [loaded, user] = await Promise.all([api.getDatabase(), api.getSession()]);
      if (cancelled) return;
      setDb(loaded);
      setSessionId(user?.id ?? null);
      setReady(true);
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const signIn = useCallback(async (email: string, password: string) => {
    const user = await api.signIn(email, password);
    setSessionId(user.id);
  }, []);

  const signOut = useCallback(async () => {
    await api.signOut();
    setSessionId(null);
  }, []);

  const apply = useCallback(async (op: Promise<Database>) => {
    setDb(await op);
  }, []);

  const [refreshing, setRefreshing] = useState(false);

  const refresh = useCallback(async () => {
    setRefreshing(true);
    try {
      // Sequential: the session lookup must see the freshly read database.
      const loaded = await api.refresh();
      const user = await api.getSession();
      setDb(loaded);
      setSessionId(user?.id ?? null);
    } finally {
      setRefreshing(false);
    }
  }, []);

  const resetDemoData = useCallback(async () => {
    const fresh = await api.resetDemoData();
    setDb(fresh);
    await api.signOut();
    setSessionId(null);
  }, []);

  const value = useMemo<AppValue>(
    () => ({
      ready,
      db,
      session,
      signIn,
      signOut,
      apply,
      refresh,
      refreshing,
      resetDemoData,
    }),
    [ready, db, session, signIn, signOut, apply, refresh, refreshing, resetDemoData],
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp(): AppValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside <AppProvider>');
  return ctx;
}

/**
 * For member-facing screens: the id whose data should be shown. A coach opening
 * a member page passes the id explicitly; a member always sees their own.
 */
export function useCurrentMemberId(): string | null {
  const { session } = useApp();
  return session?.role === 'member' ? session.id : null;
}
