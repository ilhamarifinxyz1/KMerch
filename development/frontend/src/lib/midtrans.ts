declare global {
  interface Window {
    snap?: {
      pay: (
        token: string,
        callbacks?: {
          onSuccess?: (result: unknown) => void;
          onPending?: (result: unknown) => void;
          onError?: (result: unknown) => void;
          onClose?: () => void;
        }
      ) => void;
    };
  }
}

let snapScriptPromise: Promise<void> | null = null;

export function loadMidtransSnap(): Promise<void> {
  if (window.snap) return Promise.resolve();
  if (snapScriptPromise) return snapScriptPromise;

  const snapUrl =
    import.meta.env.VITE_MIDTRANS_SNAP_URL ||
    'https://app.sandbox.midtrans.com/snap/snap.js';
  const clientKey = import.meta.env.VITE_MIDTRANS_CLIENT_KEY || '';

  snapScriptPromise = new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = snapUrl;
    if (clientKey) {
      script.setAttribute('data-client-key', clientKey);
    }
    script.async = true;
    script.onload = () => resolve();
    script.onerror = () => {
      snapScriptPromise = null;
      reject(new Error('Gagal memuat Midtrans Snap.js.'));
    };
    document.body.appendChild(script);
  });

  return snapScriptPromise;
}

export async function openMidtransSnap(
  snapToken: string,
  redirectUrl: string | undefined,
  callbacks: {
    onSuccess?: () => void;
    onPending?: () => void;
    onError?: () => void;
    onClose?: () => void;
  }
) {
  try {
    await loadMidtransSnap();
    if (window.snap) {
      window.snap.pay(snapToken, {
        onSuccess: () => callbacks.onSuccess?.(),
        onPending: () => callbacks.onPending?.(),
        onError: () => callbacks.onError?.(),
        onClose: () => callbacks.onClose?.(),
      });
      return;
    }
  } catch {
    // Fallback to redirect URL if Snap.js fails to load
  }

  if (redirectUrl) {
    window.open(redirectUrl, '_blank', 'noopener,noreferrer');
  }
  callbacks.onPending?.();
}
