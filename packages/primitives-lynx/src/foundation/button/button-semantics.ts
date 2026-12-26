import type { SohedraEvent } from "@sohedra/primitives-core/foundation/kernel";
import { pressesOnKey } from "@sohedra/primitives-core/foundation/press";
import type { LynxKeyEvent } from "@sohedra/svelte-lynx";

import { isPhone, type Props } from "../kernel/index.js";
import { readPressKey } from "../press/index.js";
import { InCompositeContext } from "./button-context.js";
import type { Button, ButtonOptions, PressHandlers } from "./button-types.js";

/**
 * Button semantics on Lynx: the element's `ontap` also hears Enter and Space where a keyboard
 * reaches it (a desktop), the user's handler and then the part's, and nothing presses it while it
 * is disabled.
 */
export function useButton(options: () => ButtonOptions): Button {
	const inComposite = InCompositeContext.current();

	return {
		after(merged: Props): Props {
			const { disabled, focusableWhenDisabled = false, composite = inComposite } = options();
			// Boundary: the merged props are the element's attributes.
			const { ontap, onkeydown } = merged as PressHandlers;
			const pressed = disabled ? { ...merged, ontap: undefined } : merged;
			// A phone sends the page no key and focuses no view.
			if (isPhone()) return pressed;
			if (disabled) return { ...pressed, focusable: focusableWhenDisabled };
			return {
				...merged,
				focusable: true,
				onkeydown(event: SohedraEvent<LynxKeyEvent>) {
					onkeydown?.(event);
					if (event.sohedraHandlerPrevented) return;
					const pressKey = readPressKey(event);
					if (pressKey && pressesOnKey(pressKey, "whole", { native: false, composite })) {
						ontap?.(event);
					}
				},
			};
		},
	};
}
