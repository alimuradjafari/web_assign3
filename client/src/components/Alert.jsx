export default function Alert({ type = 'info', message, onDismiss }) {
  if (!message) return null;
  const role = type === 'error' ? 'alert' : 'status';

  return (
    <div className={`alert alert-${type}`} role={role}>
      <span>{message}</span>
      {onDismiss && (
        <button
          type="button"
          className="btn btn-ghost btn-sm"
          onClick={onDismiss}
          aria-label="Dismiss notification"
        >
          ×
        </button>
      )}
    </div>
  );
}
