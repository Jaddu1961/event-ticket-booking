import Modal from "./Modal";

/**
 * Yes/no question for destructive actions. Focus starts on the safe choice.
 * The parent owns `busy` and `error` so it can run the actual request.
 */
export default function ConfirmDialog({
  title,
  message,
  confirmLabel,
  cancelLabel = "Cancel",
  busy = false,
  error = "",
  onConfirm,
  onCancel,
}) {
  return (
    <Modal labelledBy="confirm-title" onClose={busy ? () => {} : onCancel}>
      <div className="space-y-6">
        <div className="space-y-2">
          <h2 id="confirm-title" className="font-display text-3xl font-bold leading-tight">
            {title}
          </h2>
          <p className="text-muted">{message}</p>
        </div>

        {error && (
          <p role="alert" className="rounded-lg bg-danger/10 px-4 py-3 text-sm font-medium text-danger">
            {error}
          </p>
        )}

        <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
          <button
            type="button"
            data-autofocus
            disabled={busy}
            onClick={onCancel}
            className="rounded-full border border-line px-6 py-3 font-semibold hover:border-ink disabled:opacity-50"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={onConfirm}
            className="rounded-full bg-danger px-6 py-3 font-semibold text-white transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {busy ? "Working…" : confirmLabel}
          </button>
        </div>
      </div>
    </Modal>
  );
}
