import type { LynxMouseEvent } from "@sohedra/svelte-lynx";

import type { Props } from "../kernel/index.js";

/** What the platform tells a press-and-hold, from its options function. */
export interface PressAndHoldOptions {
	/** Whether its button ignores presses. */
	readonly disabled: boolean;
}

/** What `usePressAndHold` returns. */
export interface PressAndHoldWiring {
	/** For the button. */
	readonly props: Props;
	/** Whether the press on its way is the mouse's, up to its tap: that has stepped already. */
	readonly isMousePress: boolean;
}

/** What a part does with the mouse press it holds. */
export interface MousePress {
	/** The mouse moved, with the button down. */
	move(event: LynxMouseEvent): void;
	/** The button went up, or another press began. */
	end(event: LynxMouseEvent): void;
}
