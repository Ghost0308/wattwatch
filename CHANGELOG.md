# wattwatch Changelog

## Unreleased

- New look, taken from the meter itself. Numbers sit on black digit wheels with the tenths on a red wheel and a decimal point between them, and the top of each screen is the safety yellow of electrical labels. Sections are set off by heavy rules instead of boxes, and colour only means something: red for using more, green for using less.
- Adding a reading shows the number on meter wheels as you type it, so you can check it against the meter at a glance. It also works out the use since your last reading before you save, and has Today and Yesterday buttons for the date.
- The usage chart marks the newest stretch and draws the average across the bars. Each reading in the list says how much was used since the one before.
- Appliances get a split bar of where the measured use goes, with each one's share in large type.
- Buttons have a visible focus ring for keyboard use on the web that doesn't show after a mouse click, and the tab bar marks the current tab with weight and a rule, not colour alone.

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
