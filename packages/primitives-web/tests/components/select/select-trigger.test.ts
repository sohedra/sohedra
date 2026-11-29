// Select.Trigger: the release of a press that opened the select, and the document listener that
// waits for it.
import { describe, expect, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import { page, userEvent } from "vitest/browser";

import { dispatch } from "../../kit/kit-events.js";
import { holdPointer } from "../../kit/kit-pointer.js";
import SelectDemo from "./fixtures/select-demo.svelte";

describe("Select.Trigger", () => {
	describe("a press that opens the select", () => {
		it("ignores a later release elsewhere after a fast click opened it", async () => {
			const onOpenChange = vi.fn();
			await render(SelectDemo, { rootProps: { onOpenChange } });
			const trigger = page.getByRole("combobox");
			// A trackpad tap: the press and its release in one task, which a real pointer can't time.
			dispatch(trigger, "mousedown", { button: 0 });
			dispatch(trigger, "mouseup", { button: 0 });
			await expect.element(page.getByRole("listbox")).toBeVisible();
			onOpenChange.mockClear();

			// A release with no press of its own, away from the trigger.
			dispatch(document.body, "mouseup", { clientX: 600, clientY: 600 });
			await new Promise((resolve) => setTimeout(resolve, 20));

			await expect.element(page.getByRole("listbox")).toBeVisible();
			expect(onOpenChange).not.toHaveBeenCalled();
		});

		it("ignores a held press released after the select closed and opened again", async () => {
			const onOpenChange = vi.fn();
			// Not modal, so the pointer can move to an outside button while the select is open.
			await render(SelectDemo, { rootProps: { onOpenChange, modal: false } });
			const trigger = page.getByRole("combobox");
			await userEvent.hover(trigger);
			const press = await holdPointer();
			await expect.element(page.getByRole("listbox")).toBeVisible();

			await userEvent.keyboard("{Escape}");
			await expect.element(trigger).toHaveAttribute("aria-expanded", "false");
			await userEvent.keyboard("{ArrowDown}");
			await expect.element(page.getByRole("listbox")).toBeVisible();
			onOpenChange.mockClear();

			await userEvent.hover(page.getByRole("button", { name: "Outside" }));
			await press.release();

			await expect.element(page.getByRole("listbox")).toBeVisible();
			expect(onOpenChange).not.toHaveBeenCalled();
		});
	});
});
