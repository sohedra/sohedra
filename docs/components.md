# Components

Which primitives package has which component, made from their `src/components/` folders by
`node scripts/primitives-packages.ts --write`. `pnpm lint` fails when it is stale.

| Component          | `core` | `web` | `lynx` | `opentui` |
| ------------------ | ------ | ----- | ------ | --------- |
| accordion          | yes    | yes   | yes    | yes       |
| alert-dialog       | yes    | yes   | yes    | yes       |
| autocomplete       |        | yes   | yes    | yes       |
| avatar             | yes    | yes   | yes    | yes       |
| button             | yes    | yes   | yes    | yes       |
| checkbox           | yes    | yes   | yes    | yes       |
| checkbox-group     | yes    | yes   | yes    | yes       |
| collapsible        | yes    | yes   | yes    | yes       |
| combobox           | yes    | yes   | yes    | yes       |
| context-menu       | yes    | yes   | yes    | yes       |
| csp-provider       |        | yes   |        |           |
| dialog             | yes    | yes   | yes    | yes       |
| direction-provider |        | yes   | yes    | yes       |
| drawer             | yes    | yes   | yes    | yes       |
| field              | yes    | yes   | yes    | yes       |
| fieldset           | yes    | yes   | yes    | yes       |
| form               | yes    | yes   | yes    | yes       |
| input              |        | yes   | yes    | yes       |
| menu               | yes    | yes   | yes    | yes       |
| menubar            | yes    | yes   |        | yes       |
| meter              | yes    | yes   | yes    | yes       |
| navigation-menu    | yes    | yes   |        |           |
| number-field       | yes    | yes   | yes    | yes       |
| otp-field          | yes    | yes   | yes    | yes       |
| password-field     | yes    | yes   | yes    | yes       |
| popover            | yes    | yes   | yes    | yes       |
| preview-card       | yes    | yes   |        |           |
| progress           | yes    | yes   | yes    | yes       |
| radio              | yes    | yes   | yes    | yes       |
| radio-group        | yes    | yes   | yes    | yes       |
| scroll-area        | yes    | yes   | yes    | yes       |
| select             | yes    | yes   | yes    | yes       |
| separator          | yes    | yes   | yes    | yes       |
| slider             | yes    | yes   | yes    | yes       |
| switch             | yes    | yes   | yes    | yes       |
| tabs               | yes    | yes   | yes    | yes       |
| toast              | yes    | yes   | yes    | yes       |
| toggle             | yes    | yes   | yes    | yes       |
| toggle-group       | yes    | yes   | yes    | yes       |
| toolbar            | yes    | yes   | yes    | yes       |
| tooltip            | yes    | yes   |        | yes       |
