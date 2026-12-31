import type { MouseEvent, Renderable } from "@opentui/core";
import {
	createChangeEventDetails,
	REASONS,
	watch,
} from "@sohedra/primitives-core/foundation/kernel";
import type { ListTriggerPress } from "@sohedra/primitives-core/foundation/list";
import { useRenderer } from "@sohedra/svelte-opentui";

import type { PressEvent } from "../button/index.js";
import { holdPress, isMouseOver, type Props, startPress } from "../kernel/index.js";
import type { ListTriggerPressView } from "./list-types.js";

/**
 * A list popup's trigger press: the mouse opens the list as its button goes down, to be dragged onto an item,
 * and its release outside the trigger and the popup closes it again. A key presses as on any button. Returns
 * the trigger's props. Call it while the part starts.
 */
export function useListTriggerPress(view: ListTriggerPressView): Props {
	const renderer = useRenderer();
	const { gesture } = view;
	/** Whether the press that opened the popup is still held. */
	let isHeld = false;
	/** What the last mouse press acts on. */
	let actsOn: ListTriggerPress["press"] = "mousedown";
	/** Ends what {@link holdPress} began for the last press. */
	let endHold = () => {};

	function pressTrigger(event: PressEvent, press: ListTriggerPress["press"]) {
		const { popup, triggerElement } = view;
		const next = view.pressOpen({ press, isAnchor: popup.anchorElement === triggerElement });
		if (next === null || !triggerElement) return;
		const isKey = "name" in event;
		if (!popup.open) {
			popup.setOpenMethod(isKey ? "keyboard" : "mouse");
		}
		const trigger = view.changeTrigger?.() ?? triggerElement;
		popup.setOpen(next, createChangeEventDetails(REASONS.triggerPress, event, trigger), {
			eventType: press,
			keyboardClick: isKey,
		});
	}
	// A popup that closed no longer waits for that press to end. A menu's gesture does: it may be a menubar's.
	watch(
		() => view.popup.open,
		(open) => {
			if (!open && !gesture) {
				isHeld = false;
			}
		},
		{ lazy: true },
	);

	return {
		onMouseDown(event: MouseEvent) {
			if (event.button !== 0) return;
			startPress(renderer, event);
			endHold();
			endHold = holdPress(renderer, event);
			actsOn = gesture?.pressEvent() ?? "mousedown";
			isHeld = gesture ? gesture.pressBegan() : !view.popup.open;
			if (actsOn === "mousedown") {
				pressTrigger(event, "mousedown");
			}
		},
		onMouseUp(event: MouseEvent) {
			if (!isHeld) return;
			isHeld = false;
			const boxes = [view.triggerElement, view.popup.positionerElement];
			// Boundary: both are boxes, or what a `render` snippet put in their place.
			const isOn = boxes.some((box) => box && isMouseOver(event, box.renderable as Renderable));
			view.releasePress(event, { outside: !isOn });
		},
		onPress(event: PressEvent) {
			if ("name" in event || actsOn === "click") {
				pressTrigger(event, "click");
			}
		},
	};
}
