import { useState, useCallback, useRef } from 'react';

let toastId = 0;

export function useToast() {
  const [toasts, setToasts] = useState([]);
  const timersRef = useRef(new Map());

  const dismiss = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
    const timer = timersRef.current.get(id);
    if (timer) {
      clearTimeout(timer);
      timersRef.current.delete(id);
    }
  }, []);

  const showToast = useCallback(
    ({ message, type = 'info', duration = 5000, persist = false }) => {
      const id = ++toastId;
      setToasts((prev) => [...prev.slice(-4), { id, message, type }]);

      if (!persist && duration > 0) {
        const timer = setTimeout(() => dismiss(id), duration);
        timersRef.current.set(id, timer);
      }

      return id;
    },
    [dismiss]
  );

  const showInfo = useCallback(
    (message, opts = {}) => showToast({ message, type: 'info', ...opts }),
    [showToast]
  );

  const showSuccess = useCallback(
    (message, opts = {}) => showToast({ message, type: 'success', duration: 4000, ...opts }),
    [showToast]
  );

  const showError = useCallback(
    (message, opts = {}) =>
      showToast({ message, type: 'error', duration: 8000, persist: true, ...opts }),
    [showToast]
  );

  const clearAll = useCallback(() => {
    timersRef.current.forEach((t) => clearTimeout(t));
    timersRef.current.clear();
    setToasts([]);
  }, []);

  return {
    toasts,
    showToast,
    showInfo,
    showSuccess,
    showError,
    dismiss,
    clearAll,
  };
}
