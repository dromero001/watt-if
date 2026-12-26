import { useId, useState } from 'react';
import { parseDecimal, showDecimal } from './domain/amounts.ts';
import { useSpeech } from './language.ts';

interface Props {
  readonly label: string;
  /** A whole number: 0,15 with 6 decimals is 150000. */
  readonly value: number;
  readonly decimals: number;
  readonly onChange: (value: number) => void;
}

/** Keeps what the person is typing, right or wrong, and passes on only what is a number. */
export function NumberField({ label, value, decimals, onChange }: Props) {
  const { t, comma } = useSpeech();
  const id = useId();
  const [draft, setDraft] = useState<string | null>(null);
  const text = draft ?? showDecimal(value, decimals, comma);
  const wrong = parseDecimal(text, decimals) === null;

  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      <input
        id={id}
        inputMode="decimal"
        autoComplete="off"
        value={text}
        aria-invalid={wrong}
        aria-describedby={wrong ? `${id}-wrong` : undefined}
        onChange={(event) => {
          setDraft(event.target.value);
          const parsed = parseDecimal(event.target.value, decimals);
          if (parsed !== null) onChange(parsed);
        }}
        onBlur={() => {
          if (!wrong) setDraft(null);
        }}
      />
      {wrong && (
        <p className="wrong" id={`${id}-wrong`}>
          {t.invalidNumber}
        </p>
      )}
    </div>
  );
}
