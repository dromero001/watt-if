import { expect, it } from 'vitest';
import { readConsumption } from './consumptionCsv.ts';

it('reads the file of a distributor and forgets whose it is', () => {
  const result = readConsumption('\uFEFFCUPS;Fecha;Hora;Consumo_kWh;Metodo_obtencion\r\nES00INVENTED;05/11/2026;1;0,123;R\r\nES00INVENTED;05/11/2026;24;1,5;E\r\n');
  expect(result).toEqual({ readings: [{ day: '2026-11-05', slot: 0, wh: 123 }, { day: '2026-11-05', slot: 23, wh: 1500 }] });
  expect(JSON.stringify(result)).not.toContain('INVENTED');
});

it('reads the file of Datadis', () => {
  expect(readConsumption('cups;fecha;hora;consumo_kWh;metodoObtencion\nX;2026/11/05;01:00;0,2;Real\nX;2026/11/05;24:00;0,3;Real')).toEqual({
    readings: [{ day: '2026-11-05', slot: 0, wh: 200 }, { day: '2026-11-05', slot: 23, wh: 300 }],
  });
});

it('reads commas between columns when the decimals use a point', () => {
  expect(readConsumption('date,time,"consumptionKWh"\n2026-11-05,02:00,"0.25"')).toEqual({ readings: [{ day: '2026-11-05', slot: 1, wh: 250 }] });
});

it('accepts hour 25 only the day that has it', () => {
  expect(readConsumption('Fecha;Hora;AE_kWh\n25/10/2026;25;1')).toHaveProperty('readings');
  expect(readConsumption('Fecha;Hora;AE_kWh\n26/10/2026;25;1')).toEqual({ problem: { kind: 'no-such-hour', line: 2 } });
  expect(readConsumption('Fecha;Hora;AE_kWh\n29/03/2026;23;1\n29/03/2026;24;0')).toHaveProperty('readings.length', 1);
});

it.each([
  ['another file', 'name;surname\na;b', { kind: 'no-columns' }],
  ['an empty one', '', { kind: 'no-columns' }],
  ['only a header', 'Fecha;Hora;Consumo_kWh\n', { kind: 'no-readings' }],
  ['a negative reading', 'Fecha;Hora;Consumo_kWh\n05/11/2026;1;-1', { kind: 'bad-line', line: 2 }],
  ['a date that does not exist', 'Fecha;Hora;Consumo_kWh\n31/11/2026;1;1', { kind: 'bad-line', line: 2 }],
  ['the same hour twice', 'Fecha;Hora;Consumo_kWh\n05/11/2026;1;1\n05/11/2026;1;1', { kind: 'repeated', line: 3 }],
])('says what is wrong with %s', (_, text, problem) => {
  expect(readConsumption(text)).toEqual({ problem });
});

it('never reads 0,123 kWh as nothing when commas separate the columns too', () => {
  expect(readConsumption('cups,fecha,hora,consumo_kWh,metodoObtencion\nX,2026/11/05,01:00,0,123,Real')).toEqual({ problem: { kind: 'bad-line', line: 2 } });
  expect(readConsumption('cups,fecha,hora,consumo_kWh,metodoObtencion\nX,2026/11/05,01:00,"0,123",Real')).toEqual({ readings: [{ day: '2026-11-05', slot: 0, wh: 123 }] });
});

it('puts up with separators left over at the end of a line', () => {
  expect(readConsumption('Fecha;Hora;Consumo_kWh\n05/11/2026;1;0,5;;')).toEqual({ readings: [{ day: '2026-11-05', slot: 0, wh: 500 }] });
});

it('does not guess the unit of a column that does not say it', () => {
  expect(readConsumption('Fecha;Hora;Consumo\n05/11/2026;1;500')).toEqual({ problem: { kind: 'no-columns' } });
});
