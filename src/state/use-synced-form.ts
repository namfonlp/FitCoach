import { useEffect, useRef, useState } from 'react';

/**
 * Form state seeded from stored data, which re-seeds whenever that stored data
 * actually changes.
 *
 * Screens that live in a tab stay mounted, so a plain `useState(initial)` would
 * keep showing whatever was there when the tab first opened — stale the moment
 * the coach edits the same record. Comparing the serialised source means edits
 * in progress are only discarded when the underlying record really moved, not
 * on every unrelated write to the database.
 */
export function useSyncedForm<T>(source: T): [T, (next: T) => void] {
  const [value, setValue] = useState<T>(source);
  const lastSource = useRef(JSON.stringify(source));

  useEffect(() => {
    const key = JSON.stringify(source);
    if (key === lastSource.current) return;
    lastSource.current = key;
    setValue(source);
  }, [source]);

  return [value, setValue];
}
