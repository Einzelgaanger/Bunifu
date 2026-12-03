import { useEffect, useState } from 'react';
import { Capacitor } from '@capacitor/core';
import { WifiOff } from 'lucide-react';

export function NetworkStatusBanner() {
  const [offline, setOffline] = useState(false);

  useEffect(() => {
    if (!Capacitor.isNativePlatform()) {
      const handleOnline = () => setOffline(false);
      const handleOffline = () => setOffline(true);
      setOffline(!navigator.onLine);
      window.addEventListener('online', handleOnline);
      window.addEventListener('offline', handleOffline);
      return () => {
        window.removeEventListener('online', handleOnline);
        window.removeEventListener('offline', handleOffline);
      };
    }

    let listener: { remove: () => void } | undefined;

    const setup = async () => {
      try {
        const { Network } = await import('@capacitor/network');
        const status = await Network.getStatus();
        setOffline(!status.connected);

        listener = await Network.addListener('networkStatusChange', (s) => {
          setOffline(!s.connected);
        });
      } catch {
        setOffline(!navigator.onLine);
      }
    };

    void setup();
    return () => listener?.remove();
  }, []);

  if (!offline) return null;

  return (
    <div className="fixed top-0 left-0 right-0 z-[100] bg-destructive text-destructive-foreground px-4 py-2 text-center text-sm flex items-center justify-center gap-2 safe-area-padding">
      <WifiOff className="h-4 w-4" />
      You are offline. Some features may be unavailable.
    </div>
  );
}
