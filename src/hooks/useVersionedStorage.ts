import { useCallback, useState } from 'react';

/**
 * Lightweight localStorage hook namespaced by `${setNumber}-${patchVersion}`.
 * Whenever a new set/patch ships, old keys are purged at bootstrap and fresh defaults apply.
 */
export function useVersionedStorage<T>(
  versionKey: string,
  key: string,
  initialValue: T,
): [T, (next: T | ((prev: T) => T)) => void] {
  const storageKey = `dtcl:${versionKey}:${key}`;

  const [value, setValue] = useState<T>(() => {
    try {
      const raw = window.localStorage.getItem(storageKey);
      if (raw === null) return initialValue;
      return JSON.parse(raw) as T;
    } catch {
      return initialValue;
    }
  });

  const setStoredValue = useCallback(
    (next: T | ((prev: T) => T)) => {
      setValue((prev) => {
        const resolved = typeof next === 'function' ? (next as (p: T) => T)(prev) : next;
        try {
          window.localStorage.setItem(storageKey, JSON.stringify(resolved));
        } catch {
          // Ignore storage quota / private mode failures
        }
        return resolved;
      });
    },
    [storageKey],
  );

  return [value, setStoredValue];
}
