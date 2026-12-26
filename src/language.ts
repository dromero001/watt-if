import { createContext, use } from 'react';
import { type Language, TEXTS, type Texts } from './texts.ts';

export const LanguageContext = createContext<Language>('es');

export interface Speech {
  readonly language: Language;
  readonly t: Texts;
  readonly comma: string;
  readonly euros: (cents: number) => string;
  readonly kwh: (wh: number) => string;
  readonly day: (day: string) => string;
}

export function useSpeech(): Speech {
  const language = use(LanguageContext);
  const locale = language === 'es' ? 'es-ES' : 'en-GB';
  const euros = new Intl.NumberFormat(locale, { style: 'currency', currency: 'EUR' });
  const kwh = new Intl.NumberFormat(locale, { maximumFractionDigits: 2 });
  const day = new Intl.DateTimeFormat(locale, { dateStyle: 'long', timeZone: 'UTC' });
  return {
    language,
    t: TEXTS[language],
    comma: language === 'es' ? ',' : '.',
    euros: (cents) => euros.format(cents / 100),
    kwh: (wh) => kwh.format(wh / 1000),
    day: (text) => day.format(new Date(`${text}T00:00:00Z`)),
  };
}
