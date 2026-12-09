// Typeahead through a Menu: a typed character highlights the first item whose label starts with
// it, reports the keydown that matched, and skips an item hidden with `visibility: hidden`.

import { describe, expect, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import { page, userEvent } from "vitest/browser";

import ListMenu from "../list/fixtures/list-menu.svelte";

async function openWithClick() {
	await userEvent.click(page.getByRole("button", { name: "Toggle" }));
	await expect.element(page.getByTestId("popup")).toHaveFocus();
}

describe("useTypeahead", () => {
	it("passes the matching keydown event to onItemHighlighted", async () => {
		const onItemHighlighted = vi.fn();
		await render(ListMenu, { rootProps: { onItemHighlighted } });

		await openWithClick();
		await userEvent.keyboard("t");

		await expect.poll(() => onItemHighlighted).toHaveBeenCalledTimes(1);
		const [item, details] = onItemHighlighted.mock.lastCall ?? [];
		expect(item).toBe(page.getByTestId("item-1").element());
		expect(details.reason).toBe("keyboard");
		expect(details.event.type).toBe("keydown");
		expect(details.event.key).toBe("t");
	});

	it("skips visibility:hidden items when matching", async () => {
		await render(ListMenu, {
			items: [
				{ label: "apple", style: "visibility: hidden" },
				{ label: "apricot" },
				{ label: "banana" },
			],
		});

		await openWithClick();
		await userEvent.keyboard("a");

		await expect.element(page.getByTestId("item-1")).toHaveFocus();
		await expect.element(page.getByTestId("item-0")).not.toHaveAttribute("data-highlighted");
	});
});
