import type { Bill, Offer, Outcome } from './domain/bill.ts';
import { useSpeech } from './language.ts';

export interface Row {
  readonly offer: Offer;
  readonly now: Outcome;
  readonly moved: Outcome;
}

interface Props {
  readonly rows: readonly Row[];
  readonly moving: boolean;
  readonly download: 'idle' | 'busy' | 'failed';
  readonly onDownload: () => void;
}

export function Results({ rows, moving, download, onDownload }: Props) {
  const { t, euros } = useSpeech();
  const priced = rows
    .flatMap(({ offer, now, moved }) => (now.kind === 'bill' && moved.kind === 'bill' ? [{ offer, now: now.bill, moved: moved.bill }] : []))
    .toSorted((a, b) => a.now.total - b.now.total);
  const waiting = rows.flatMap(({ offer, now }) => (now.kind === 'missing-prices' ? [{ offer, hours: now.hours }] : []));
  const least = priced[0]?.now.total;
  const leastMoved = Math.min(...priced.map(({ moved }) => moved.total));
  const most = Math.max(...priced.map(({ now }) => now.total), 1);
  const amounts = [t.total, ...(moving ? [t.moved] : []), t.energy, t.power, t.services, t.chargesColumn, t.taxesColumn];

  return (
    <section aria-labelledby="result" className="card">
      <h2 id="result">{t.result}</h2>
      {/* It scrolls sideways on a phone, so the keyboard has to reach it too. */}
      {/* oxlint-disable-next-line jsx-a11y/no-noninteractive-tabindex */}
      <div className="scroll" tabIndex={0} role="group" aria-labelledby="result">
        <table>
          <thead>
            <tr>
              <th scope="col">{t.offer}</th>
              {amounts.map((name) => (
                <th scope="col" className="number" key={name}>
                  {name}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {priced.map(({ offer, now, moved }) => (
              <tr key={offer.id}>
                <th scope="row">
                  {offer.name || t.newOffer}
                  {now.total === least && priced.length > 1 && <span className="tag">✓ {t.cheapest}</span>}
                  <svg className="total" viewBox="0 0 100 4" preserveAspectRatio="none" aria-hidden="true">
                    <rect width={(now.total / most) * 100} height="4" />
                  </svg>
                </th>
                <td className="number">
                  <strong>{euros(now.total)}</strong>
                </td>
                {moving && (
                  <td className="number">
                    <strong>{euros(moved.total)}</strong>
                    <br />
                    <span className="help">{difference(moved.total - now.total, euros)}</span>
                    {moved.total === leastMoved && priced.length > 1 && <span className="tag">✓ {t.cheapestMoved}</span>}
                  </td>
                )}
                {lines(now).map(([line, cents]) => (
                  <td className="number" key={line}>
                    {euros(cents)}
                  </td>
                ))}
              </tr>
            ))}
            {waiting.map(({ offer, hours }) => (
              <tr key={offer.id}>
                <th scope="row">{offer.name || t.newOffer}</th>
                <td colSpan={amounts.length}>{t.needsPrices(hours)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {waiting.length > 0 && (
        <>
          <p className="help">{t.notCompared}</p>
          <button type="button" onClick={onDownload} disabled={download === 'busy'}>
            {download === 'busy' ? t.downloading : t.download}
          </button>
        </>
      )}
      <p role="status" className="wrong">
        {download === 'failed' && waiting.length > 0 ? t.downloadFailed : ''}
      </p>
    </section>
  );
}

function lines(bill: Bill): [string, number][] {
  return [
    ['energy', bill.energy],
    ['power', bill.power],
    ['services', bill.fee],
    ['charges', bill.charges],
    ['taxes', bill.electricityTax + bill.vat],
  ];
}

function difference(cents: number, euros: (cents: number) => string): string {
  if (cents === 0) return '=';
  return `${cents < 0 ? '−' : '+'}${euros(Math.abs(cents))}`;
}
