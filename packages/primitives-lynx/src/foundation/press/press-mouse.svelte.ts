import { type LynxMouseEvent, page } from "@sohedra/svelte-lynx";
import { on } from "svelte/events";

import { isPhone, MAIN_BUTTON, type Props } from "../kernel/index.js";
import { isPressTaken, takePress } from "./press-taken.js";
import type { MousePress } from "./press-types.js";

/** The press the mouse holds now. There is one mouse. */
let held: MousePress | null = null;
/** How many parts on the page take such a press. */
let parts = 0;
let stopListening: (() => void) | null = null;

function endHeld(event: LynxMouseEvent): void {
	const press = held;
	held = null;
	press?.end(event);
}

const isMainDown = ({ buttons }: LynxMouseEvent) => (buttons & MAIN_BUTTON) !== 0;

// Lynx tells of no release outside the window: the next press or move ends that one.
function onmousedown(event: LynxMouseEvent): void {
	if (event.buttons === MAIN_BUTTON) {
		endHeld(event);
	}
}
function onmousemove(event: LynxMouseEvent): void {
	if (isMainDown(event)) {
		held?.move(event);
	} else {
		endHeld(event);
	}
}
function onmouseup(event: LynxMouseEvent): void {
	if (!isMainDown(event)) {
		endHeld(event);
	}
}

/** The page hears where the mouse goes and lets go, also off the part, once for all of them. */
function listen(): () => void {
	parts += 1;
	if (parts === 1) {
		const offs = [
			on(page, "mousedown", onmousedown, { capture: true }),
			on(page, "mousemove", onmousemove, { capture: true }),
			on(page, "mouseup", onmouseup, { capture: true }),
		];
		stopListening = () => {
			for (const off of offs) {
				off();
			}
		};
	}
	return () => {
		parts -= 1;
		if (parts === 0) {
			stopListening?.();
		}
	};
}

/**
 * A press of the mouse's main button that a part keeps wherever the mouse goes, up to its release: a desktop
 * tells of no touch. Returns the part's props. Call it while the part starts.
 */
export function useMousePress(press: MousePress & { start(event: LynxMouseEvent): void }): Props {
	if (isPhone()) return {};
	// While the part is there, the page listens for it.
	$effect(listen);
	return {
		onmousedown(event: LynxMouseEvent) {
			if (event.buttons !== MAIN_BUTTON || isPressTaken(event)) return;
			held = press;
			press.start(event);
			takePress(event);
		},
	};
}
