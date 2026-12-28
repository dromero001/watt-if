import { useEffect, useMemo, useState } from 'react';
import { DayProfile, hourName } from './DayProfile.tsx';
import { billFor, type Charges, type Contract, type HourlyPrices, type Offer, type Taxes } from './domain/bill.ts';
import { workingDayPeriod } from './domain/calendar.ts';
import { daysOf, missingHours, type Reading, slotKey, totalWh, workingDayProfile } from './domain/consumption.ts';
import { moveOutOfPeak } from './domain/shift.ts';
import { EXAMPLE_CONTRACT, exampleOffers, exampleReadings, USUAL_CHARGES, USUAL_TAXES } from './example.ts';
import { type CsvProblem, readConsumption } from './files/consumptionCsv.ts';
import { LanguageContext, useSpeech } from './language.ts';
import { NumberField } from './NumberField.tsx';
import { OfferEditor } from './OfferEditor.tsx';
import { fetchPvpc } from './ree/pvpc.ts';
import { Results } from './Results.tsx';
import { explain, type Language, TEXTS } from './texts.ts';

const EXAMPLE = exampleReadings();
const NO_PRICES: HourlyPrices = new Map();
const HOURS_TO_MOVE_TO = Array.from({ length: 24 }, (_, hour) => hour).filter((hour) => workingDayPeriod(hour) !== 'peak');

export function App() {
  const [language, setLanguage] = useState<Language>(() => (navigator.language.startsWith('es') ? 'es' : 'en'));
  useEffect(() => {
    document.documentElement.lang = language; // what a screen reader uses to read the title
  }, [language]);
  return (
    <LanguageContext value={language}>
      <title>{`Watt If · ${TEXTS[language].title}`}</title>
      <div lang={language}>
        <Page onLanguage={setLanguage} />
      </div>
    </LanguageContext>
  );
}

function Page({ onLanguage }: { readonly onLanguage: (language: Language) => void }) {
  const { language, t, kwh, day } = useSpeech();
  const [readings, setReadings] = useState<readonly Reading[]>(EXAMPLE);
  const [problem, setProblem] = useState<CsvProblem | null>(null);
  const [offers, setOffers] = useState<readonly Offer[]>(() => exampleOffers({ flat: t.flat, periods: t.periods, hourly: 'PVPC' }));
  const [contract, setContract] = useState<Contract>(EXAMPLE_CONTRACT);
  const [charges, setCharges] = useState<Charges>(USUAL_CHARGES);
  const [taxes, setTaxes] = useState<Taxes>(USUAL_TAXES);
  const [prices, setPrices] = useState<HourlyPrices>(NO_PRICES);
  const [download, setDownload] = useState<'idle' | 'busy' | 'failed'>('idle');
  const [movedWh, setMovedWh] = useState(0);
  const [toHour, setToHour] = useState(3);

  const days = useMemo(() => daysOf(readings), [readings]);
  const missing = useMemo(() => missingHours(readings), [readings]);
  const moved = useMemo(() => moveOutOfPeak(readings, movedWh, toHour), [readings, movedWh, toHour]);
  const profile = useMemo(() => workingDayProfile(moved), [moved]);
  const rows = useMemo(
    () =>
      offers.map((offer) => ({
        offer,
        now: billFor(offer, readings, contract, charges, taxes, prices),
        moved: billFor(offer, moved, contract, charges, taxes, prices),
      })),
    [offers, readings, moved, contract, charges, taxes, prices],
  );

  async function open(file: File | undefined) {
    if (!file) return;
    const result = readConsumption(await file.text());
    if ('problem' in result) {
      setProblem(result.problem);
      return;
    }
    setProblem(null);
    setDownload('idle');
    setReadings(result.readings);
  }

  async function getPrices() {
    setDownload('busy');
    const known = new Map(prices);
    const without = () => readings.filter((reading) => !known.has(slotKey(reading.day, reading.slot)));
    try {
      await fetchPvpc(daysOf(without()), (found) => {
        for (const [key, price] of found) known.set(key, price);
        setPrices((before) => new Map([...before, ...found]));
      });
      setDownload(without().length === 0 ? 'idle' : 'failed');
    } catch {
      setDownload('failed');
    }
  }

  function backToExample() {
    setProblem(null);
    setDownload('idle');
    setReadings(EXAMPLE);
  }

  function addOffer() {
    const fresh: Offer = { id: crypto.randomUUID(), name: t.newOffer, energy: { kind: 'flat', price: 150_000 }, discount: 0, power: { day: 95_000, night: 25_000 }, fee: 0 };
    setOffers([...offers, fresh]);
  }

  return (
    <>
      <header>
        <div>
          <p className="brand">Watt If</p>
          <h1>{t.title}</h1>
          <p>{t.intro}</p>
        </div>
        <div className="field">
          <label htmlFor="language">{t.language}</label>
          <select id="language" value={language} onChange={(event) => onLanguage(event.target.value === 'es' ? 'es' : 'en')}>
            <option value="es" lang="es">
              Español
            </option>
            <option value="en" lang="en">
              English
            </option>
          </select>
        </div>
      </header>

      <main>
        <section aria-labelledby="consumption" className="card">
          <h2 id="consumption">{t.consumption}</h2>
          {readings === EXAMPLE && <p className="notice">{t.exampleInUse}</p>}
          <div className="field">
            <label htmlFor="file">{t.chooseFile}</label>
            <input
              id="file"
              type="file"
              accept=".csv,.txt,text/csv"
              aria-describedby="file-help"
              onChange={(event) => {
                void open(event.target.files?.[0]);
                event.target.value = ''; // so that the same file, once corrected, can be chosen again
              }}
            />
            <p className="help" id="file-help">
              {t.fileHelp}
            </p>
          </div>
          <p role="alert" className="wrong">
            {problem ? explain(problem, language) : ''}
          </p>
          <p>
            <strong>{t.summary(day(days[0] ?? ''), day(days.at(-1) ?? ''), days.length, kwh(totalWh(readings)))}</strong>
            {missing > 0 && ` ${t.missing(missing)}`}
          </p>
          {readings !== EXAMPLE && (
            <button type="button" className="quiet" onClick={backToExample}>
              {t.backToExample}
            </button>
          )}
          <DayProfile profile={profile} />
        </section>

        <section aria-labelledby="what-if" className="card">
          <h2 id="what-if">{t.whatIf}</h2>
          <div className="row">
            <div className="field wide">
              <label htmlFor="move">{t.move(kwh(movedWh))}</label>
              <input
                id="move"
                type="range"
                min="0"
                max="5000"
                step="250"
                value={movedWh}
                aria-valuetext={`${kwh(movedWh)} kWh`}
                onChange={(event) => setMovedWh(Number(event.target.value))}
              />
            </div>
            <div className="field">
              <label htmlFor="to-hour">{t.moveTo}</label>
              <select id="to-hour" value={toHour} onChange={(event) => setToHour(Number(event.target.value))}>
                {HOURS_TO_MOVE_TO.map((hour) => (
                  <option key={hour} value={hour}>
                    {hourName(hour)}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </section>

        <Results rows={rows} moving={movedWh > 0} download={download} onDownload={() => void getPrices()} />

        <section aria-labelledby="offers">
          <h2 id="offers">{t.offers}</h2>
          <p className="notice">{t.offersHelp}</p>
          <div className="offers">
            {offers.map((offer) => (
              <OfferEditor
                key={offer.id}
                offer={offer}
                onChange={(changed) => setOffers(offers.map((other) => (other.id === offer.id ? changed : other)))}
                onRemove={offers.length > 1 ? () => setOffers(offers.filter((other) => other.id !== offer.id)) : undefined}
              />
            ))}
          </div>
          <button type="button" onClick={addOffer}>
            {t.addOffer}
          </button>
          <div className="offers">
            <fieldset className="card">
              <legend>{t.contract}</legend>
              <div className="row">
                <NumberField label={t.daytime} value={contract.dayW} decimals={3} onChange={(dayW) => setContract({ ...contract, dayW })} />
                <NumberField label={t.nighttime} value={contract.nightW} decimals={3} onChange={(nightW) => setContract({ ...contract, nightW })} />
              </div>
            </fieldset>
            <fieldset className="card">
              <legend>{t.charges}</legend>
              <div className="row">
                <NumberField label={t.socialBonus} value={charges.socialBonus} decimals={6} onChange={(socialBonus) => setCharges({ ...charges, socialBonus })} />
                <NumberField label={t.meter} value={charges.meter} decimals={6} onChange={(meter) => setCharges({ ...charges, meter })} />
              </div>
              <p className="help">{t.chargesHelp}</p>
            </fieldset>
            <fieldset className="card">
              <legend>{t.taxes}</legend>
              <div className="row">
                <NumberField label={t.electricityTax} value={taxes.electricity} decimals={4} onChange={(electricity) => setTaxes({ ...taxes, electricity })} />
                <NumberField label={t.vat} value={taxes.vat} decimals={4} onChange={(vat) => setTaxes({ ...taxes, vat })} />
              </div>
              <p className="help">{t.taxesHelp}</p>
            </fieldset>
          </div>
        </section>
      </main>

      <footer>
        <p>{t.limits}</p>
        <p>{t.source}</p>
      </footer>
    </>
  );
}
