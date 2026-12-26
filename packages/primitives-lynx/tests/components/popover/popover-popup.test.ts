// Popover.Popup on Lynx: passes its state to its children, and stays while it animates out.
import { fireEvent, render, screen, userEvent } from "@sohedra/svelte-lynx/testing";
import { describe, expect, it, vi } from "vitest";

import { startTransitions } from "../../kit/kit-animations.js";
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
		startTransitions();
		await userEvent.tap(screen.getByTestId("outside"));
		expect(popup).toBeOnTheScreen();
		expect(popup.attribute("class")).toContain("ui-closed");
		expect(popup.attribute("class")).toContain("ui-ending-style");
		await fireEvent(popup, "transitionend");
		await expect.poll(() => screen.queryByTestId("popup-state")).toBeNull();
	});

	it("tells that the open is complete once its transition ended", async () => {
		const onOpenChangeComplete = vi.fn();
		await render(PopoverParts, { props: { onOpenChangeComplete } });
		startTransitions();
		await openOuter();
		await new Promise((resolve) => setTimeout(resolve, 60));
		expect(onOpenChangeComplete).not.toHaveBeenCalled();
		await fireEvent(screen.getByTestId("popup-state").parent!, "transitionend");
		await expect.poll(() => onOpenChangeComplete.mock.calls).toEqual([[true]]);
	});
});
