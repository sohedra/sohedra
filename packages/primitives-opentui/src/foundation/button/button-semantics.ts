import type { KeyEvent, MouseEvent } from "@opentui/core";
import { pressesOnKey } from "@sohedra/primitives-core/foundation/press";

import { readPressKey } from "../press/index.js";
import { InCompositeContext } from "./button-context.js";
import type { Button, ButtonOptions } from "./button-types.js";

/**
 * Button semantics in the terminal: Enter and Space press it, and so does a main-button click that
 * ends on the box it began on; leaving the box ends the press. Whether a press counts is the
 * part's intent's to decide.
 */
export function useButton(buttonOptions: () => ButtonOptions): Button {
	const inComposite = InCompositeContext.current();
	let pressed = false;

	function onKeyDown(key: KeyEvent) {
		const { composite = inComposite, onPress } = buttonOptions();
		const pressKey = readPressKey(key);
		if (!pressKey || !pressesOnKey(pressKey, "whole", { native: false, composite })) return;
		key.preventDefault();
		onPress(key, { keyboard: true });
	}

	function onMouseDown(event: MouseEvent) {
		const { onPressStart } = buttonOptions();
		pressed = onPressStart ? onPressStart(event.button) : event.button === 0;
	}

	function onMouseUp(event: MouseEvent) {
		if (pressed && event.button === 0) buttonOptions().onPress(event, { keyboard: false });
		onMouseOut();
	}

	function onMouseOut() {
		pressed = false;
		buttonOptions().onPressEnd?.();
	}

	return {
		get props() {
			const { disabled, focusableWhenDisabled = false } = buttonOptions();
			return {
				focusable: !disabled || focusableWhenDisabled,
				onKeyDown,
				onMouseDown,
				onMouseUp,
				onMouseOut,
			};
		},
	};
}
