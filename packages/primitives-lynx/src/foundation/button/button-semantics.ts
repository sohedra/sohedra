import type { SohedraEvent } from "@sohedra/primitives-core/foundation/kernel";
import { pressesOnKey } from "@sohedra/primitives-core/foundation/press";
import type { LynxEvent, LynxKeyEvent } from "@sohedra/svelte-lynx";

import { isPhone, type Props, useFocusRecord } from "../kernel/index.js";
import { readPressKey } from "../press/index.js";
import { InCompositeContext } from "./button-context.js";
import type { Button, ButtonOptions, PressHandlers } from "./button-types.js";

/**
 * The keys a button has answered. A part rendered as another passes its handlers down: the innermost
 * button presses, which runs the `ontap` of both, and the outer one leaves the key alone.
 */
const answered = new WeakSet<object>();

/**
 * Button semantics on Lynx: the element's `ontap` also hears Enter and Space where a keyboard
 * reaches it (a desktop), the user's handler and then the part's, and nothing presses it while it
 * is disabled.
 */
export function useButton(options: () => ButtonOptions): Button {
	const inComposite = InCompositeContext.current();
	const record = useFocusRecord();

	return {
		after(merged: Props): Props {
			const { disabled, focusableWhenDisabled = false, composite = inComposite } = options();
			// Boundary: the merged props are the element's attributes.
			const { ontap, onkeydown, onfocus, onblur } = merged as PressHandlers;
			const pressed = disabled ? { ...merged, ontap: undefined } : merged;
			// A phone sends the page no key and focuses no view.
			if (isPhone()) return pressed;
			const focus: Props = {
				focusable: !disabled || focusableWhenDisabled,
				onfocus(event: LynxEvent) {
					onfocus?.(event);
					record.props.onfocus(event);
				},
				onblur(event: LynxEvent) {
					onblur?.(event);
					record.props.onblur();
				},
			};
			if (disabled) return { ...pressed, ...focus };
			return {
				...pressed,
				...focus,
				onkeydown(event: SohedraEvent<LynxKeyEvent>) {
					const isAnswered = answered.has(event);
					answered.add(event);
					onkeydown?.(event);
					// A held key presses once.
					if (isAnswered || event.repeat || event.sohedraHandlerPrevented) return;
					const pressKey = readPressKey(event);
					if (pressKey && pressesOnKey(pressKey, "whole", { native: false, composite })) {
						ontap?.(event);
					}
				},
			};
		},
	};
}
