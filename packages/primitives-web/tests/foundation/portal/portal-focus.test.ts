// A non-modal popup's portal keeps its content out of the tab order once focus left it for
// another element, and puts it back as soon as focus enters again, with or without a related target.
import { describe, expect, it } from "vitest";
import { render } from "vitest-browser-svelte";

import { dispatch } from "../../kit/kit-events.js";
import FocusPopover from "../focus/fixtures/focus-popover.svelte";

describe("the portal of a non-modal popover", () => {
	async function setup() {
		const screen = await render(FocusPopover, { open: true });
		const child = screen.getByTestId("child");
		await expect.element(child).toHaveFocus();
		return { anchor: screen.getByTestId("anchor").element(), child };
	}

	// Focus events are sent: the move is the one a popup in a sibling portal makes when it returns
	// focus after its focused element was removed (no related target), which no input can produce.
	it("puts its content back in the tab order when focus enters again without a related target", async () => {
		const { anchor, child } = await setup();
		// Focus leaves for the trigger, which keeps the popover open.
		dispatch(child, "focusout", { relatedTarget: anchor });
		await expect.element(child).toHaveAttribute("tabindex", "-1");

		dispatch(child, "focusin", { relatedTarget: null });

		await expect.element(child).toHaveAttribute("tabindex", "0");
		await expect.element(child).not.toHaveAttribute("data-tabindex");
	});

	it("keeps its content in the tab order when focus leaves without a related target", async () => {
		const { child } = await setup();

		dispatch(child, "focusout", { relatedTarget: null });

		await expect.element(child).toHaveAttribute("tabindex", "0");
		await expect.element(child).not.toHaveAttribute("data-tabindex");
	});
});
