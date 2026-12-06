import { useCallback, useEffect, useState } from 'react';
import { WorkoutAlarm, WorkoutSplit } from '../types/workout';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

export function usePWAInstall() {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [isInstalled, setIsInstalled] = useState(false);
  const [isIOS, setIsIOS] = useState(false);

  useEffect(() => {
    const isStandalone =
      window.matchMedia('(display-mode: standalone)').matches ||
      (window.navigator as unknown as { standalone?: boolean }).standalone === true;
    setIsInstalled(isStandalone);

    const ua = window.navigator.userAgent.toLowerCase();
    setIsIOS(/iphone|ipad|ipod/.test(ua));

    const onBeforeInstall = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };
    const onInstalled = () => {
      setIsInstalled(true);
      setDeferredPrompt(null);
    };

    window.addEventListener('beforeinstallprompt', onBeforeInstall);
    window.addEventListener('appinstalled', onInstalled);
    return () => {
      window.removeEventListener('beforeinstallprompt', onBeforeInstall);
      window.removeEventListener('appinstalled', onInstalled);
    };
  }, []);

  const install = async () => {
    if (!deferredPrompt) return false;
    await deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    if (outcome === 'accepted') {
      setIsInstalled(true);
      setDeferredPrompt(null);
      return true;
    }
    return false;
  };

  return {
    isInstallable: !!deferredPrompt,
    isInstalled,
    isIOS,
    install,
  };
}

export function useOnlineStatus() {
  const [isOnline, setIsOnline] = useState(
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );

  useEffect(() => {
    const onOnline = () => setIsOnline(true);
    const onOffline = () => setIsOnline(false);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

  return isOnline;
}

function urlBase64ToUint8Array(base64String: string): Uint8Array<ArrayBuffer> {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
  const rawData = window.atob(base64);
  const buffer = new ArrayBuffer(rawData.length);
  const outputArray = new Uint8Array(buffer);
  for (let i = 0; i < rawData.length; ++i) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  return outputArray;
}

function getOrCreateClientId(): string {
  const key = 'noxform-push-client-id';
  let id = localStorage.getItem(key);
  if (!id) {
    id = `client-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    localStorage.setItem(key, id);
  }
  return id;
}

export function usePushAlarms(alarms: WorkoutAlarm[], splits: WorkoutSplit[]) {
  const [permission, setPermission] = useState<NotificationPermission>(
    typeof Notification !== 'undefined' ? Notification.permission : 'default'
  );
  const [isSubscribed, setIsSubscribed] = useState(false);
  const [isSyncing, setIsSyncing] = useState(false);
  const [pushError, setPushError] = useState<string | null>(null);
  const [pushSupported] = useState(
    () =>
      typeof window !== 'undefined' &&
      'serviceWorker' in navigator &&
      'PushManager' in window &&
      'Notification' in window
  );

  const getRegistration = useCallback(async (): Promise<ServiceWorkerRegistration | null> => {
    if (!('serviceWorker' in navigator)) return null;
    try {
      const existing = await navigator.serviceWorker.getRegistration();
      if (existing) return existing;
      return await navigator.serviceWorker.register('/push-sw.js', { scope: '/' });
    } catch {
      return null;
    }
  }, []);

  const syncWithServer = useCallback(
    async (sub: PushSubscription | null) => {
      try {
        setIsSyncing(true);
        const clientId = getOrCreateClientId();
        const payloadAlarms = alarms.map((a) => ({
          ...a,
          splitName: splits.find((s) => s.id === a.splitId)?.name || '',
        }));
        await fetch('/api/alarms/sync', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            clientId,
            subscription: sub ? sub.toJSON() : null,
            timezoneOffsetMin: new Date().getTimezoneOffset(),
            alarms: payloadAlarms,
          }),
        });
      } catch {
        // Offline or transient failure
      } finally {
        setIsSyncing(false);
      }
    },
    [alarms, splits]
  );

  // Check existing subscription on mount and sync whenever alarms change
  useEffect(() => {
    if (!pushSupported) return;
    let active = true;
    (async () => {
      const reg = await getRegistration();
      if (!reg || !active) return;
      const sub = await reg.pushManager.getSubscription();
      if (!active) return;
      setIsSubscribed(!!sub);
      if (sub) {
        await syncWithServer(sub);
      }
    })();
    return () => {
      active = false;
    };
  }, [pushSupported, getRegistration, syncWithServer]);

  const enableBackgroundPush = async (): Promise<boolean> => {
    setPushError(null);
    if (!pushSupported) {
      setPushError('Background push notifications are not supported in this browser.');
      return false;
    }

    try {
      const perm = await Notification.requestPermission();
      setPermission(perm);
      if (perm !== 'granted') {
        setPushError('Notification permission was denied. Enable notifications in browser settings.');
        return false;
      }

      const reg = await getRegistration();
      if (!reg) {
        setPushError('Service worker registration failed in this environment.');
        return false;
      }

      let sub = await reg.pushManager.getSubscription();
      if (!sub) {
        const res = await fetch('/api/push/vapid-public-key');
        const { publicKey } = (await res.json()) as { publicKey: string };
        sub = await reg.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: urlBase64ToUint8Array(publicKey),
        });
      }

      setIsSubscribed(true);
      await syncWithServer(sub);
      return true;
    } catch (err: unknown) {
      const msg =
        err instanceof Error
          ? err.message
          : 'Could not enable background push notifications (embedded iframes may restrict Push API—open in a standalone tab or install as PWA).';
      setPushError(msg);
      return false;
    }
  };

  const disableBackgroundPush = async () => {
    setPushError(null);
    const reg = await getRegistration();
    const sub = await reg?.pushManager.getSubscription();
    if (sub) {
      await sub.unsubscribe();
    }
    setIsSubscribed(false);
    await syncWithServer(null);
  };

  const sendTestPush = async (soundId: string): Promise<{ ok: boolean; error?: string }> => {
    const reg = await getRegistration();
    const sub = await reg?.pushManager.getSubscription();
    if (!sub) {
      return { ok: false, error: 'Enable Background Notifications first.' };
    }
    const res = await fetch('/api/alarms/test-push', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        subscription: sub.toJSON(),
        title: 'NoxForm Workout Alarm Test',
        body: 'Closed-app push delivery is active. Tap to open and play your alarm sound.',
        alarmId: 'test-push',
        soundId,
      }),
    });
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      return { ok: false, error: data.error || 'Failed to dispatch test push.' };
    }
    return { ok: true };
  };

  return {
    pushSupported,
    permission,
    isSubscribed,
    isSyncing,
    pushError,
    enableBackgroundPush,
    disableBackgroundPush,
    sendTestPush,
  };
}
