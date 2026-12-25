import type { BoxRenderable, KeyEvent } from "@opentui/core";
import type { OpenTUIElement, OpenTUIElements } from "@sohedra/svelte-opentui/elements";
import {
	keymapLayer,
	reactiveMatcher,
	setKeymap,
	useBindings,
	useKeymap,
	useKeymapSelector,
} from "@sohedra/svelte-opentui/keymap";

declare const box: OpenTUIElement<"box"> | undefined;
declare const renderable: BoxRenderable;

setKeymap(useKeymap().current);
setKeymap(() => useKeymap().current);

useBindings(() => ({
	target: box,
	targetMode: "focus",
	enabled: reactiveMatcher(() => box),
	bindings: [{ key: "x", cmd: ({ event }) => void (event satisfies KeyEvent) }],
}));
useBindings(() => ({ target: renderable }));
// @ts-expect-error: a target is an element or a renderable.
useBindings(() => ({ target: "box" }));
// @ts-expect-error: there is no such mode.
useBindings(() => ({ target: box, targetMode: "inside" }));

const keys = keymapLayer(() => ({ bindings: [{ key: "x", cmd: "delete" }] }));
({ [Symbol("attachment")]: keys }) satisfies OpenTUIElements["box"];

useKeymapSelector((keymap) => keymap.hasPendingSequence()).current satisfies boolean;
