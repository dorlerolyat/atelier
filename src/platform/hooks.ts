import { useEffect, useState } from 'react';
import { useRegisterSW } from 'virtual:pwa-register/react';
import { getStorageUsage, requestPersistentStorage, type PersistState, type StorageUsage } from './storage';

/** Tracks the browser's online/offline state. */
export function useOnline(): boolean {
  const [online, setOnline] = useState(() => navigator.onLine);
  useEffect(() => {
    const on = () => setOnline(true);
    const off = () => setOnline(false);
    window.addEventListener('online', on);
    window.addEventListener('offline', off);
    return () => {
      window.removeEventListener('online', on);
      window.removeEventListener('offline', off);
    };
  }, []);
  return online;
}

/** Service worker lifecycle: offline-ready + pending update. */
export function useServiceWorker() {
  const {
    offlineReady: [offlineReady],
    needRefresh: [needRefresh, setNeedRefresh],
    updateServiceWorker,
  } = useRegisterSW({ immediate: true });

  // A controlling service worker from a previous visit also means we're offline-ready.
  const [controlled] = useState(() => !!navigator.serviceWorker?.controller);

  return {
    offlineReady: offlineReady || controlled,
    needRefresh,
    applyUpdate: () => updateServiceWorker(true),
    dismissUpdate: () => setNeedRefresh(false),
  };
}

/** Requests persistent storage once on mount and reports usage. */
export function useStorageStatus() {
  const [persist, setPersist] = useState<PersistState | null>(null);
  const [usage, setUsage] = useState<StorageUsage | null>(null);
  useEffect(() => {
    void requestPersistentStorage().then(setPersist);
    void getStorageUsage().then(setUsage);
  }, []);
  return { persist, usage };
}
