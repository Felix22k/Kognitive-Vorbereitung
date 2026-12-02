import { liveQuery } from 'dexie';
import { useEffect, useState, useSyncExternalStore } from 'react';

/** Reaktive Datenbankabfrage: rendert neu, wenn sich die Daten ändern. */
export function useLive<T>(query: () => Promise<T>, deps: unknown[], initial: T): T {
  const [value, setValue] = useState<T>(initial);
  useEffect(() => {
    const sub = liveQuery(query).subscribe({
      next: (v) => setValue(v),
      error: (e) => console.error(e),
    });
    return () => sub.unsubscribe();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
  return value;
}

function subscribeHash(cb: () => void) {
  window.addEventListener('hashchange', cb);
  return () => window.removeEventListener('hashchange', cb);
}

/** Einfacher Hash-Router: liefert die Pfadteile, z. B. ['modul', 'kopfrechnen', 'test']. */
export function useRoute(): string[] {
  const hash = useSyncExternalStore(subscribeHash, () => window.location.hash);
  const path = hash.replace(/^#\/?/, '').split('?')[0];
  const parts = path.split('/').filter(Boolean);
  return parts.length ? parts : ['heute'];
}

export function navigate(path: string): void {
  window.location.hash = '#/' + path.replace(/^\//, '');
}

/** Bildschirm wach halten (Screen Wake Lock), solange `active` gilt. */
export function useWakeLock(active: boolean) {
  useEffect(() => {
    if (!active) return;
    type Sentinel = { release(): Promise<void> };
    const nav = navigator as Navigator & {
      wakeLock?: { request(type: 'screen'): Promise<Sentinel> };
    };
    let lock: Sentinel | null = null;
    let cancelled = false;
    const acquire = () =>
      nav.wakeLock
        ?.request('screen')
        .then((l) => {
          if (cancelled) void l.release();
          else lock = l;
        })
        .catch(() => {});
    void acquire();
    // nach dem Zurückkehren in den Tab neu anfordern
    const onVis = () => document.visibilityState === 'visible' && void acquire();
    document.addEventListener('visibilitychange', onVis);
    return () => {
      cancelled = true;
      document.removeEventListener('visibilitychange', onVis);
      void lock?.release().catch(() => {});
    };
  }, [active]);
}
