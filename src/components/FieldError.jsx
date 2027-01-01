export default function FieldError({ id, message }) {
  if (!message) return null
  return (
    <p id={id} className="text-alert mt-2 text-sm">
      {message}
    </p>
  )
}
