export default function ErrorBanner({ message, onRetry }) {
  if (!message) return null;

  return (
    <div
      className="rounded-lg border-2 border-red-400 bg-red-50 px-4 py-3 text-sm font-medium text-red-800"
      role="alert"
    >
      <p className="font-semibold text-red-900">Error</p>
      <p className="mt-1">{message}</p>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="mt-3 font-semibold text-red-900 underline hover:no-underline"
        >
          Try again
        </button>
      )}
    </div>
  );
}
