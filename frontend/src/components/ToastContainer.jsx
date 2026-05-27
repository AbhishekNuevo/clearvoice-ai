const STYLES = {
  info: 'border-slate-200 bg-white text-slate-800 shadow-lg',
  success: 'border-emerald-200 bg-emerald-50 text-emerald-900',
  error: 'border-red-300 bg-red-50 text-red-800',
};

const ICONS = {
  info: 'ℹ️',
  success: '✓',
  error: '!',
};

export default function ToastContainer({ toasts, onDismiss }) {
  if (!toasts.length) return null;

  return (
    <div
      className="fixed bottom-4 left-4 right-4 z-50 flex flex-col gap-2 sm:left-auto sm:right-4 sm:max-w-sm"
      role="region"
      aria-label="Notifications"
      aria-live="polite"
    >
      {toasts.map((toast) => (
        <div
          key={toast.id}
          className={`flex items-start gap-3 rounded-xl border px-4 py-3 text-sm font-medium animate-in slide-in-from-bottom-2 ${STYLES[toast.type] || STYLES.info}`}
          role={toast.type === 'error' ? 'alert' : 'status'}
        >
          <span
            className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-xs font-bold ${
              toast.type === 'error'
                ? 'bg-red-600 text-white'
                : toast.type === 'success'
                  ? 'bg-emerald-600 text-white'
                  : 'bg-indigo-100 text-indigo-700'
            }`}
            aria-hidden
          >
            {toast.type === 'error' ? '!' : toast.type === 'success' ? '✓' : '…'}
          </span>
          <p className="flex-1 leading-snug">{toast.message}</p>
          <button
            type="button"
            onClick={() => onDismiss(toast.id)}
            className={`shrink-0 rounded p-1 text-xs hover:opacity-70 ${
              toast.type === 'error' ? 'text-red-700' : 'text-slate-500'
            }`}
            aria-label="Dismiss"
          >
            ✕
          </button>
        </div>
      ))}
    </div>
  );
}
