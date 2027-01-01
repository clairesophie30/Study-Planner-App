import Dialog from './Dialog.jsx'

export default function ConfirmDialog({ title, children, confirmLabel, onConfirm, onCancel }) {
  return (
    <Dialog title={title} onCancel={onCancel}>
      <p className="mt-3">{children}</p>
      <div className="mt-6 flex flex-wrap gap-3">
        <button
          type="button"
          onClick={onConfirm}
          className="bg-alert rounded-md px-5 py-3 font-medium text-white"
        >
          {confirmLabel}
        </button>
        <button
          type="button"
          autoFocus
          onClick={onCancel}
          className="border-forest text-forest hover:bg-sage rounded-md border px-5 py-3 font-medium"
        >
          Cancel
        </button>
      </div>
    </Dialog>
  )
}
