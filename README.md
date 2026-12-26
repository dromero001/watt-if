# Watt If

Which electricity tariff would have cost you less, with **your** consumption, hour by hour? And what if the washing machine ran at three in
the morning? A React and TypeScript 7 web app for homes in Spain. [En español](LEEME.md)

**[Open it](https://dromero001.github.io/watt-if/)**

**Status: first version.** The app speaks Spanish and English.

> The offers it starts with are invented. It is a calculator, not advice, and has no link with any electricity company.

## What it does

- Reads the hourly consumption file that every Spanish distributor, or datadis.es, lets you download.
- Works out what each offer would have charged: one price, three periods, or a different price every hour (PVPC).
- Gets the official price of every hour from Red Eléctrica, when you ask for it.
- Shows what changes if you move some consumption out of peak hours.

## Your file stays with you

There is no server of ours: GitHub Pages only hands out the page. The file is read in the page and the CUPS, the code that identifies your home, is dropped while reading it. The browser
itself refuses any connection that is not to Red Eléctrica (content security policy), and a browser test checks it. Asking for prices tells
Red Eléctrica which dates you are interested in, and nothing else.

## Try it

With Node 26:

```
npm ci
npm run dev
```

`npm run check` runs the linter, the types, the build and the tests; `npm run e2e`, the browser tests (once: `npx playwright install chromium`).

## Three things that are easy to get wrong

- **Days with 23 and 25 hours.** Hours are numbered by their order in the day, not by the clock. A test compares ten years of clock changes
  with the time zone database.
- **Cents.** Every amount is a whole number until a line of the bill is closed, so thousands of hours add up exactly.
- **Missing prices.** An offer without the price of every hour is not ranked. A partial bill would look like the cheapest.

[Design and limits](docs/DESIGN.md)

## Licence

[MIT](LICENSE)
