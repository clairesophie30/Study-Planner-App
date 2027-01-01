export default function Header({ onHome }) {
  return (
    <header className="border-stone border-b">
      <div className="mx-auto max-w-5xl px-5 py-3">
        <button
          type="button"
          onClick={onHome}
          aria-label="Study Planner, go to home"
          className="font-heading text-forest rounded py-1 text-lg"
        >
          Study Planner
        </button>
      </div>
    </header>
  )
}
