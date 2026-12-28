import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { App } from './App.tsx';

beforeEach(() => {
  vi.spyOn(navigator, 'language', 'get').mockReturnValue('en-GB');
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

function result() {
  return within(screen.getByRole('region', { name: 'What each one would have charged' }));
}

function row(name: RegExp) {
  return result().getByRole('row', { name });
}

const ONE_DAY = `Fecha;Hora;Consumo_kWh\n${Array.from({ length: 24 }, (_, hour) => `04/11/2026;${hour + 1};1,000`).join('\n')}`;

async function openFile(text: string) {
  await userEvent.upload(screen.getByLabelText(/hourly consumption file/), new File([text], 'mine.csv', { type: 'text/csv' }));
}

it('compares the example without asking anybody, and does not rank the offer whose prices are missing', () => {
  const fetching = vi.fn();
  vi.stubGlobal('fetch', fetching);
  render(<App />);
  expect(row(/^By periods/).textContent).toContain('Cheapest');
  expect(row(/^PVPC/).textContent).toContain('Prices missing for 1465 hours');
  expect(fetching).not.toHaveBeenCalled();
});

it('works out the bill of the person who opens a file', async () => {
  render(<App />);
  await openFile(ONE_DAY);
  expect(await screen.findByText(/4 November 2026 to 4 November 2026: 1 day, 24 kWh/)).toBeDefined();
  expect(row(/^The same all day/).textContent).toContain('€3.58'); // 24 kWh × 0,149
});

it('says which line is wrong and keeps what there was', async () => {
  render(<App />);
  await openFile('Fecha;Hora;Consumo_kWh\n04/11/2026;1;lots');
  expect((await screen.findByText('Line 2 makes no sense.')).getAttribute('role')).toBe('alert');
  expect(screen.getByText(/an invented home/)).toBeDefined();
});

it('follows a price as it is typed, and ignores what is not a number', async () => {
  render(<App />);
  await openFile(ONE_DAY);
  const flat = within(screen.getByRole('group', { name: 'The same all day' }));
  const price = flat.getByLabelText('Price (€/kWh)');
  await userEvent.clear(price);
  expect(price.getAttribute('aria-invalid')).toBe('true');
  await userEvent.type(price, '0.5');
  expect(price.getAttribute('aria-invalid')).toBe('false');
  expect(row(/^The same all day/).textContent).toContain('€12.00');
});

it('gets the official prices when asked, and says so when it cannot', async () => {
  vi.stubGlobal('fetch', async () => new Response('', { status: 503 }));
  render(<App />);
  await userEvent.click(screen.getByRole('button', { name: 'Get the official prices' }));
  expect(await screen.findByText(/did not give all the prices/)).toBeDefined();

  vi.stubGlobal('fetch', async () => Response.json(november4()));
  await openFile(ONE_DAY);
  await userEvent.click(await screen.findByRole('button', { name: 'Get the official prices' }));
  expect((await result().findByText('€2.40')).closest('tr')?.textContent).toContain('PVPC'); // 24 kWh at 100 €/MWh
  expect(screen.queryByRole('button', { name: 'Get the official prices' })).toBeNull();
});

it('adds and removes offers, but never the last one', async () => {
  render(<App />);
  await userEvent.click(screen.getByRole('button', { name: 'Add an offer' }));
  for (const name of ['The same all day', 'By periods', 'PVPC']) await userEvent.click(screen.getByRole('button', { name: `Remove ${name}` }));
  expect(row(/^New offer/)).toBeDefined();
  expect(screen.queryByRole('button', { name: /^Remove/ })).toBeNull();
});

it('speaks Spanish', async () => {
  render(<App />);
  await userEvent.selectOptions(screen.getByLabelText('Language'), 'es');
  expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('¿Con qué tarifa de luz habrías pagado menos?');
  expect(document.title).toContain('¿Con qué tarifa');
});

it('does not take a discount of more than everything, which would pay the person to use electricity', async () => {
  render(<App />);
  await openFile(ONE_DAY);
  const discount = within(screen.getByRole('group', { name: 'The same all day' })).getByLabelText(/^Discount/);
  await userEvent.clear(discount);
  await userEvent.type(discount, '150');
  expect(discount.getAttribute('aria-invalid')).toBe('true');
  expect(screen.getByText('It cannot be more than 100. The last good one is still in use.')).toBeDefined();
  expect(row(/^The same all day/).textContent).not.toContain('-€');
});

it('says which one is the cheapest after moving the consumption, which may be another', async () => {
  render(<App />);
  await openFile(ONE_DAY);
  const periods = within(screen.getByRole('group', { name: 'By periods' }));
  for (const [label, price] of [[/^Peak \(/, '0.2'], [/^Standard \(/, '0.15'], [/^Low \(/, '0.11']] as const) {
    const field = periods.getByLabelText(label);
    await userEvent.clear(field);
    await userEvent.type(field, price);
  }
  expect(within(row(/^The same all day/)).getByText(/Cheapest/)).toBeDefined(); // 14.9 against 15.3 cents a kWh on average
  fireEvent.change(screen.getByRole('slider'), { target: { value: '5000' } });
  expect(within(row(/^By periods/)).getByText(/Cheapest, moving it/)).toBeDefined();
  expect(within(row(/^The same all day/)).queryByText(/moving it/)).toBeNull();
});

it('keeps the months that did arrive, and asks again only for the rest', async () => {
  const asked: string[] = [];
  vi.stubGlobal('fetch', async (url: string) => {
    asked.push(new URL(url).searchParams.get('start_date') ?? '');
    return asked.length === 1 ? Response.json(november4()) : new Response('', { status: 503 });
  });
  render(<App />);
  await openFile(`${ONE_DAY}\n01/12/2026;1;1,000`);
  await userEvent.click(screen.getByRole('button', { name: 'Get the official prices' }));
  expect(await screen.findByText(/did not give all the prices/)).toBeDefined();
  expect(row(/^PVPC/).textContent).toMatch(/Prices missing for 1 hour$/);
  await userEvent.click(screen.getByRole('button', { name: 'Get the official prices' }));
  expect(asked).toEqual(['2026-11-04T00:00', '2026-12-01T00:00', '2026-12-01T00:00']);
});

it('forgets the problem of a file when going back to the example, and tells the browser the language', async () => {
  render(<App />);
  await openFile(ONE_DAY);
  await openFile('Fecha;Hora;Consumo_kWh\n04/11/2026;1;lots');
  expect(await screen.findByText('Line 2 makes no sense.')).toBeDefined();
  await userEvent.click(screen.getByRole('button', { name: 'Back to the example' }));
  expect(screen.queryByText('Line 2 makes no sense.')).toBeNull();
  expect(document.documentElement.lang).toBe('en');
});

function november4() {
  const values = Array.from({ length: 24 }, (_, hour) => ({ value: 100, datetime: `2026-11-04T${String(hour).padStart(2, '0')}:00:00.000+01:00` }));
  return { included: [{ id: '1001', attributes: { values } }] };
}
