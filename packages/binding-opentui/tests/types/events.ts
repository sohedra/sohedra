import type { CliRenderer, InputRenderable, TabSelectRenderable } from "@opentui/core";
import type { OpenTUIElements } from "@sohedra/svelte-opentui/elements";
import { on } from "svelte/events";

declare const renderer: CliRenderer;
declare const input: InputRenderable;

on(renderer, "frame", () => {}) satisfies () => void;
on(input, "traits-changed", () => {});
on(new EventTarget(), "change", (event) => void (event satisfies Event));

({
	selectedIndex: 1,
	onFocus() {
		this satisfies TabSelectRenderable;
	},
	options: [],
}) satisfies OpenTUIElements["tab-select"];
({ traits: { status: "Composing" }, onBlur: () => {} }) satisfies OpenTUIElements["textarea"];
// @ts-expect-error: a span takes no focus.
({ onFocus: () => {} }) satisfies OpenTUIElements["span"];
