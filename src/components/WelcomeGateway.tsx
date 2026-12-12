import React, { useEffect, useState } from 'react';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

interface WelcomeGatewayProps {
  onContinueToWeb: () => void;
}

export const WelcomeGateway: React.FC<WelcomeGatewayProps> = ({ onContinueToWeb }) => {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [isInstalled, setIsInstalled] = useState(false);
  const [showGuideModal, setShowGuideModal] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  const ua = typeof navigator !== 'undefined' ? navigator.userAgent : '';
  const isIOS = /iPhone|iPad|iPod/i.test(ua);
  const isInAppBrowser = /FBAN|FBAV|Instagram|WhatsApp|Line|wv/i.test(ua);

  useEffect(() => {
    const checkStandalone = () => {
      const standalone =
        window.matchMedia('(display-mode: standalone)').matches ||
        (window.navigator as unknown as { standalone?: boolean }).standalone === true;
      setIsInstalled(standalone);
    };

    checkStandalone();

    const handleBeforeInstallPrompt = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };

    const handleAppInstalled = () => {
      setIsInstalled(true);
      setDeferredPrompt(null);
      setShowGuideModal(false);
      setStatusMessage('EBLITE App successfully installed!');
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    window.addEventListener('appinstalled', handleAppInstalled);
    window.matchMedia('(display-mode: standalone)').addEventListener('change', checkStandalone);

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
      window.removeEventListener('appinstalled', handleAppInstalled);
    };
  }, []);

  const handleInstallClick = async () => {
    setStatusMessage(null);

    if (deferredPrompt) {
      try {
        await deferredPrompt.prompt();
        const choice = await deferredPrompt.userChoice;
        if (choice.outcome === 'accepted') {
          setStatusMessage('Installing EBLITE App...');
        } else {
          setStatusMessage('You can install anytime or tap Continue to Web.');
        }
        setDeferredPrompt(null);
        return;
      } catch {
        setShowGuideModal(true);
        return;
      }
    }

    setShowGuideModal(true);
  };

  return (
    <div className="min-h-screen bg-[#07142C] text-white flex items-center justify-center px-4 py-8 relative overflow-hidden">
      {/* Subtle modern glow accents */}
      <div className="pointer-events-none absolute -top-24 -left-24 h-72 w-72 rounded-full bg-[#0A6BFF]/20 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-24 -right-24 h-72 w-72 rounded-full bg-cyan-400/10 blur-3xl" />

      <div className="w-full max-w-md rounded-3xl border border-white/10 bg-[#0B1F44]/90 backdrop-blur-xl p-6 sm:p-8 shadow-2xl relative z-10">
        {/* Badge */}
        <div className="inline-flex items-center gap-2 rounded-full border border-[#0A6BFF]/40 bg-[#0A6BFF]/15 px-3.5 py-1 text-xs font-medium text-blue-200 mb-5">
          <span className="h-2 w-2 rounded-full bg-emerald-400" />
          EE × BMET Joint Society · UAJK
        </div>

        {/* Brand Header */}
        <div className="space-y-2 mb-7">
          <h1 className="text-3xl font-bold tracking-tight text-white">
            EBLITE <span className="text-[#388BFF]">Portal</span>
          </h1>
          <p className="text-sm leading-relaxed text-slate-300">
            Smart society hub for events, digital QR entry passes, leadership, and official updates.
          </p>
        </div>

        {/* Action Buttons */}
        <div className="space-y-3">
          {!isInstalled && (
            <button
              type="button"
              onClick={handleInstallClick}
              className="w-full rounded-2xl bg-[#0A6BFF] hover:bg-[#1976FF] active:scale-[0.99] transition-all px-5 py-3.5 text-sm font-semibold text-white shadow-lg shadow-[#0A6BFF]/30 flex items-center justify-center gap-2.5 cursor-pointer"
            >
              <span>📲</span>
              <span>Install the App</span>
            </button>
          )}

          <button
            type="button"
            onClick={onContinueToWeb}
            className="w-full rounded-2xl border border-white/15 bg-white/5 hover:bg-white/10 active:scale-[0.99] transition-all px-5 py-3.5 text-sm font-semibold text-white flex items-center justify-center gap-2 cursor-pointer"
          >
            <span>Continue to Web</span>
            <span>→</span>
          </button>
        </div>

        {statusMessage && (
          <p className="mt-4 text-center text-xs text-blue-200 bg-white/5 border border-white/10 rounded-xl py-2 px-3">
            {statusMessage}
          </p>
        )}

        {/* Quick Footer Note */}
        <div className="mt-7 pt-5 border-t border-white/10 flex items-center justify-between text-[11px] text-slate-400">
          <span>Works on Android & iPhone</span>
          <span>Sign In / Sign Up Next</span>
        </div>
      </div>

      {/* Fallback Guide Modal when browser doesn't trigger auto-prompt */}
      {showGuideModal && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-end sm:items-center justify-center p-4">
          <div className="w-full max-w-sm rounded-3xl border border-white/15 bg-[#0B1F44] p-6 text-white shadow-2xl">
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-base font-bold">Install EBLITE on Your Device</h2>
              <button
                type="button"
                onClick={() => setShowGuideModal(false)}
                className="text-slate-400 hover:text-white text-sm px-2 py-1"
              >
                ✕
              </button>
            </div>

            {isInAppBrowser ? (
              <div className="space-y-2.5 text-xs text-slate-200 leading-relaxed">
                <p className="text-amber-300 font-medium">
                  Opened inside an in-app browser:
                </p>
                <p>1. Tap the <strong>3 dots (⋮)</strong> at the top corner.</p>
                <p>2. Select <strong>Open in Chrome</strong> (or <strong>Open in Browser</strong>).</p>
                <p>3. Tap <strong>Install the App</strong> again for instant install.</p>
              </div>
            ) : isIOS ? (
              <div className="space-y-2.5 text-xs text-slate-200 leading-relaxed">
                <p className="text-blue-300 font-medium">On iPhone / iPad (Safari):</p>
                <p>1. Tap the <strong>Share</strong> icon (⬆️) at the bottom bar.</p>
                <p>2. Scroll down and tap <strong>Add to Home Screen</strong>.</p>
                <p>3. Tap <strong>Add</strong> in the top-right corner.</p>
              </div>
            ) : (
              <div className="space-y-2.5 text-xs text-slate-200 leading-relaxed">
                <p className="text-blue-300 font-medium">On Android / Browser:</p>
                <p>1. Tap the <strong>3 dots (⋮)</strong> in the browser menu.</p>
                <p>2. Tap <strong>Install app</strong> or <strong>Add to Home screen</strong>.</p>
                <p>3. Confirm to add EBLITE to your home screen.</p>
              </div>
            )}

            <div className="mt-5 flex gap-2.5">
              <button
                type="button"
                onClick={() => setShowGuideModal(false)}
                className="flex-1 rounded-xl border border-white/15 py-2.5 text-xs font-medium text-slate-200 hover:bg-white/5"
              >
                Close
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowGuideModal(false);
                  onContinueToWeb();
                }}
                className="flex-1 rounded-xl bg-[#0A6BFF] py-2.5 text-xs font-semibold text-white hover:bg-[#1976FF]"
              >
                Continue to Web
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};