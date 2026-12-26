# Components

Which primitives package has which component, made from their `src/components/` folders by
`node scripts/primitives-packages.ts --write`. `pnpm lint` fails when it is stale.

| Component          | `core` | `web` | `lynx` | `opentui` |
| ------------------ | ------ | ----- | ------ | --------- |
| accordion          | yes    | yes   | yes    | yes       |
| alert-dialog       | yes    | yes   |        |           |
| autocomplete       |        | yes   |        |           |
| avatar             | yes    | yes   | yes    | yes       |
| button             | yes    | yes   | yes    | yes       |
| checkbox           | yes    | yes   |        |           |
| checkbox-group     | yes    | yes   |        |           |
| collapsible        | yes    | yes   | yes    | yes       |
| combobox           | yes    | yes   |        |           |
| context-menu       | yes    | yes   |        |           |
| csp-provider       |        | yes   |        |           |
| dialog             | yes    | yes   |        |           |
| direction-provider |        | yes   | yes    | yes       |
| drawer             | yes    | yes   |        |           |
| field              | yes    | yes   | yes    | yes       |
| fieldset           | yes    | yes   | yes    | yes       |
| form               | yes    | yes   | yes    | yes       |
| input              |        | yes   | yes    | yes       |
| menu               | yes    | yes   |        |           |
| menubar            | yes    | yes   |        |           |
| meter              | yes    | yes   | yes    | yes       |
| navigation-menu    | yes    | yes   |        |           |
| number-field       | yes    | yes   |        |           |
| otp-field          | yes    | yes   |        |           |
| password-field     | yes    | yes   |        |           |
| popover            | yes    | yes   | yes    | yes       |
| preview-card       | yes    | yes   |        |           |
| progress           | yes    | yes   | yes    | yes       |
| radio              | yes    | yes   |        |           |
| radio-group        | yes    | yes   |        |           |
| scroll-area        | yes    | yes   |        |           |
| select             | yes    | yes   |        |           |
| separator          | yes    | yes   | yes    | yes       |
| slider             | yes    | yes   |        |           |
| switch             | yes    | yes   | yes    | yes       |
| tabs               | yes    | yes   | yes    | yes       |
| toast              | yes    | yes   |        |           |
| toggle             | yes    | yes   | yes    | yes       |
| toggle-group       | yes    | yes   | yes    | yes       |
| toolbar            | yes    | yes   |        |           |
| tooltip            | yes    | yes   |        |           |
