// JOURNAL HOOK
// The signed-in user's journal entries, for My List and the restaurant screen.
// Always uses the real backend (even when USE_MOCK_API is on): the journal needs a
// logged-in user anyway. Signed out, it sends nothing and returns no entries.
import { useCallback, useEffect, useState } from 'react';

import { listJournal } from '@/api/journal';
import { ApiError, type JournalEntry } from '@/api/types';
import { useAuth } from '@/context/auth-context';

type JournalState = {
  entries: JournalEntry[];
  loading: boolean;
  error: string | null;
  signedIn: boolean;
  // Loads the entries again, e.g. when a screen comes back into view or after a save.
  reload: () => void;
};

// The last finished request: whose journal it was, and which load it was.
type Finished = {
  userId: string;
  key: string;
  entries: JournalEntry[];
  error: string | null;
};

// Every mounted useJournal reloads when a screen saves or removes an entry. Tab screens
// stay mounted, so My List catches up even if the user went back before the save finished.
const changeListeners = new Set<() => void>();

export function notifyJournalChanged(): void {
  changeListeners.forEach((listener) => listener());
}

export function useJournal(): JournalState {
  const { user, isLoading: authLoading } = useAuth();
  const userId = user?.id ?? null;
  const [loadCount, setLoadCount] = useState(0);
  const [finished, setFinished] = useState<Finished | null>(null);
  const key = `${userId}:${loadCount}`;

  const reload = useCallback(() => setLoadCount(count => count + 1), []);

  useEffect(() => {
    changeListeners.add(reload);
    return () => {
      changeListeners.delete(reload);
    };
  }, [reload]);

  useEffect(() => {
    if (authLoading || userId === null) return;
    // A newer load (or a different account) makes this one stale; its reply is ignored.
    let cancelled = false;
    listJournal()
      .then(entries => {
        if (!cancelled) setFinished({ userId, key, entries, error: null });
      })
      .catch((e: unknown) => {
        if (!cancelled) {
          const error = e instanceof ApiError ? e.message : 'Could not load your journal.';
          setFinished({ userId, key, entries: [], error });
        }
      });
    return () => {
      cancelled = true;
    };
  }, [authLoading, userId, key]);

  if (authLoading) {
    return { entries: [], loading: true, error: null, signedIn: false, reload };
  }
  if (userId === null) {
    return { entries: [], loading: false, error: null, signedIn: false, reload };
  }
  // Privacy: never show entries that were loaded for a different account.
  const mine = finished?.userId === userId ? finished : null;
  const current = mine?.key === key;
  return {
    // While reloading, keep showing this user's previous entries rather than a blank list.
    entries: mine?.entries ?? [],
    loading: !current,
    error: current ? mine.error : null,
    signedIn: true,
    reload,
  };
}
