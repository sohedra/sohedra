# Components

Which primitives package has which component, made from their `src/components/` folders by
`node scripts/primitives-packages.ts --write`. `pnpm lint` fails when it is stale.

| Component          | `core` | `web` | `lynx` | `opentui` |
| ------------------ | ------ | ----- | ------ | --------- |
| accordion          | yes    | yes   |        |           |
| alert-dialog       | yes    | yes   |        |           |
| autocomplete       |        | yes   |        |           |
| avatar             | yes    | yes   |        |           |
| button             | yes    | yes   |        |           |
| checkbox           | yes    | yes   |        |           |
| checkbox-group     | yes    | yes   |        |           |
| collapsible        | yes    | yes   |        |           |
| combobox           | yes    | yes   |        |           |
| context-menu       | yes    | yes   |        |           |
| csp-provider       |        | yes   |        |           |
| dialog             | yes    | yes   |        |           |
| direction-provider |        | yes   | yes    |           |
| drawer             | yes    | yes   |        |           |
| field              | yes    | yes   |        |           |
| fieldset           | yes    | yes   |        |           |
| form               | yes    | yes   |        |           |
| input              |        | yes   |        |           |
| menu               | yes    | yes   |        |           |
| menubar            | yes    | yes   |        |           |
| meter              | yes    | yes   |        |           |
| navigation-menu    | yes    | yes   |        |           |
| number-field       | yes    | yes   |        |           |
| otp-field          | yes    | yes   |        |           |
| password-field     | yes    | yes   |        |           |
| popover            | yes    | yes   | yes    | yes       |
| preview-card       | yes    | yes   |        |           |
| progress           | yes    | yes   |        |           |
| radio              | yes    | yes   |        |           |
| radio-group        | yes    | yes   |        |           |
| scroll-area        | yes    | yes   |        |           |
| select             | yes    | yes   |        |           |
| separator          | yes    | yes   |        |           |
| slider             | yes    | yes   |        |           |
| switch             | yes    | yes   | yes    | yes       |
| tabs               | yes    | yes   | yes    | yes       |
| toast              | yes    | yes   |        |           |
| toggle             | yes    | yes   |        |           |
| toggle-group       | yes    | yes   |        |           |
| toolbar            | yes    | yes   |        |           |
| tooltip            | yes    | yes   |        |           |
