// `render`'s types, checked by `pnpm check`: it asks for props exactly when the component needs them.

import { render } from "@sohedra/binding-opentui";
import type { Component } from "svelte";

declare const NeedsProps: Component<{ log: string[] }>;
declare const TakesProps: Component<{ label?: string }>;

void render(TakesProps);
void render(TakesProps, { renderer: { exitOnCtrlC: false } });
void render(NeedsProps, { props: { log: [] } });
// @ts-expect-error: the component needs `log`.
void render(NeedsProps);
// @ts-expect-error: the component needs `log`.
void render(NeedsProps, { props: {} });
// @ts-expect-error: `log` is a list of strings.
void render(NeedsProps, { props: { log: [1] } });
