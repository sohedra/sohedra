import type { SohedraEvent } from "@sohedra/primitives-core/foundation/kernel";
import type { LynxEvent, LynxKeyEvent } from "@sohedra/svelte-lynx";
import { createAttachmentKey } from "svelte/attachments";

import { attachTabStop } from "../focus/index.js";
import {
	attachmentProps,
	isPhone,
	type Props,
	sameEvent,
	useFocusRecord,
} from "../kernel/index.js";
import { readPressKey } from "../press/index.js";
import { InCompositeContext } from "./button-context.js";
import { attachPressable } from "./button-pressable.js";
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

/** On the props of a disabled button: another button that it is rendered as is disabled with it. */
const DISABLED = createAttachmentKey();
const disabledProps: Props = { [DISABLED]: () => {} };

/** Whether `props` are those of a disabled button that is rendered as this one. */
export const isOuterDisabled = (props: object): boolean => DISABLED in props;

/**
 * Button semantics on Lynx: the element's `ontap` also hears Enter and Space where a keyboard
 * reaches it (a desktop), the user's handler and then the part's, and nothing presses it while it
 * is disabled. A screen reader takes it as one button, on and disabled as it is.
 */
export function useButton(options: () => ButtonOptions): Button {
	const inComposite = InCompositeContext.current();
	let focusable = false;
	const own = attachmentProps(attachPressable, (element) =>
		attachTabStop(element, () => focusable && options().tabStop !== false),
	);
	const record = useFocusRecord();

	return {
		after(merged: Props): Props {
			const { focusableWhenDisabled = false, selected = false } = options();
			const isWithOuter = isOuterDisabled(merged);
			const disabled = options().disabled || isWithOuter;
			// A button rendered as this one says whether it takes focus while it is disabled.
			const isKept = merged.focusable === true && (inComposite || isWithOuter);
			focusable = !disabled || focusableWhenDisabled || isKept;
			// Boundary: the merged props are the element's attributes.
			const { ontap, oncatchtap, onkeydown, onfocus, onblur } = merged as PressHandlers;
			const pressed: Props = {
				...merged,
				"accessibility-element": true,
				"accessibility-traits": buttonTraits(selected, disabled),
				...own,
				...(disabled ? disabledProps : undefined),
			};
			if (disabled) {
				for (const name of Object.keys(pressed)) {
					if (PRESS_EVENT.test(name)) {
						pressed[name] = undefined;
					}
				}
			}
			// A phone sends the page no key and focuses no view.
			if (isPhone()) return pressed;
			const focus: Props = {
				focusable,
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
					if (readPressKey(event)) {
						if (!oncatchtap) {
							lastPress = key;
						}
						ontap?.(event);
						oncatchtap?.(event);
					}
				},
			};
		},
	};
}
