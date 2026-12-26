import type { KeyEvent, MouseEvent, Renderable } from "@opentui/core";
import type { SohedraEvent } from "@sohedra/primitives-core/foundation/kernel";
import { pressesOnKey } from "@sohedra/primitives-core/foundation/press";
import type { OpenTUIElement } from "@sohedra/svelte-opentui/elements";

import { attachmentProps, type Props } from "../kernel/index.js";
import { readPressKey } from "../press/index.js";
import { InCompositeContext } from "./button-context.js";
import type { Button, ButtonOptions, PressHandlers } from "./button-types.js";

/** Whether the mouse is on `box`. */
function isOver(box: Renderable, { x, y }: MouseEvent): boolean {
	return x >= box.x && x < box.x + box.width && y >= box.y && y < box.y + box.height;
}

/**
 * Button semantics in the terminal: Enter, Space and a click with the main button call the box's
 * `onPress`, the user's handler and then the part's. OpenTUI has no click event, so a press counts
 * when it begins on the box and ends on it. Nothing presses a disabled one.
 */
export function useButton(options: () => ButtonOptions): Button {
	const inComposite = InCompositeContext.current();
	let box: Renderable | null = null;
	let pressed = false;

	const boxProps = attachmentProps((element: OpenTUIElement) => {
		// Boundary: a pressable part is a box, which has its renderable once attached.
		box = element.renderable as Renderable;
		return () => {
			box = null;
		};
	});

	function endPress() {
		pressed = false;
		options().onPressEnd?.();
	}

	return {
		after(merged: Props): Props {
			const { disabled, focusableWhenDisabled = false, composite = inComposite } = options();
			// Boundary: the merged props are the box's options and the part's `onPress`.
			const { onPress, ...props } = merged as Props & PressHandlers;
			const { onKeyDown, onMouseDown, onMouseUp, onMouseOut } = props;
			return {
				...props,
				...boxProps,
				focusable: !disabled || focusableWhenDisabled,
				onKeyDown(key: SohedraEvent<KeyEvent>) {
					onKeyDown?.(key);
					const pressKey = readPressKey(key);
					if (disabled || key.sohedraHandlerPrevented || !pressKey) return;
					// A held key presses once, where the terminal tells a repeat from a press.
					if (key.repeated) return;
					if (!pressesOnKey(pressKey, "whole", { native: false, composite })) return;
					key.preventDefault();
					onPress?.(key);
				},
				onMouseDown(event: SohedraEvent<MouseEvent>) {
					onMouseDown?.(event);
					if (event.sohedraHandlerPrevented) return;
					const { onPressStart } = options();
					pressed = onPressStart ? onPressStart(event.button) : event.button === 0;
				},
				onMouseUp(event: SohedraEvent<MouseEvent>) {
					onMouseUp?.(event);
					const isPress = pressed && event.button === 0 && box !== null && isOver(box, event);
					endPress();
					if (isPress && !disabled && !event.sohedraHandlerPrevented) onPress?.(event);
				},
				onMouseOut(event: MouseEvent) {
					onMouseOut?.(event);
					endPress();
				},
			};
		},
	};
}
