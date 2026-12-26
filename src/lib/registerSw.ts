const VERSION_STORAGE_KEY = 'dtcl:meta-version';
const STORAGE_PREFIX = 'dtcl:';

/**
 * Clears all app localStorage keys whenever setNumber or patchVersion changes
 * so stale filters / champion IDs from an old Set can never corrupt the UI.
 */
export function syncStorageVersion(versionKey: string): boolean {
  try {
    const previous = window.localStorage.getItem(VERSION_STORAGE_KEY);
    if (previous === versionKey) return false;

    const keysToDelete: string[] = [];
    for (let i = 0; i < window.localStorage.length; i += 1) {
      const key = window.localStorage.key(i);
      if (key && key.startsWith(STORAGE_PREFIX)) {
        keysToDelete.push(key);
      }
    }
    for (const key of keysToDelete) {
      window.localStorage.removeItem(key);
    }
    window.localStorage.setItem(VERSION_STORAGE_KEY, versionKey);
    return previous !== null;
  } catch {
    return false;
  }
}

/**
 * Registers the versioned Service Worker once on load (no polling or intervals).
 * Also purges any leftover CacheStorage buckets from older sets/patches.
 */
export function registerServiceWorker(versionKey: string): void {
  if (typeof window === 'undefined' || !('serviceWorker' in navigator)) return;

  const expectedCache = `dtcl-lite-${versionKey}`;

  if ('caches' in window) {
    window.caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => key.startsWith('dtcl-lite-') && key !== expectedCache)
            .map((key) => window.caches.delete(key)),
        ),
      )
      .catch(() => undefined);
  }

  if (import.meta.env.PROD) {
    window.addEventListener(
      'load',
      () => {
        navigator.serviceWorker
          .register('/sw.js', { updateViaCache: 'none' })
          .catch(() => undefined);
      },
      { once: true },
    );
  }
}
