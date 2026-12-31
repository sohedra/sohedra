// Menu.Root pointer and touch: triggers a menu item and closes the menu on click, drag, release;
// closes the menu on click, drag outside, release; highlights an item on mouse move by default;
// does not highlight items from mouse movement when disabled; does not highlight submenu triggers…

import { REASONS } from "@sohedra/primitives-core/foundation/kernel";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import { page, server, userEvent } from "vitest/browser";

import { dispatch } from "../../kit/kit-events.js";
import { settle } from "../../kit/kit-frames.js";
import MenuRootCOpenItems from "./fixtures/menu-root-c-open-items.svelte";
import MenuRootCTestMenu from "./fixtures/menu-root-c-test-menu.svelte";

function wait(ms: number) {
	return new Promise((resolve) => {
		setTimeout(resolve, ms);
	});
}

describe("Menu.Root", () => {
	beforeEach(async () => {
		await userEvent.unhover(document.body);
	});

	describe.each([
		{ name: "contained triggers", variant: "contained" as const },
		{ name: "detached triggers", variant: "detached" as const },
	])("when using $name", ({ variant }) => {
		describe("mouse interaction", () => {
			it("triggers a menu item and closes the menu on click, drag, release", async () => {
				const openChangeSpy = vi.fn();
				const clickSpy = vi.fn();

				await render(MenuRootCTestMenu, {
					variant,
					rootProps: { onOpenChange: openChangeSpy },
					content: "numbers",
					onItemClick: clickSpy,
				});

				const trigger = page.getByRole("button", { name: "Toggle" }).element();

				dispatch(trigger, "mousedown");

				await vi.waitFor(() => {
					expect(page.getByTestId("menu").query()).not.toBe(null);
				});

				await wait(200);

				const item2 = page.getByTestId("item-2").element();
				dispatch(item2, "mouseup");

				await vi.waitFor(() => {
					expect(page.getByTestId("menu").query()).toBe(null);
				});

				expect(clickSpy.mock.calls.length).toBe(1);

				expect(openChangeSpy.mock.calls.length).toBe(2);
				expect(openChangeSpy.mock.calls[0]![0]).toBe(true);
				expect(openChangeSpy.mock.lastCall?.[0]).toBe(false);
				expect(openChangeSpy.mock.lastCall?.[1].reason).toBe(REASONS.itemPress);
				// The synthesized drag-release click must carry `detail: 1` so MenuRoot does
				// not classify it as a keyboard (`detail === 0`) activation.
				expect((openChangeSpy.mock.lastCall?.[1].event as MouseEvent | undefined)?.detail).toBe(1);
			});

			it("closes the menu on click, drag outside, release", async () => {
				const openChangeSpy = vi.fn();

				await render(MenuRootCTestMenu, {
					variant,
					rootProps: { onOpenChange: openChangeSpy },
					content: "numbers",
					wrap: "outside",
				});

				const trigger = page.getByRole("button", { name: "Toggle" }).element();
				// The browser locator must resolve after pointer-down.
				const backdrop = page.getByRole("presentation").first();

				await userEvent.dragAndDrop(trigger, backdrop);

				await vi.waitFor(() => {
					expect(page.getByTestId("menu").query()).toBe(null);
				});

				expect(openChangeSpy.mock.calls.length).toBe(2);
				expect(openChangeSpy.mock.calls[0]![0]).toBe(true);
				expect(openChangeSpy.mock.lastCall?.[0]).toBe(false);
				expect(openChangeSpy.mock.lastCall?.[1].reason).toBe(REASONS.cancelOpen);
			});
		});
	});

	describe("prop: highlightItemOnHover", () => {
		// WebKit: list navigation ignores a mousemove without movement there (the
		// `isStationaryWebKitPointer`), and this one has none, so the item never highlights.
		it.skipIf(server.browser === "webkit")(
			"highlights an item on mouse move by default",
			async () => {
				const onItemHighlighted = vi.fn();
				await render(MenuRootCOpenItems, { onItemHighlighted });

				const item2 = page.getByTestId("item-2").element();
				dispatch(item2, "mousemove");

				await vi.waitFor(() => {
					expect(item2).toHaveFocus();
				});
				expect(onItemHighlighted).toHaveBeenLastCalledWith(item2, {
					reason: REASONS.pointer,
					label: "Item 2",
					event: expect.any(Event),
				});
			},
		);

		it("does not highlight items from mouse movement when disabled", async () => {
			await render(MenuRootCOpenItems, { highlightItemOnHover: false });

			const item2 = page.getByTestId("item-2").element();
			dispatch(item2, "mousemove");

			await settle();

			expect(item2).not.toHaveFocus();
		});

		it("does not highlight submenu triggers from mouse enter when disabled", async () => {
			await render(MenuRootCTestMenu, {
				variant: "contents",
				open: true,
				rootProps: { highlightItemOnHover: false },
				content: "submenu",
			});

			const submenuTrigger = page.getByTestId("submenu-trigger").element();
			dispatch(submenuTrigger, "mouseenter");

			await settle();

			expect(submenuTrigger).not.toHaveAttribute("data-highlighted");
			expect(submenuTrigger).not.toHaveFocus();
		});
	});
});
