// A popup's focus on Lynx: a phone's screen reader or keyboard goes into it, and back once it is gone.
import { fireEvent, hostApp, render, screen, userEvent } from "@sohedra/svelte-lynx/testing";
import { describe, expect, it, vi } from "vitest";

import FocusPopup from "./fixtures/focus-popup.svelte";

const byId = (id: string) => screen.getByTestId(id);
const tap = (id: string) => userEvent.tap(byId(id));
/** Longer than a phone's screen reader needs; an event then hands over what a timer asked of Lynx. */
async function settle() {
	await new Promise((resolve) => setTimeout(resolve, 150));
	await fireEvent(byId("page"), "layoutchange");
}

/** The page on a phone, and where focus went, each move as `<method>:<element>`. */
async function draw(props: Record<string, unknown> = {}) {
	const moves: string[] = [];
	await render(FocusPopup, { props });
	hostApp.answer("focus", (_params, element) => {
		if (element.tag !== "input") throw new Error("a phone focuses no view");
		moves.push(`focus:${String(element.attribute("data-testid"))}`);
	});
	hostApp.answer("requestAccessibilityFocus", (_params, element) => {
		moves.push(`reader:${String(element.attribute("data-testid"))}`);
	});
	return moves;
}

/** How long after `act` focus moved to `place`, in ms: a phone's screen reader needs 100. */
async function timeTo(act: () => Promise<unknown>, moves: string[], place: string) {
	const start = performance.now();
	await act();
	await vi.waitFor(async () => {
		await fireEvent(byId("page"), "layoutchange");
		expect(moves).toEqual([place]);
	});
	return performance.now() - start;
}

describe("a popup's focus", () => {
	it("goes to its first text, once the popup has settled", async () => {
		const moves = await draw();
		const time = await timeTo(() => tap("trigger"), moves, "reader:title");
		expect(time).toBeGreaterThanOrEqual(99);
	});

	it("goes back to the trigger once the popup is gone", async () => {
		const moves = await draw({ initialFocus: false });
		await tap("trigger");
		await settle();
		const time = await timeTo(() => tap("close"), moves, "reader:trigger");
		expect(time).toBeGreaterThanOrEqual(99);
		expect(screen.queryByTestId("popup")).toBeNull();
	});

	it("goes to a text field that is named, which opens its keyboard", async () => {
		const moves = await draw({ toField: true });
		await tap("trigger");
		await settle();
		expect(moves).toEqual(["focus:field"]);
	});

	it("goes nowhere for `false`", async () => {
		const moves = await draw({ initialFocus: false, finalFocus: false });
		await tap("trigger");
		await settle();
		await tap("close");
		await settle();
		expect(moves).toEqual([]);
	});

	it("tells `initialFocus` and `finalFocus` that a finger did it", async () => {
		const initialFocus = vi.fn(() => false);
		const finalFocus = vi.fn(() => false);
		await draw({ initialFocus, finalFocus });
		await tap("trigger");
		await settle();
		await tap("close");
		expect(initialFocus).toHaveBeenCalledExactlyOnceWith("touch");
		expect(finalFocus).toHaveBeenCalledExactlyOnceWith("touch");
	});
});

describe("a modal popup", () => {
	it("keeps the screen reader, also in a popup inside it", async () => {
		await draw({ modal: true });
		await tap("trigger");
		const isKept = (id: string) => byId(id).attribute("accessibility-exclusive-focus");
		expect(isKept("popup")).toBe(true);
		await tap("inner-trigger");
		expect(isKept("inner")).toBe(true);
	});

	it("lets the screen reader out of one that isn't modal", async () => {
		await draw();
		await tap("trigger");
		expect(byId("popup").attribute("accessibility-exclusive-focus")).toBeUndefined();
	});
});
