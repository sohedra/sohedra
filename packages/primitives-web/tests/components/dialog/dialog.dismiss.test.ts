// A dialog's dismissal by an outside press: where the press lands decides whether it closes.

import { describe, expect, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import { page } from "vitest/browser";

import DialogDemo from "./fixtures/dialog-demo.svelte";

describe("Dialog", () => {
	describe("an outside press", () => {
		// Synthetic: no real input targets the document itself (Firefox on Windows sends such a
		// pointer event).
		it("closes on a press whose target is the document, without throwing", async () => {
			const onOpenChange = vi.fn();
			const errors: unknown[] = [];
			const onError = (event: ErrorEvent) => errors.push(event.error);
			window.addEventListener("error", onError);
			await render(DialogDemo, { rootProps: { defaultOpen: true, onOpenChange } });
			await expect.element(page.getByRole("dialog")).toBeVisible();

			document.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, button: 0 }));
			document.dispatchEvent(new MouseEvent("mousedown", { bubbles: true, button: 0 }));
			document.dispatchEvent(new PointerEvent("pointerup", { bubbles: true, button: 0 }));
			document.dispatchEvent(new MouseEvent("mouseup", { bubbles: true, button: 0 }));
			document.dispatchEvent(new MouseEvent("click", { bubbles: true, button: 0, detail: 1 }));

			window.removeEventListener("error", onError);
			await expect.poll(() => page.getByRole("dialog").query()).toBe(null);
			expect(errors).toEqual([]);
			expect(onOpenChange).toHaveBeenCalledWith(
				false,
				expect.objectContaining({ reason: "outside-press" }),
			);
		});
	});
});
