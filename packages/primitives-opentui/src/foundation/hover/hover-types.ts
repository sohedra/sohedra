import type { HoverPopupView, TriggerHoverProps } from "@sohedra/primitives-core/foundation/hover";
import type { OpenTUIElement } from "@sohedra/svelte-opentui/elements";

import type { OpenTUITypes, Props } from "../kernel/index.js";

/** A trigger's hover options, as a plain object the part builds from its props and store. */
export interface HoverTriggerOptions extends TriggerHoverProps<OpenTUITypes> {
	/** The popup the trigger reads now: a handle's store changes when a Root attaches. */
	readonly popup: HoverPopupView<OpenTUITypes>;
	/** The trigger element. */
	readonly triggerElement: OpenTUIElement | null;
}

/** What `useHoverTrigger` returns. */
export interface HoverTrigger {
	/** Spread on the trigger's element. */
	readonly props: Props;
}
