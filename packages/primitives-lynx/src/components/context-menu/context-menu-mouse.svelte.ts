import type { ContextMenuTriggerStore } from "@sohedra/primitives-core/context-menu";
import { createChangeEventDetails, REASONS } from "@sohedra/primitives-core/foundation/kernel";
import type { MenuRootView } from "@sohedra/primitives-core/menu";
import { type LynxElement, type LynxMouseEvent, page } from "@sohedra/svelte-lynx";
import { on } from "svelte/events";

import {
	attachmentProps,
	isPhone,
	lynxPlatform,
	type LynxTypes,
	type Props,
	RIGHT_BUTTON,
	sameEvent,
} from "../../foundation/kernel/index.js";

/** The clicks a trigger took, so that one around it leaves them alone. */
const taken = new WeakSet<object>();

/** Whether the mouse is on `element`, also when something covers it there. */
async function isOver(element: LynxElement, { pageX, pageY }: LynxMouseEvent): Promise<boolean> {
	const box = await element.invoke("boundingClientRect").catch(() => null);
	if (!box) return false;
	return pageX >= box.left && pageX <= box.right && pageY >= box.top && pageY <= box.bottom;
}

/**
 * A desktop's right click on a context menu's trigger: it opens the menu as the button goes down, moves an
 * open one, and closes it elsewhere. Held, it goes on to an item. Returns the trigger's props. Call it while
 * the trigger starts.
 */
export function useRightClick(
	trigger: ContextMenuTriggerStore<LynxTypes>,
	menu: MenuRootView<LynxTypes>,
): Props {
	if (isPhone()) return {};
	const { popup } = menu;
	const { contains } = lynxPlatform.tree;
	let element: LynxElement | null = null;
	/** Whether the right button is down. */
	let isDown = false;
	/** Whether that press opened the menu: its release alone may take that back. */
	let isHeld = false;

	function open(event: LynxMouseEvent) {
		popup.setOpenMethod("mouse");
		const details = createChangeEventDetails<typeof REASONS.triggerPress, {}, LynxTypes>(
			REASONS.triggerPress,
			event,
		);
		trigger.rightClicked({ x: event.pageX, y: event.pageY }, details, { eventType: "click" });
		isHeld = isDown;
		// A quick click on an open menu's trigger is over before Lynx has said that it was on that.
		if (!isDown) {
			release(event);
		}
	}
	/** Whether `target` is in the menu or in one of its submenus. */
	function isInMenus(target: LynxElement | null): boolean {
		const nested = popup.tree?.children(popup.nodeId) ?? [];
		return [popup, ...nested.map(({ context }) => context)].some((each) =>
			contains(each?.popupElement, target),
		);
	}

	function release(event: LynxMouseEvent) {
		const { target } = event;
		trigger.released({ target, rootOwnerId: isInMenus(target) ? menu.rootId : null }, event);
	}

	// While the menu is open it covers the trigger, and its button may still be down.
	$effect(() => {
		if (!popup.open) return;
		const offPress = on(
			page,
			"mousedown",
			(event: LynxMouseEvent) => {
				const { target } = event;
				if (event.buttons !== RIGHT_BUTTON) return;
				isDown = true;
				isHeld = false;
				if (isInMenus(target)) return;
				void isOver(element!, event).then((over) => {
					if (over) {
						open(event);
					} else {
						const facts = { eventType: "mousedown", pressBacked: true, ignored: false } as const;
						popup.dismiss.wholePress({ event, target, ...facts }, "mouse");
					}
				});
			},
			{ capture: true },
		);
		// On its way up, as an item it is let go on answers it first.
		const offRelease = on(page, "mouseup", (event: LynxMouseEvent) => {
			if (event.button !== RIGHT_BUTTON) return;
			isDown = false;
			if (isHeld) {
				release(event);
			}
			isHeld = false;
		});
		return () => {
			offPress();
			offRelease();
		};
	});

	return {
		onmousedown(event: LynxMouseEvent) {
			// A trigger around this one leaves the click to it.
			const press = sameEvent(event);
			if (event.buttons !== RIGHT_BUTTON || menu.disabled || taken.has(press)) return;
			taken.add(press);
			isDown = true;
			open(event);
		},
		...attachmentProps((node) => {
			element = node;
			return () => (element = null);
		}),
	};
}
