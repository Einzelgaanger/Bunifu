import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Capacitor } from '@capacitor/core';
import { NATIVE_AUTH_SCHEME } from '@/lib/appOrigin';

/**
 * Handles native-only lifecycle: hardware back button and deep-link OAuth callbacks.
 */
export function NativeAppHandler() {
  const navigate = useNavigate();

  useEffect(() => {
    if (!Capacitor.isNativePlatform()) return;

    let backListener: { remove: () => void } | undefined;
    let urlListener: { remove: () => void } | undefined;
    let browserFinishedListener: { remove: () => void } | undefined;

    const setup = async () => {
      try {
        const { App } = await import('@capacitor/app');

        backListener = await App.addListener('backButton', ({ canGoBack }) => {
          if (canGoBack) {
            window.history.back();
          } else {
            App.minimizeApp();
          }
        });

        urlListener = await App.addListener('appUrlOpen', (event) => {
          const url = event.url;
          if (!url.startsWith(`${NATIVE_AUTH_SCHEME}://`)) return;

          const path = url.replace(`${NATIVE_AUTH_SCHEME}://`, '/');
          navigate(path);
        });
      } catch (err) {
        console.warn('Native app listeners failed', err);
      }

      try {
        const { Browser } = await import('@capacitor/browser');
        browserFinishedListener = await Browser.addListener('browserFinished', () => {
          // User closed OAuth browser without completing — no action needed.
        });
      } catch {
        // Browser plugin optional
      }
    };

    void setup();

    return () => {
      backListener?.remove();
      urlListener?.remove();
      browserFinishedListener?.remove();
    };
  }, [navigate]);

  return null;
}
