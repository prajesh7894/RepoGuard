import { useState, useEffect } from 'react';
import { X, CheckCircle2, AlertCircle, Info } from 'lucide-react';

export interface Toast {
  id: string;
  title: string;
  message?: string;
  type: 'success' | 'error' | 'info';
}

export default function ToastContainer() {
  const [toasts, setToasts] = useState<Toast[]>([]);

  useEffect(() => {
    const pushToast = (toastData: Omit<Toast, 'id'>) => {
      const id = Math.random().toString(36).substring(7);
      setToasts((prev) => [...prev.slice(-3), { ...toastData, id }]);
      setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 4500);
    };

    const handleAddToast = (e: CustomEvent<Toast>) => {
      pushToast(e.detail);
    };

    const handleScanUpdate = (e: CustomEvent) => {
      const { type, critical, high } = e.detail;
      if (type === 'SCAN_COMPLETED') {
        let toastType: 'success' | 'error' | 'info' = 'success';
        let title = 'Scan Completed';
        let message = 'Scan finished cleanly with 0 critical findings.';

        if (critical > 0) {
          toastType = 'error';
          title = 'Critical Vulnerabilities Found';
          message = `Found ${critical} critical and ${high} high severity vulnerabilities.`;
        } else if (high > 0) {
          toastType = 'info';
          title = 'Scan Finished with Risks';
          message = `Found ${high} high severity findings.`;
        }

        pushToast({ type: toastType, title, message });
      }
    };

    window.addEventListener('add_toast' as any, handleAddToast as any);
    window.addEventListener('scan_update' as any, handleScanUpdate as any);

    return () => {
      window.removeEventListener('add_toast' as any, handleAddToast as any);
      window.removeEventListener('scan_update' as any, handleScanUpdate as any);
    };
  }, []);

  const removeToast = (id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  };

  return (
    <div className="fixed bottom-20 md:bottom-5 right-3 sm:right-5 z-[120] flex flex-col gap-3 pointer-events-none max-w-[calc(100vw-24px)] sm:max-w-[calc(100vw-40px)]">
      {toasts.map((toast) => (
        <div
          key={toast.id}
          className={`pointer-events-auto flex items-start gap-3 w-80 max-w-full p-4 rounded-xl shadow-[0_12px_40px_rgba(0,0,0,0.55)] border bg-[#0f172a]/95 backdrop-blur-md animate-view-in ${
            toast.type === 'success'
              ? 'border-emerald-500/40 text-emerald-300'
              : toast.type === 'error'
                ? 'border-red-500/40 text-red-300'
                : 'border-primary/40 text-blue-200'
          }`}
        >
          <div className="shrink-0 mt-0.5">
            {toast.type === 'success' && <div className="p-1 rounded-full bg-emerald-500/20"><CheckCircle2 size={18} className="text-emerald-400" /></div>}
            {toast.type === 'error' && <div className="p-1 rounded-full bg-red-500/20"><AlertCircle size={18} className="text-red-400" /></div>}
            {toast.type === 'info' && <div className="p-1 rounded-full bg-primary/20"><Info size={18} className="text-primary" /></div>}
          </div>

          <div className="flex-1 min-w-0">
            <h4 className="font-bold text-sm tracking-tight text-white">{toast.title}</h4>
            {toast.message && <p className="text-xs mt-1 text-slate-300 leading-relaxed">{toast.message}</p>}
          </div>

          <button
            onClick={() => removeToast(toast.id)}
            className="shrink-0 text-slate-400 hover:text-white transition-colors cursor-pointer p-1 -m-1"
            aria-label="Dismiss notification"
          >
            <X size={16} />
          </button>
        </div>
      ))}
    </div>
  );
}
