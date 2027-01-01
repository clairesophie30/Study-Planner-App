const UPCOMING = ['Past sessions', 'Settings']

export default function HomeScreen({ onCreate }) {
  return (
    <>
      <h1 className="font-heading text-4xl">Ready to study?</h1>
      <p className="text-muted mt-3 mb-8 text-lg">
        Turn your goal into a plan you can finish today.
      </p>

      <div className="space-y-3">
        <button
          type="button"
          onClick={onCreate}
          className="bg-forest hover:bg-forest-dark w-full rounded-md px-4 py-4 text-left font-medium text-white"
        >
          Create study session
        </button>

        {UPCOMING.map((name) => (
          <button
            key={name}
            type="button"
            disabled
            className="bg-stone text-muted flex w-full items-center justify-between rounded-md px-4 py-4 text-left"
          >
            <span>{name}</span> <span className="text-sm">Coming soon</span>
          </button>
        ))}
      </div>
    </>
  )
}
