import { useState } from 'react';
import { PERIODS, workingDayPeriod } from './domain/calendar.ts';
import { useSpeech } from './language.ts';

const WIDTH = 720;
const HEIGHT = 180;
const BASE = HEIGHT - 22;
const STEP = WIDTH / 24;

/** One bar for each hour of a working day, coloured by the period it is charged in. */
export function DayProfile({ profile }: { readonly profile: readonly number[] }) {
  const { t } = useSpeech();
  const [pointed, setPointed] = useState<number | null>(null);
  const top = Math.max(...profile, 1);

  return (
    <figure>
      <figcaption>
        <h3>{t.profile}</h3>
        <p className="help">{t.profileHelp}</p>
      </figcaption>
      <ul className="legend">
        {PERIODS.map((period) => (
          <li key={period}>
            <span className={`swatch ${period}`} />
            {t[period]}
          </li>
        ))}
      </ul>
      <p className="readout" aria-hidden="true">
        {pointed === null ? '\u00A0' : `${hourName(pointed)} · ${profile[pointed]} Wh · ${t[workingDayPeriod(pointed)]}`}
      </p>
      <svg viewBox={`0 0 ${WIDTH} ${HEIGHT}`} aria-hidden="true" onPointerLeave={() => setPointed(null)}>
        <line x1="0" x2={WIDTH} y1={BASE} y2={BASE} className="axis" />
        {profile.map((wh, hour) => {
          const height = Math.max((wh / top) * (BASE - 6), 1);
          return (
            <g key={hourName(hour)} onPointerEnter={() => setPointed(hour)} className={pointed === hour ? 'pointed' : undefined}>
              <rect x={hour * STEP} y="0" width={STEP} height={HEIGHT} fill="transparent" />
              <path className={workingDayPeriod(hour)} d={bar(hour * STEP + 3, STEP - 6, height)} />
              {hour % 4 === 0 && (
                <text x={hour * STEP + STEP / 2} y={HEIGHT - 6}>
                  {hour}
                </text>
              )}
            </g>
          );
        })}
      </svg>
      <details>
        <summary>{t.asTable}</summary>
        <table>
          <thead>
            <tr>
              <th scope="col">{t.hour}</th>
              <th scope="col">{t.period}</th>
              <th scope="col" className="number">
                {t.average}
              </th>
            </tr>
          </thead>
          <tbody>
            {profile.map((wh, hour) => (
              <tr key={hourName(hour)}>
                <th scope="row">{hourName(hour)}</th>
                <td>{t[workingDayPeriod(hour)]}</td>
                <td className="number">{wh}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </figure>
  );
}

export function hourName(hour: number): string {
  return `${String(hour).padStart(2, '0')}:00`;
}

/** Rounded at the top, flat on the axis. */
function bar(x: number, width: number, height: number): string {
  const r = Math.min(4, height);
  const y = BASE - height;
  return `M${x} ${BASE}V${y + r}q0 ${-r} ${r} ${-r}h${width - 2 * r}q${r} 0 ${r} ${r}V${BASE}z`;
}
