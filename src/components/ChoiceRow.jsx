export default function ChoiceRow({ legend, name, options, value, onChange }) {
  return (
    <fieldset>
      <legend className="font-medium">{legend}</legend>
      <div className="mt-2 grid grid-cols-3 gap-2">
        {options.map((option) => (
          <label
            key={option}
            className="border-forest text-forest has-checked:bg-forest has-focus-visible:outline-forest hover:bg-sage cursor-pointer rounded-md border py-3 text-center capitalize has-checked:text-white has-focus-visible:outline-3 has-focus-visible:outline-offset-2"
          >
            <input
              type="radio"
              name={name}
              value={option}
              checked={value === option}
              onChange={() => onChange(option)}
              className="sr-only"
            />
            {option}
          </label>
        ))}
      </div>
    </fieldset>
  )
}
