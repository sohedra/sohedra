// Popover.Popup on Lynx: passes its state to its children, and stays while it animates out.
import {
	fireEvent,
	hostApp,
	render,
	screen,
	userEvent,
	type ScreenElement,
} from "@sohedra/svelte-lynx/testing";
import { describe, expect, it } from "vitest";

import { openOuter } from "../../kit/kit-popover.js";
import PopoverParts from "./fixtures/popover-parts.svelte";

/** Has Lynx start a transition of `element` with its next update, as it tells of one. */
function startTransition(element: ScreenElement): void {
	hostApp.answer("boundingClientRect", () => {
		void fireEvent(element, "transitionstart");
		return { left: 0, top: 0, right: 10, bottom: 10, width: 10, height: 10 };
	});
}

describe("Popover.Popup", () => {
	it("passes its state to its children", async () => {
		await render(PopoverParts);
		await openOuter();
		expect(screen.getByTestId("popup-state")).toHaveTextContent("open");
	});

	it("stays mounted with its ending class until its exit transition ends", async () => {
		await render(PopoverParts);
		await openOuter();
		const popup = screen.getByTestId("popup-state").parent!;
		expect(popup.attribute("class")).toBe("ui-open ui-side-bottom ui-align-center");
		startTransition(popup);
		await userEvent.tap(screen.getByTestId("outside"));
		expect(popup).toBeOnTheScreen();
		expect(popup.attribute("class")).toContain("ui-closed");
		expect(popup.attribute("class")).toContain("ui-ending-style");
		await fireEvent(popup, "transitionend");
		await expect.poll(() => screen.queryByTestId("popup-state")).toBeNull();
	});
});
