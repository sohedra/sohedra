import type { SohedraEvent } from "@sohedra/primitives-core/foundation/kernel";
import { pressesOnKey } from "@sohedra/primitives-core/foundation/press";
import type { LynxElement, LynxEvent, LynxKeyEvent } from "@sohedra/svelte-lynx";

import {
	attachmentProps,
	isPhone,
	type Props,
	sameEvent,
	useFocusRecord,
} from "../kernel/index.js";
import { readPressKey } from "../press/index.js";
import { InCompositeContext, InLabelContext } from "./button-context.js";
import type { Button, ButtonOptions, PressHandlers } from "./button-types.js";

/**
 * What a screen reader is told of a button. iOS reads the list; Android reads one trait alone, and
 * takes a list for no role at all until lynx-family/lynx#11000 is in its release.
 */
function buttonTraits(selected: boolean, disabled: boolean): string {
	if (selected && disabled) return "button,selected,disabled";
	if (selected) return "button,selected";
	return disabled ? "button,disabled" : "button";
}

/** Every way to hear a press on the element itself, on either thread: `oncatchtap`, `onlongpress`. */
const PRESS_EVENT = /^(main-thread:)?on(catch)?(tap|longtap|longpress|mouselongpress)(capture)?$/;

/**
 * The keys a button has answered. A part rendered as another passes its handlers down: the innermost
 * button presses, which runs the `ontap` of both, and the outer one leaves the key alone.
 */
const answered = new WeakSet<object>();
/** The key that pressed a button last: as a tap does, it goes on to the buttons around one that lets it. */
let lastPress: object | null = null;

/**
 * Button semantics on Lynx: the element's `ontap` also hears Enter and Space where a keyboard
 * reaches it (a desktop), the user's handler and then the part's, and nothing presses it while it
 * is disabled. A screen reader takes it as one button, on and disabled as it is.
 */
export function useButton(options: () => ButtonOptions): Button {
	const inComposite = InCompositeContext.current();
	const inLabel = InLabelContext.current();
	const ownPress =
		inLabel &&
		attachmentProps((element: LynxElement) => {
			inLabel.add(element);
			return () => inLabel.delete(element);
		});
	const record = useFocusRecord();

	return {
		after(merged: Props): Props {
			const {
				disabled,
				focusableWhenDisabled = false,
				selected = false,
				composite = inComposite,
			} = options();
			// Boundary: the merged props are the element's attributes.
			const { ontap, onkeydown, onfocus, onblur } = merged as PressHandlers;
			const pressed: Props = {
				...merged,
				"accessibility-element": true,
				"accessibility-traits": buttonTraits(selected, disabled),
				...ownPress,
			};
			if (disabled) {
				for (const name of Object.keys(pressed)) {
					if (PRESS_EVENT.test(name)) pressed[name] = undefined;
				}
			}
			// A phone sends the page no key and focuses no view.
			if (isPhone()) return pressed;
			const focus: Props = {
				// A toolbar's button rendered as this one says whether it takes focus while it is disabled.
				focusable: !disabled || focusableWhenDisabled || (inComposite && merged.focusable === true),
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
					// A key on a text field or another control in this one is that one's.
					const key = sameEvent(event);
					if (event.target !== event.currentTarget && lastPress !== key) return;
					// A held key presses once.
					if (isAnswered || event.repeat || event.sohedraHandlerPrevented) return;
					const pressKey = readPressKey(event);
					if (pressKey && pressesOnKey(pressKey, "whole", { native: false, composite })) {
						if (!merged.oncatchtap) lastPress = key;
						ontap?.(event);
					}
				},
			};
		},
	};
}
