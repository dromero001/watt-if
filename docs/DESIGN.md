# Design

[En español](es/DESIGN.md)

## Parts

| Folder | What it knows |
|---|---|
| `src/domain` | Calendar, periods, consumption, bills. No React, no network, no files |
| `src/files` | The distributors' file |
| `src/ree` | Red Eléctrica's answer |
| `src/*.tsx` | The page. All its state is in `App.tsx` |

## Decisions

- **React and TypeScript 7, and a linter that does not hold them back.** typescript-eslint does not accept TypeScript 7 yet, so the linter is
  oxlint, which does not depend on the compiler. That is the only dependency that TypeScript 7 decided.
- **No state or chart library.** One screen, one chart of 24 bars: React and SVG are enough.
- **Amounts as whole numbers.** Energy in Wh and prices in micro-euros per kWh multiply into nano-euros. A year of a home is about 1e12, and a
  number is exact up to 9e15.
- **Each line of the bill is rounded to cents and the total adds the lines**, as on paper.
- **Files with something wrong are refused, naming the line.** Guessing would give a believable and false result: a
  column that does not say it is in kWh, or a decimal comma that reads as one more column, are not guessed either.
- **Prices are asked for with a button**, not on opening: until then the page talks to nobody. Each month is kept as
  it arrives, and trying again asks only for the days that are missing.

## Rules it follows

- Periods of the 2.0TD tariff, and the holidays that count as low: CNMC Circular 3/2020, article 7.
- The electricity tax applies to energy, power and the share of the social bonus; VAT, to everything, meter rental included.

## Limits

- Homes with a 2.0TD tariff, up to 15 kW. Not Ceuta or Melilla, whose timetable is different.
- Official hourly prices for the mainland and three periods. No discounted social-bonus tariff, minimum electricity tax or solar surplus.
- Taxes are the same for all the dates in the file, even if they changed in between.
- The formats of the files are the usual ones of the distributors and Datadis. They have been tried with invented files, not with one from each distributor.
- The total can be a cent or two away from the paper bill, which rounds the energy of each reading apart.
- A discount that ends halfway through the file is not split: compare the dates of each part.
- Offers are not kept when the page is closed.
