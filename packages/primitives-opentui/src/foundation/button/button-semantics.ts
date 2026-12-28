import type { KeyEvent, MouseEvent, Renderable } from "@opentui/core";
import type { SohedraEvent } from "@sohedra/primitives-core/foundation/kernel";
import { useRenderer } from "@sohedra/svelte-opentui";
import type { OpenTUIElement } from "@sohedra/svelte-opentui/elements";

import { attachmentProps, isMouseOver, isWithin, lastPress, type Props } from "../kernel/index.js";
import { readPressKey } from "../press/index.js";
import { InCompositeContext, InItemContext, InLabelContext } from "./button-context.js";
import type { Button, ButtonOptions, PressHandlers } from "./button-types.js";

/**
 * Button semantics in the terminal: Enter, Space and a click with the main button call the box's
 * `onPress`, the user's handler and then the part's. OpenTUI has no click event, so a press counts
 * when it begins on the box and ends on it. Nothing presses a disabled one.
 */
export function useButton(options: () => ButtonOptions): Button {
	const inComposite = InCompositeContext.current();
	const inLabel = InLabelContext.current();
	const inItem = InItemContext.current();
	const ownPress =
		inLabel &&
		attachmentProps((element: OpenTUIElement) => {
			inLabel.add(element);
			return () => inLabel.delete(element);
		});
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
			const { disabled, focusableWhenDisabled = false, item = false } = options();
			// Boundary: the merged props are the box's options and the part's `onPress`.
			const { onPress, ...props } = merged as Props & PressHandlers;
			const { onKeyDown, onMouseDown, onMouseUp, onMouseOut } = props;
			return {
				...props,
				...boxProps,
				...ownPress,
				// A toolbar's button rendered as this one says whether it takes focus while it is disabled.
				focusable: !disabled || focusableWhenDisabled || (inComposite && props.focusable === true),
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
					if (isPress && !disabled && !event.sohedraHandlerPrevented) onPress?.(event);
				},
				onMouseOut(event: MouseEvent) {
					onMouseOut?.(event);
					// OpenTUI also says so when the mouse goes from a text in the box to its padding.
					if (box === null || !isMouseOver(event, box)) endPress();
				},
			};
		},
	};
}
