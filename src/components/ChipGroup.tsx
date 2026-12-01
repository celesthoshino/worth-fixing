export interface ChipOption<T extends string> {
  value: T | null;
  label: string;
  hint?: string;
}

interface ChipGroupProps<T extends string> {
  label: string;
  options: ReadonlyArray<ChipOption<T>>;
  value: T | null;
  onChange: (value: T | null) => void;
}

/** Single-choice toggle chips. `null` is a real option ("Not sure"). */
export function ChipGroup<T extends string>({ label, options, value, onChange }: ChipGroupProps<T>) {
  return (
    <div className="chips" role="group" aria-label={label}>
      {options.map((option) => {
        const selected = option.value === value;
        return (
          <button
            key={option.value ?? 'none'}
            type="button"
            className="chip"
            aria-pressed={selected}
            title={option.hint}
            onClick={() => onChange(option.value)}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
}
