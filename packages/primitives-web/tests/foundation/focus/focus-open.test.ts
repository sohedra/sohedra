// A trigger's opening on keyboard focus (`useFocusOpen`), through a PreviewCard: returning to the
// page doesn't open a card whose trigger had focus when the window lost it.
import { describe, expect, it } from "vitest";
import { render } from "vitest-browser-svelte";
import { page, userEvent } from "vitest/browser";

import PreviewCardDemo from "../../components/preview-card/fixtures/preview-card-demo.svelte";
import { dispatch } from "../../kit/kit-events.js";
import { settle } from "../../kit/kit-frames.js";
import { rest, useFakeTime } from "../../kit/kit-time.js";

describe("useFocusOpen", () => {
	useFakeTime();

	// The card's trigger becomes its anchor when it opens and stays it after the close, so the card
	// opens and closes once through its bound `open` first. A key first, for `:focus-visible`.
	it("does not reopen when focus is restored after leaving the tab", async () => {
		await userEvent.keyboard("{Escape}");
		const screen = await render(PreviewCardDemo, {
			open: true,
			triggerProps: { href: "#", delay: 100 },
		});
		await screen.rerender({ open: false });
		const trigger = page.getByTestId("trigger").element() as HTMLElement;

		trigger.focus();
		await settle();
		// The window losing focus and the trigger getting it back: no input here leaves the tab.
		window.dispatchEvent(new Event("blur"));
		dispatch(trigger, "focus");
		await rest(200);

		expect(page.getByTestId("popup").query()).toBe(null);
	});
});
