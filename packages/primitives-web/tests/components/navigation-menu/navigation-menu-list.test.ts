// NavigationMenu.List: vertical keys staying inside it, and arrow navigation after an item is removed.
import { describe, expect, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import { page } from "vitest/browser";

import { dispatch } from "../../kit/kit-events.js";
import { settle } from "../../kit/kit-frames.js";
import { focusVisibly } from "../../kit/kit-keyboard.js";
import NavigationMenuListCases from "./fixtures/navigation-menu-list-cases.svelte";
import NavigationMenuPartErrors from "./fixtures/navigation-menu-part-errors.svelte";

describe("NavigationMenu.List", () => {
	it("throws a descriptive error when rendered outside <NavigationMenu.Root>", async () => {
		const errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});

		try {
			await expect(render(NavigationMenuPartErrors, { variant: "list" })).rejects.toThrow(
				"Sohedra: <NavigationMenu.List> must be placed within <NavigationMenu.Root>.",
			);
		} finally {
			errorSpy.mockRestore();
		}
	});

	it("stops vertical navigation keys from escaping the list", async () => {
		const handleKeyDown = vi.fn();

		await render(NavigationMenuListCases, { variant: "vertical", onOuterKeyDown: handleKeyDown });

		const trigger = page.getByRole("button", { name: "Item" }).element();
		focusVisibly(trigger);
		dispatch(trigger, "keydown", { key: "ArrowUp" });
		dispatch(trigger, "keydown", { key: "ArrowDown" });

		expect(handleKeyDown.mock.calls.length).toBe(0);

		dispatch(trigger, "keydown", { key: "PageDown" });

		expect(handleKeyDown.mock.calls.length).toBe(1);
	});

	describe("item removal", () => {
		it("navigates from the focused trigger after an earlier item is removed", async () => {
			const view = await render(NavigationMenuListCases, { variant: "removal", showFirst: true });

			const first = page.getByTestId("first").element();
			focusVisibly(first);

			await settle();

			dispatch(first, "keydown", { key: "ArrowRight" });
			await settle();

			const middle = page.getByTestId("middle").element();
			dispatch(middle, "keydown", { key: "ArrowRight" });
			await settle();

			const last = page.getByTestId("last").element();
			expect(last).toHaveFocus();

			await view.rerender({ showFirst: false });

			dispatch(last, "keydown", { key: "ArrowLeft" });
			await settle();

			expect(middle).toHaveFocus();
		});
	});
});
