import { useEffect, useState } from "react";
import { Wifi, WifiOff, RefreshCw, X } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function ServiceWorkerManager() {
  const [isOffline, setIsOffline] = useState(!navigator.onLine);
  const [showUpdateBanner, setShowUpdateBanner] = useState(false);
  const [waitingWorker, setWaitingWorker] = useState(null);

  useEffect(() => {
    if ('serviceWorker' in navigator) {
      // Register service worker
      navigator.serviceWorker
        .register('/sw.js')
        .then(registration => {
          console.log('Service Worker registered:', registration);

          // Check for updates periodically
          setInterval(() => {
            registration.update();
          }, 60000); // Check every minute

          // Handle waiting service worker (update available)
          if (registration.waiting) {
            setWaitingWorker(registration.waiting);
            setShowUpdateBanner(true);
          }

          registration.addEventListener('updatefound', () => {
            const newWorker = registration.installing;
            if (newWorker) {
              newWorker.addEventListener('statechange', () => {
                if (newWorker.state === 'installed' && navigator.serviceWorker.controller) {
                  setWaitingWorker(newWorker);
                  setShowUpdateBanner(true);
                }
              });
            }
          });
        })
        .catch(error => {
          console.log('Service Worker registration failed:', error);
        });

      // Listen for updates
      navigator.serviceWorker.addEventListener('controllerchange', () => {
        window.location.reload();
      });
    }

    // Handle online/offline status
    const handleOnline = () => {
      console.log('App is online');
      setIsOffline(false);
      document.body.classList.remove('offline');
    };

    const handleOffline = () => {
      console.log('App is offline');
      setIsOffline(true);
      document.body.classList.add('offline');
    };

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  const handleUpdate = () => {
    if (waitingWorker) {
      waitingWorker.postMessage({ type: 'SKIP_WAITING' });
    }
  };

  return (
    <>
      {/* Offline Indicator */}
      {isOffline && (
        <div className="fixed top-0 left-0 right-0 z-[100] bg-gradient-to-r from-amber-500 to-orange-500 text-white py-2 px-4 flex items-center justify-center gap-2 text-sm shadow-lg animate-in slide-in-from-top duration-300">
          <WifiOff className="w-4 h-4" />
          <span className="font-medium">You're offline - Some features may be limited</span>
        </div>
      )}

      {/* Online Restored Indicator */}
      {!isOffline && (
        <div 
          id="online-indicator" 
          className="fixed top-0 left-0 right-0 z-[100] bg-gradient-to-r from-emerald-500 to-teal-500 text-white py-2 px-4 items-center justify-center gap-2 text-sm shadow-lg hidden"
        >
          <Wifi className="w-4 h-4" />
          <span className="font-medium">Back online!</span>
        </div>
      )}

      {/* Update Available Banner */}
      {showUpdateBanner && (
        <div className="fixed bottom-20 left-4 right-4 md:left-auto md:right-4 md:w-96 z-[100] animate-in slide-in-from-bottom-5 duration-300">
          <div className="bg-gradient-to-r from-blue-600 to-indigo-600 rounded-xl shadow-2xl p-4 text-white">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 bg-white/20 rounded-full flex items-center justify-center flex-shrink-0">
                <RefreshCw className="w-5 h-5" />
              </div>
              <div className="flex-1">
                <h4 className="font-bold text-sm mb-1">Update Available</h4>
                <p className="text-xs text-blue-100 mb-3">
                  A new version of the app is ready. Refresh to get the latest features.
                </p>
                <div className="flex gap-2">
                  <Button 
                    size="sm" 
                    className="bg-white text-blue-700 hover:bg-blue-50 h-8 text-xs"
                    onClick={handleUpdate}
                  >
                    <RefreshCw className="w-3 h-3 mr-1" />
                    Update Now
                  </Button>
                  <Button 
                    size="sm" 
                    variant="ghost" 
                    className="text-white hover:bg-white/20 h-8 text-xs"
                    onClick={() => setShowUpdateBanner(false)}
                  >
                    Later
                  </Button>
                </div>
              </div>
              <button 
                onClick={() => setShowUpdateBanner(false)}
                className="text-white/70 hover:text-white p-1"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}