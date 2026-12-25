import { FRAME_ON_SERVER } from "../markup-values.ts";

/** Lynx shows text only inside these (`core/renderer/utils/base/tasm_constants.h:41-57`). */
export function isTextElement(tag: string): boolean {
	switch (tag) {
		case "text":
		case "x-text":
		case "inline-text":
		case "x-inline-text":
			return true;
		default:
			return false;
	}
}

/** Whether an element is a field the user types in. */
export function isInput(tag: string): boolean {
	return tag === "input" || tag === "textarea";
}

/**
 * The Lynx tag of an element Svelte creates. Svelte wraps a component given `--x` props in a `g`
 * (`svelte-css-wrapper` on the server) holding them in its style; Lynx has neither, so it is a
 * `<view>`, a real box in the layout since Lynx has no `display: contents`.
 *
 * @workaround css-props-wrapper kind=svelte-gap delete-when="Svelte needs no wrapper for `--x` props with a custom renderer"
 */
export function lynxTag(name: string): string {
	if (name === FRAME_ON_SERVER) return "frame";
	return name === "g" || name === "svelte-css-wrapper" ? "view" : name;
}
