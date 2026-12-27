import type { MouseEvent } from "@opentui/core";
import type { HoverPopupView, TriggerHoverProps } from "@sohedra/primitives-core/foundation/hover";
import type { OpenTUIElement } from "@sohedra/svelte-opentui/elements";

import type { OpenTUITypes, Props } from "../kernel/index.js";

/** A trigger's hover options, as a plain object the part builds from its props and store. */
export interface HoverTriggerOptions extends TriggerHoverProps<OpenTUITypes> {
	/** The popup the trigger reads now: a handle's store changes when a Root attaches. */
	readonly popup: HoverPopupView<OpenTUITypes>;
	/** The trigger element. */
	readonly triggerElement: OpenTUIElement | null;
	/** Called once the mouse is off the trigger, whether or not it opens on hover. */
	readonly left?: (() => void) | undefined;
	/**
	 * Whether the popup leaves the mouse to what is below it: on the popup, over the trigger, it is still
	 * on the trigger.
	 */
	readonly popupIgnoresMouse: boolean;
}

/** What `useHoverTrigger` returns. */
export interface HoverTrigger {
	/** Spread on the trigger's element. */
	readonly props: Props;
}

/** One way the mouse is on, from a trigger to its popup. */
export interface MouseWay {
	/** The elements at its ends: only they and what is in them take the mouse. */
	readonly ends: () => readonly (OpenTUIElement | null)[];
}

/** What waits for the mouse to stay where `event` found it. */
export interface HeldArrival {
	readonly way: MouseWay;
	readonly event: MouseEvent;
	readonly runs: (() => void)[];
}
