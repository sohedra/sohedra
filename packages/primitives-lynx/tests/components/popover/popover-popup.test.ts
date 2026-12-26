// Popover.Popup on Lynx: passes its state to its children, and stays while it animates out.
import { fireEvent, render, screen, userEvent } from "@sohedra/svelte-lynx/testing";
import { describe, expect, it } from "vitest";

import { startTransition } from "../../kit/kit-animations.js";
import { openOuter } from "../../kit/kit-popover.js";
import PopoverParts from "./fixtures/popover-parts.svelte";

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
