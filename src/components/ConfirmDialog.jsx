import { useEffect, useRef } from 'react'

export default function ConfirmDialog({ title, children, confirmLabel, onConfirm, onCancel }) {
  const dialog = useRef(null)

  useEffect(() => {
    const element = dialog.current
    element.showModal()
    return () => element.close()
  }, [])

  return (
    <dialog
      ref={dialog}
      aria-labelledby="dialog-title"
      onCancel={(event) => {
        event.preventDefault()
        onCancel()
      }}
      className="bg-panel text-ink m-auto w-[min(26rem,calc(100%-2.5rem))] rounded-lg p-6 backdrop:bg-black/50"
    >
      <h2 id="dialog-title" className="font-heading text-2xl">
        {title}
      </h2>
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
    </dialog>
  )
}
