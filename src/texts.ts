import type { CsvProblem } from './files/consumptionCsv.ts';

export type Language = 'es' | 'en';

const en = {
  title: 'Which electricity tariff would have cost you less?',
  intro: 'Your real consumption, hour by hour, against the offers you are looking at. Everything is worked out in this page: your file is not sent anywhere.',
  language: 'Language',
  consumption: '1. Your consumption',
  exampleInUse: 'You are looking at an invented home. Choose your own file to see your case.',
  chooseFile: 'Choose your hourly consumption file (CSV)',
  fileHelp: 'Your distributor’s website or datadis.es lets you download it.',
  backToExample: 'Back to the example',
  summary: (from: string, to: string, days: number, kwh: string) => `From ${from} to ${to}: ${days} ${days === 1 ? 'day' : 'days'}, ${kwh} kWh.`,
  missing: (hours: number) => `${hours} hours have no reading. The totals leave them out, for every offer alike.`,
  profile: 'A typical working day',
  profileHelp: 'Average for each hour, from Monday to Friday, holidays aside.',
  hour: 'Hour',
  average: 'Average (Wh)',
  period: 'Period',
  peak: 'Peak',
  mid: 'Standard',
  low: 'Low',
  asTable: 'See it as a table',
  offers: '3. The offers',
  offersHelp: 'The prices are examples, not real offers. Write the ones you have been given, before taxes.',
  contract: 'Contracted power (kW)',
  taxes: 'Taxes (%)',
  taxesHelp: 'Check them on your last bill: they change from time to time.',
  daytime: 'Peak power',
  nighttime: 'Low power',
  electricityTax: 'Electricity tax',
  vat: 'VAT',
  name: 'Name',
  kind: 'Price of the energy',
  flat: 'The same all day',
  periods: 'By periods',
  hourly: 'Hour by hour (PVPC)',
  price: 'Price (€/kWh)',
  powerPrice: 'Power (€/kW a year)',
  fee: 'Services (€ a month)',
  addOffer: 'Add an offer',
  newOffer: 'New offer',
  remove: (name: string) => `Remove ${name}`,
  invalidNumber: 'This is not a number. The last good one is still in use.',
  hourlyHelp: 'The prices of every hour are the official ones, from Red Eléctrica.',
  whatIf: '2. What if you moved some of it?',
  move: (kwh: string) => `Move up to ${kwh} kWh of each working day out of peak hours`,
  moveTo: 'To this hour',
  result: 'What each one would have charged',
  offer: 'Offer',
  energy: 'Energy',
  power: 'Power',
  services: 'Services',
  taxesColumn: 'Taxes',
  total: 'Total',
  moved: 'Moving it',
  cheapest: 'Cheapest',
  needsPrices: (hours: number) => `Prices missing for ${hours} hours`,
  download: 'Get the official prices',
  downloading: 'Getting the prices…',
  downloadFailed: 'Red Eléctrica did not give all the prices. Try again in a while.',
  notCompared: 'An offer without all its prices is left out of the comparison.',
  limits: 'Left out, because they do not depend on the offer: meter rental and the social bonus. Mainland, Balearic and Canary Islands timetable; official hourly prices for the mainland. Taxes are different in the Canary Islands: write yours.',
  source: 'Hourly prices: Red Eléctrica (apidatos.ree.es).',
};

export type Texts = typeof en;

const es: Texts = {
  title: '¿Con qué tarifa de luz habrías pagado menos?',
  intro: 'Tu consumo real, hora a hora, con las ofertas que estás mirando. Todo se calcula en esta página: tu fichero no se envía a ningún sitio.',
  language: 'Idioma',
  consumption: '1. Tu consumo',
  exampleInUse: 'Estás viendo una casa inventada. Elige tu fichero para ver tu caso.',
  chooseFile: 'Elige tu fichero de consumo por horas (CSV)',
  fileHelp: 'Se descarga en la web de tu distribuidora o en datadis.es.',
  backToExample: 'Volver al ejemplo',
  summary: (from, to, days, kwh) => `Del ${from} al ${to}: ${days} ${days === 1 ? 'día' : 'días'}, ${kwh} kWh.`,
  missing: (hours) => `Hay ${hours} horas sin lectura. Los totales no las cuentan, en ninguna oferta.`,
  profile: 'Un día laborable normal',
  profileHelp: 'Media de cada hora, de lunes a viernes, sin festivos.',
  hour: 'Hora',
  average: 'Media (Wh)',
  period: 'Periodo',
  peak: 'Punta',
  mid: 'Llano',
  low: 'Valle',
  asTable: 'Verlo como tabla',
  offers: '3. Las ofertas',
  offersHelp: 'Los precios son ejemplos, no ofertas reales. Escribe los que te hayan dado, sin impuestos.',
  contract: 'Potencia contratada (kW)',
  taxes: 'Impuestos (%)',
  taxesHelp: 'Compruébalos en tu última factura: cambian de vez en cuando.',
  daytime: 'Potencia punta',
  nighttime: 'Potencia valle',
  electricityTax: 'Impuesto eléctrico',
  vat: 'IVA',
  name: 'Nombre',
  kind: 'Precio de la energía',
  flat: 'Igual todo el día',
  periods: 'Por periodos',
  hourly: 'Hora a hora (PVPC)',
  price: 'Precio (€/kWh)',
  powerPrice: 'Potencia (€/kW al año)',
  fee: 'Servicios (€ al mes)',
  addOffer: 'Añadir una oferta',
  newOffer: 'Oferta nueva',
  remove: (name) => `Quitar ${name}`,
  invalidNumber: 'Esto no es un número. Se sigue usando el último válido.',
  hourlyHelp: 'Los precios de cada hora son los oficiales, de Red Eléctrica.',
  whatIf: '2. ¿Y si movieras una parte?',
  move: (kwh) => `Mover hasta ${kwh} kWh de cada día laborable fuera de las horas punta`,
  moveTo: 'A esta hora',
  result: 'Lo que habría cobrado cada una',
  offer: 'Oferta',
  energy: 'Energía',
  power: 'Potencia',
  services: 'Servicios',
  taxesColumn: 'Impuestos',
  total: 'Total',
  moved: 'Moviéndolo',
  cheapest: 'La más barata',
  needsPrices: (hours) => `Faltan los precios de ${hours} horas`,
  download: 'Traer los precios oficiales',
  downloading: 'Trayendo los precios…',
  downloadFailed: 'Red Eléctrica no ha dado todos los precios. Prueba dentro de un rato.',
  notCompared: 'Una oferta sin todos sus precios no entra en la comparación.',
  limits: 'No se cuentan, porque no dependen de la oferta: el alquiler del contador y el bono social. Horario de la Península, Baleares y Canarias; precios oficiales por horas de la Península. En Canarias los impuestos son otros: escribe los tuyos.',
  source: 'Precios por horas: Red Eléctrica (apidatos.ree.es).',
};

export const TEXTS: Readonly<Record<Language, Texts>> = { es, en };

export function explain(problem: CsvProblem, language: Language): string {
  const spanish = language === 'es';
  switch (problem.kind) {
    case 'no-columns':
      return spanish ? 'No encuentro las columnas de fecha, hora y consumo en kWh. ¿Es el fichero de consumo por horas?' : 'The columns for date, hour and consumption in kWh are not there. Is it the hourly consumption file?';
    case 'no-readings':
      return spanish ? 'El fichero no tiene ninguna lectura.' : 'The file has no readings.';
    case 'bad-line':
      return spanish ? `No entiendo la línea ${problem.line}.` : `Line ${problem.line} makes no sense.`;
    case 'repeated':
      return spanish ? `La línea ${problem.line} repite una hora. ¿Lleva el fichero más de un contador?` : `Line ${problem.line} repeats an hour. Does the file cover more than one meter?`;
    case 'no-such-hour':
      return spanish ? `La línea ${problem.line} habla de una hora que ese día no existió.` : `Line ${problem.line} is about an hour that day did not have.`;
  }
}
