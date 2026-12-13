# Security policy

## What wattwatch holds

Your electricity meter readings with their dates, your tariff (price per kWh, standing charge and currency symbol), and the appliances you list with their wattage and running hours. There are no accounts and nothing about you as a person, but readings over time do show when a home is busy or empty, so they're worth keeping private.

All of it lives in one SQLite database on your device. The app makes no network requests of its own: no analytics, no crash reporting, no remote config and no fonts from a CDN.

## Threat model

| Risk | What wattwatch does |
|---|---|
| Your data leaving the device | There's no server and no network code in the app. The web build loads only its own files |
| Bad input reaching the database | Every form is checked before saving (dates, number formats, limits, readings that go backwards), and the schema has CHECK and UNIQUE constraints as a second line |
| SQL injection | Every query uses bound parameters. The only interpolated value is the schema version number in a PRAGMA, which comes from the code |
| A database from a newer version of the app | Migrations refuse to run on a schema newer than they know, instead of guessing |
| Double submits | Saves are guarded, so a double tap can't add the same thing twice |
| The web build's file server serving files outside the build | `scripts/serve-web.mjs` resolves every path inside `dist` and refuses anything else, and CI tests that |
| A tampered dependency | The lockfile is committed, CI installs with `npm ci --ignore-scripts` and runs `npm audit` and `npm audit signatures`, and Dependabot waits 7 days before new releases. Expo SDK upgrades are done by hand with `npx expo install --fix` |

Out of scope: anyone who can unlock your phone or read the browser's storage for the site, and device backups, which follow your phone's own settings.

## Reporting a problem

Please don't open a public issue for a security problem. Once the repository is public, report it privately through GitHub instead:

https://github.com/Ghost0308/wattwatch/security/advisories/new

I'll reply within 7 days, and if the report checks out I'll aim to ship a fix within 90 days, usually much sooner, and credit you if you'd like that.
