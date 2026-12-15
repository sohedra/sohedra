import type { LynxKeyEvent, LynxTouchEvent } from "@sohedra/lynx/elements";
import { pressesOnKey } from "@sohedra/primitives-core/foundation/press";

import { readPressKey } from "../press/index.js";
import { InCompositeContext } from "./button-context.js";
import type { Button, ButtonOptions } from "./button-types.js";

/**
 * Button semantics on Lynx: a tap presses it, and so do Enter and Space where a keyboard reaches
 * it (a desktop). Whether a press counts is the part's intent's to decide.
 */
export function useButton(buttonOptions: () => ButtonOptions): Button {
	const inComposite = InCompositeContext.current();

	function ontap(event: LynxTouchEvent) {
		buttonOptions().onPress(event, { keyboard: false });
	}

	function onkeydown(event: LynxKeyEvent) {
		const { composite = inComposite, onPress } = buttonOptions();
		const pressKey = readPressKey(event);
		if (!pressKey || !pressesOnKey(pressKey, "whole", { native: false, composite })) return;
		onPress(event, { keyboard: true });
	}

	return {
		get props() {
			const { disabled, focusableWhenDisabled = false } = buttonOptions();
			return { focusable: !disabled || focusableWhenDisabled, ontap, onkeydown };
		},
	};
}
