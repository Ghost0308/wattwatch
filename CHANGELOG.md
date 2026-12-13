# wattwatch Changelog

## 0.1.0 - 2026-12-13

The first version.

- Log electricity meter readings by date. Readings that would make the meter go backwards are refused with the reason.
- Average kWh a day over the last 30 days, the monthly kWh and cost at your tariff, and the change from the 30 days before.
- A bar chart of kWh a day between readings.
- A tariff with a unit rate, a daily standing charge and a currency symbol.
- An appliance estimator with a dozen common presets, each appliance's share of the measured use, and how much use the list doesn't explain.
- Everything stored in SQLite on the device, with versioned migrations.
- Works on the web too, with the cross-origin isolation headers expo-sqlite needs.
- Tests for the logic and the real SQL (run on Node's built-in SQLite), CI on Node 22 and 24, security scanning and Dependabot.
