// Which components `mountPage`, `mount` and `render` take without props, by what they need.

import type { Component } from "svelte";

import { mount, mountPage } from "../../src/background/index.ts";
import { render } from "../../src/testing/index.ts";

/** Svelte's type of a component that takes no props. */
declare const None: Component<Record<string, never>>;
declare const Optional: Component<{ name?: string }>;
declare const Needed: Component<{ name: string }>;
const props = { name: "a" };

mountPage(None);
mountPage(Optional);
mountPage(Needed, { props });
// @ts-expect-error -- it needs props
mountPage(Needed);

mount(None);
mount(Optional);
mount(Needed, { props });
// @ts-expect-error -- it needs props
mount(Needed);

void render(None);
void render(Optional);
void render(Needed, { props });
// @ts-expect-error -- it needs props
void render(Needed);
