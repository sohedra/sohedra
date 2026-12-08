// PreviewCard.Trigger: the error outside a Root without a handle, and no reopening when the window
// gets focus back after an Escape.
import { describe, expect, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import { page, userEvent } from "vitest/browser";

import { PreviewCard } from "#lib/components/preview-card/index.js";

import { settle } from "../../kit/kit-frames.js";
import PreviewCardDemo from "./fixtures/preview-card-demo.svelte";

describe("PreviewCard.Trigger", () => {
	it("throws without PreviewCard.Root or a handle", async () => {
		const errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});

		try {
			await expect(render(PreviewCard.Trigger as never)).rejects.toThrow(
				"Sohedra: <PreviewCard.Trigger> must be placed within <PreviewCard.Root> or given a handle.",
			);
		} finally {
			errorSpy.mockRestore();
		}
	});

	it("stays closed when focus comes back to it after the window lost it, once the card unmounted", async () => {
		await userEvent.keyboard("{Escape}");
		await render(PreviewCardDemo, { triggerProps: { href: "#", delay: 0 } });
		const trigger = page.getByTestId("trigger").element() as HTMLElement;
		// WebKit's Tab skips links: a script focus, after the key pressed first.
		trigger.focus();
		await page.getByText("Content", { exact: true }).findElement();
		await userEvent.keyboard("{Escape}");
		await expect.poll(() => page.getByText("Content", { exact: true }).query()).toBe(null);

		// Synthetic: leaving the window blurs the trigger, then the window, while the trigger stays
		// the active element; coming back focuses the window, then the trigger.
		trigger.dispatchEvent(new FocusEvent("blur"));
		window.dispatchEvent(new FocusEvent("blur"));
		window.dispatchEvent(new FocusEvent("focus"));
		trigger.dispatchEvent(new FocusEvent("focus"));
		await settle();

		expect(page.getByText("Content", { exact: true }).query()).toBe(null);
	});
});
