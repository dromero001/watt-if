import { useId } from 'react';
import type { EnergyPrice, Offer } from './domain/bill.ts';
import { PERIODS } from './domain/calendar.ts';
import { useSpeech } from './language.ts';
import { NumberField } from './NumberField.tsx';

const KINDS = ['flat', 'periods', 'hourly'] as const satisfies readonly EnergyPrice['kind'][];

interface Props {
  readonly offer: Offer;
  readonly onChange: (offer: Offer) => void;
  readonly onRemove: (() => void) | undefined;
}

export function OfferEditor({ offer, onChange, onRemove }: Props) {
  const { t } = useSpeech();
  const id = useId();
  const { energy, power } = offer;

  return (
    <fieldset className="card">
      <legend>{offer.name || t.newOffer}</legend>
      <div className="field">
        <label htmlFor={`${id}-name`}>{t.name}</label>
        <input id={`${id}-name`} value={offer.name} maxLength={40} onChange={(event) => onChange({ ...offer, name: event.target.value })} />
      </div>
      <div className="field">
        <label htmlFor={`${id}-kind`}>{t.kind}</label>
        <select
          id={`${id}-kind`}
          value={energy.kind}
          onChange={(event) => {
            const kind = KINDS.find((known) => known === event.target.value);
            if (kind) onChange({ ...offer, energy: startingPrice(kind) });
          }}
        >
          {KINDS.map((kind) => (
            <option key={kind} value={kind}>
              {t[kind]}
            </option>
          ))}
        </select>
      </div>

      {energy.kind === 'flat' && (
        <NumberField label={t.price} value={energy.price} decimals={6} onChange={(price) => onChange({ ...offer, energy: { kind: 'flat', price } })} />
      )}
      {energy.kind === 'periods' && (
        <div className="row" role="group" aria-label={t.price}>
          {PERIODS.map((period) => (
            <NumberField
              key={period}
              label={`${t[period]} (€/kWh)`}
              value={energy.prices[period]}
              decimals={6}
              onChange={(price) => onChange({ ...offer, energy: { kind: 'periods', prices: { ...energy.prices, [period]: price } } })}
            />
          ))}
        </div>
      )}
      {energy.kind === 'hourly' && <p className="help">{t.hourlyHelp}</p>}

      <NumberField label={t.discount} value={offer.discount} decimals={4} max={100} onChange={(discount) => onChange({ ...offer, discount })} />

      <h3>{t.powerPrice}</h3>
      <div className="row" role="group" aria-label={t.powerPrice}>
        <NumberField label={t.daytime} value={power.day} decimals={6} onChange={(day) => onChange({ ...offer, power: { ...power, day } })} />
        <NumberField label={t.nighttime} value={power.night} decimals={6} onChange={(night) => onChange({ ...offer, power: { ...power, night } })} />
      </div>
      <NumberField label={t.fee} value={offer.fee} decimals={6} onChange={(fee) => onChange({ ...offer, fee })} />
      {onRemove && (
        <button type="button" className="quiet" onClick={onRemove}>
          {t.remove(offer.name || t.newOffer)}
        </button>
      )}
    </fieldset>
  );
}

function startingPrice(kind: EnergyPrice['kind']): EnergyPrice {
  switch (kind) {
    case 'flat':
      return { kind, price: 150_000 };
    case 'periods':
      return { kind, prices: { peak: 200_000, mid: 140_000, low: 100_000 } };
    case 'hourly':
      return { kind };
  }
}
