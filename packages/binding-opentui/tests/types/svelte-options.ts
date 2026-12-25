import type {} from "@sohedra/svelte-opentui/elements";

type Options = svelteOpenTUI.IntrinsicElements["svelte:options"];

export const taken: Options[] = [{}, { runes: true, preserveWhitespace: false }];
// @ts-expect-error: a component of the app has runes.
export const legacy: Options = { runes: false };
// @ts-expect-error: `whiteSpace="pre"` keeps the white space of an element.
export const preserving: Options = { preserveWhitespace: true };
