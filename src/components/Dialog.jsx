import { useEffect, useRef } from 'react'

export default function Dialog({ title, onCancel, children }) {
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
      className="bg-panel text-ink m-auto w-[min(28rem,calc(100%-2.5rem))] rounded-lg p-6 backdrop:bg-black/50"
    >
      <h2 id="dialog-title" className="font-heading text-2xl">
        {title}
      </h2>
      {children}
    </dialog>
  )
}
