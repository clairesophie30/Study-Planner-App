import { useState } from 'react'

const TIME_OPTIONS = [30, 60, 90, 120]
const MIN_MINUTES = 15
const MAX_MINUTES = 240

const fieldClass =
  'mt-2 w-full rounded-md border border-line bg-panel px-3 py-3 text-ink'

export default function NewPlanScreen() {
  const [subject, setSubject] = useState('')
  const [minutes, setMinutes] = useState('60')
  const [goal, setGoal] = useState('')

  return (
    <>
      <h1 className="font-heading mb-8 text-3xl">What are you studying?</h1>

      <form className="space-y-6" onSubmit={(event) => event.preventDefault()}>
        <div>
          <label htmlFor="subject" className="font-medium">
            Subject
          </label>
          <input
            id="subject"
            value={subject}
            onChange={(event) => setSubject(event.target.value)}
            placeholder="Biology"
            maxLength={80}
            className={fieldClass}
          />
        </div>

        <fieldset>
          <legend className="font-medium">Time for this session</legend>
          <div className="mt-2 grid grid-cols-4 gap-2">
            {TIME_OPTIONS.map((option) => {
              const selected = Number(minutes) === option
              return (
                <button
                  key={option}
                  type="button"
                  aria-pressed={selected}
                  aria-label={`${option} minutes`}
                  onClick={() => setMinutes(String(option))}
                  className={`border-forest rounded-md border py-3 ${
                    selected ? 'bg-forest text-white' : 'text-forest hover:bg-sage'
                  }`}
                >
                  {option}
                </button>
              )
            })}
          </div>
          <label htmlFor="minutes" className="text-muted mt-3 block text-sm">
            Or enter your own, from {MIN_MINUTES} to {MAX_MINUTES} minutes
          </label>
          <input
            id="minutes"
            type="number"
            inputMode="numeric"
            min={MIN_MINUTES}
            max={MAX_MINUTES}
            value={minutes}
            onChange={(event) => setMinutes(event.target.value)}
            className={fieldClass}
          />
        </fieldset>

        <div>
          <label htmlFor="goal" className="font-medium">
            Goal
          </label>
          <textarea
            id="goal"
            rows={2}
            value={goal}
            onChange={(event) => setGoal(event.target.value)}
            placeholder="Pass Friday’s cell quiz"
            maxLength={300}
            className={fieldClass}
          />
        </div>

        <div>
          <button
            type="submit"
            disabled
            aria-describedby="generate-note"
            className="bg-stone text-muted w-full rounded-md py-4 font-medium"
          >
            Generate plan
          </button>
          <p id="generate-note" className="text-muted mt-2 text-center text-sm">
            Plan generation is coming in the next update.
          </p>
        </div>
      </form>
    </>
  )
}
