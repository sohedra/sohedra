import type { KeyEvent, MouseEvent, Renderable } from "@opentui/core";
import type { SohedraEvent } from "@sohedra/primitives-core/foundation/kernel";
import { useRenderer } from "@sohedra/svelte-opentui";
import type { OpenTUIElement } from "@sohedra/svelte-opentui/elements";
import { createAttachmentKey } from "svelte/attachments";

import { attachmentProps, isMouseOver, isWithin, lastPress, type Props } from "../kernel/index.js";
import { readPressKey } from "../press/index.js";
import { InCompositeContext, InItemContext } from "./button-context.js";
import { notePressable } from "./button-pressable.js";
import type { Button, ButtonOptions, PressHandlers } from "./button-types.js";

/** On the props of a disabled button: another button that it is rendered as is disabled with it. */
const DISABLED = createAttachmentKey();
const disabledProps: Props = { [DISABLED]: () => {} };

/** Whether `props` are those of a disabled button that is rendered as this one. */
export const isOuterDisabled = (props: object): boolean => DISABLED in props;

/**
 * Button semantics in the terminal: Enter, Space and a click with the main button call the box's
 * `onPress`, the user's handler and then the part's. OpenTUI has no click event, so a press counts
 * when it begins on the box and ends on it. Nothing presses a disabled one.
 */
export function useButton(options: () => ButtonOptions): Button {
	const inComposite = InCompositeContext.current();
	const inItem = InItemContext.current();
	let box: Renderable | null = null;
	/** The press on the box, and the last one in the app before it. */
	let pressed: { event: MouseEvent; before: MouseEvent | null } | null = null;
	const app = lastPress(useRenderer());

	/**
	 * Whether the press is still the app's last one. One that ended beside the box isn't always
	 * reported to it, and must not count once another began elsewhere.
	 */
	const isCurrent = () => app.last === pressed?.event || app.last === pressed?.before;

	const boxProps = attachmentProps((element: OpenTUIElement) => {
		// Boundary: a pressable part is a box, which has its renderable once attached.
		box = element.renderable as Renderable;
		notePressable(box);
		return () => {
			box = null;
			endPress();
		};
	});

	function endPress() {
		pressed = null;
		options().onPressEnd?.();
	}

	return {
		after(merged: Props): Props {
			const { focusableWhenDisabled = false, item = false } = options();
			const isWithOuter = isOuterDisabled(merged);
			const disabled = options().disabled || isWithOuter;
			// Boundary: the merged props are the box's options and the part's `onPress`.
			const { onPress, ...props } = merged as Props & PressHandlers;
			const { onKeyDown, onMouseDown, onMouseUp, onMouseOut } = props;
			// `false` is a part that never takes focus. One that takes none only while it is off says nothing.
			let { focusable } = props;
			if (focusable !== false) {
				const isKept =
					focusableWhenDisabled || ((inComposite || isWithOuter) && focusable === true);
				focusable = !disabled || isKept || undefined;
			}
			return {
				...props,
				...boxProps,
				...(disabled ? disabledProps : undefined),
				focusable,
				onKeyDown(key: SohedraEvent<KeyEvent>) {
					onKeyDown?.(key);
					const pressKey = readPressKey(key);
					if (disabled || key.sohedraHandlerPrevented || !pressKey) return;
					if (item && key.defaultPrevented) return;
					// A held key presses once, where the terminal tells a repeat from a press.
					if (key.repeated) return;
					key.preventDefault();
					// A popup that is opened in an item lies elsewhere.
					const isInItem = !!inItem?.box && isWithin(box?.parent ?? null, inItem.box);
					onPress?.(key);
					if (isInItem && !key.propagationStopped && !key.sohedraHandlerPrevented) {
						inItem.press(key);
					}
				},
				onMouseDown(event: SohedraEvent<MouseEvent>) {
					onMouseDown?.(event);
					if (event.sohedraHandlerPrevented) return;
					const { onPressStart } = options();
					const starts = onPressStart ? onPressStart(event.button) : event.button === 0;
					pressed = starts ? { event, before: app.last } : null;
				},
				onMouseUp(event: SohedraEvent<MouseEvent>) {
					onMouseUp?.(event);
					const isPress =
						pressed !== null &&
						isCurrent() &&
						event.button === 0 &&
						box !== null &&
						isMouseOver(event, box);
					endPress();
					if (isPress && !disabled && !event.sohedraHandlerPrevented) {
						onPress?.(event);
					}
				},
				onMouseOut(event: MouseEvent) {
					onMouseOut?.(event);
					// OpenTUI also says so when the mouse goes from a text in the box to its padding.
					if (box === null || !isMouseOver(event, box)) {
						endPress();
					}
				},
			};
		},
	};
}
