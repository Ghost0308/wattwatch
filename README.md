# wattwatch

wattwatch is a phone app for keeping an eye on your electricity use with nothing more than your meter. You read the number off the meter every few days, and it shows how much you use a day, what that costs at your tariff, and whether it's going up or down. You can also list your appliances to get a rough idea of where the electricity goes.

It's built with Expo and React Native, so it runs on Android, iOS and the web, and everything is stored in SQLite on your own device.

## Why

A bill tells you what you used last month, too late to change anything, and it doesn't say what used it.

Seeing your own use does help. An [ACEEE review of 57 studies](https://www.aceee.org/sites/default/files/pdfs/e105.pdf) found feedback cut household electricity use by about 4 to 12 percent on average, and in an [early study](https://www.osti.gov/biblio/6450881-effects-self-monitoring-feedback-residential-electricity-consumption) the savings came from households reading their own meter and writing it down. Not everyone has a smart meter or an energy monitor, but everyone has a meter, so wattwatch starts there.

Knowing which appliance matters helps too. A [German trial](https://www.wiwi.uni-bonn.de/bgsepapers/boncrc/CRCTR224_2020_182v2.pdf) found feedback per appliance saved about 5 percent more than totals alone. The wattage is usually on the appliance's label, and a plug-in power meter can measure the rest.

## What it does

- Log meter readings by date. The number shows on meter-style wheels as you type it, with the use since your last reading worked out before you save. A reading that's lower than an earlier one, or higher than a later one, is refused with the reason, since a meter only counts up.
- See your average use a day over the last 30 days, what that comes to in a month in kWh and money, and how it compares with the 30 days before.
- A bar chart of kWh a day between readings.
- Set your tariff: price per kWh, daily standing charge and currency symbol.
- List appliances with their wattage and how long they run, starting from a dozen common ones. Each gets a monthly estimate and its share of what your meter measured, and the app says how much use the list doesn't explain.

Readings are taken as days, not times, so there's no time zone to get wrong. Usage inside a gap between readings is spread evenly over the days.

## Run it

You need Node 22.13 or newer.

```bash
npm ci
npx expo start          # then open it in Expo Go on your phone, or press w for the browser
```

To try the web build on its own:

```bash
npm run export:web
npm run serve:web       # http://localhost:4315
```

On the web, expo-sqlite runs SQLite as WebAssembly and needs `SharedArrayBuffer`, which browsers only allow on pages served with `Cross-Origin-Opener-Policy: same-origin` and `Cross-Origin-Embedder-Policy: credentialless`. `metro.config.js` sets them for the dev server and `scripts/serve-web.mjs` sets them for the exported build. Any other host has to send them too.

There's nothing to configure. wattwatch has no server, no API key and no account.

## Development

```bash
npm run typecheck
npm run lint
npm run test:coverage   # fails below the thresholds in vitest.config.mts
```

The usage, tariff, appliance and form logic in `src/lib` is plain TypeScript with no React Native imports, so it's tested directly. The database code in `src/db/store.ts` talks to a small slice of expo-sqlite's API, and the tests run its real SQL against Node's built-in `node:sqlite`. CI does all of that on Node 22 and 24, builds the web version and checks it's served with the right headers, and runs `npm audit`, `npm audit signatures`, zizmor and gitleaks, plus CodeQL and OpenSSF Scorecard once the repo is public.

## License

MIT
