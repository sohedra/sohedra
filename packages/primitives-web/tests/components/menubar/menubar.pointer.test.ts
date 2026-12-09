// Menubar pointer and touch: should open the menu after clicking on its trigger and close it when
// clicking again; should respect closeOnClick on nested items when the menu was opened on click;
// should respect closeOnClick on nested items when the menu was opened on hover; closes the entire…

import { beforeEach, describe, expect, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import { page, userEvent } from "vitest/browser";

import { dispatch } from "../../kit/kit-events.js";
import { settle } from "../../kit/kit-frames.js";
import { focusVisibly } from "../../kit/kit-keyboard.js";
import MenubarDemo from "./fixtures/menubar-demo.svelte";
import MenubarMenus, { type MenuSpec } from "./fixtures/menubar-menus.svelte";

async function resetBrowserPointer() {
	await userEvent.unhover(document.body);
}

const fileMenu = (overrides: Partial<MenuSpec> = {}): MenuSpec => ({
	label: "File",
	triggerTestId: "file-trigger",
	menuTestId: "file-menu",
	items: [{ label: "Open" }],
	...overrides,
});

function pressWithTouch(element: Element) {
	dispatch(element, "pointerdown", { pointerType: "touch" });
	dispatch(element, "mousedown");
}

/** A touch `click`, as React's `dispatch(element, new PointerEvent('click', …))`. */
function touchClick(element: Element) {
	dispatch(
		element,
		new PointerEvent("click", {
			bubbles: true,
			cancelable: true,
			pointerType: "touch",
		}),
	);
}

describe("Menubar", () => {
	beforeEach(async () => {
		await resetBrowserPointer();
		globalThis.SOHEDRA_ANIMATIONS_DISABLED = true;
	});

	describe.each([
		{ name: "contained triggers", variant: "contained" },
		{ name: "detached triggers", variant: "detached" },
		{ name: "multiple contained triggers", variant: "multiple" },
	] as const)("when using $name", ({ variant }) => {
		const renderMenubar = (props: Record<string, unknown> = {}) =>
			render(MenubarDemo, { variant, ...props });

		describe("click interactions", () => {
			it("should open the menu after clicking on its trigger and close it when clicking again", async () => {
				await renderMenubar();

				const fileTrigger = page.getByTestId("file-trigger").element();

				await userEvent.click(fileTrigger, { delay: 30 });
				await vi.waitFor(() => page.getByTestId("file-menu").element());

				// Click again to close the menu
				await userEvent.click(fileTrigger, { delay: 30 });
				await vi.waitFor(() => {
					expect(page.getByTestId("file-menu").query()).toBe(null);
				});
			});
		});

		describe("closeOnClick on nested items behavior", () => {
			it("should respect closeOnClick on nested items when the menu was opened on click", async () => {
				await renderMenubar();

				await userEvent.click(page.getByTestId("view-trigger").element(), {
					delay: 30,
				});
				await vi.waitFor(() => page.getByTestId("view-menu").element());

				await userEvent.hover(page.getByTestId("layout-trigger").element());

				await vi.waitFor(() => page.getByTestId("layout-menu").element());

				await userEvent.click(page.getByTestId("layout-item-2").element(), {
					delay: 30,
				});

				// The layout menu should not close after clicking an item
				await vi.waitFor(() => {
					expect(page.getByTestId("layout-menu").query()).not.toBe(null);
				});
			});

			it("should respect closeOnClick on nested items when the menu was opened on hover", async () => {
				await renderMenubar();

				await userEvent.click(page.getByTestId("file-trigger").element(), {
					delay: 30,
				});
				await vi.waitFor(() => page.getByTestId("file-menu").element());

				await userEvent.hover(page.getByTestId("view-trigger").element());
				await vi.waitFor(() => page.getByTestId("view-menu").element());

				await userEvent.hover(page.getByTestId("layout-trigger").element());

				await vi.waitFor(() => page.getByTestId("layout-menu").element());

				await userEvent.click(page.getByTestId("layout-item-2").element(), {
					delay: 30,
				});

				// The layout menu should not close after clicking an item
				await vi.waitFor(() => {
					expect(page.getByTestId("layout-menu").query()).not.toBe(null);
				});
			});
		});

		describe("touch interactions", () => {
			it("closes the entire tree on a single outside press after opening a submenu", async () => {
				await renderMenubar();
				const outside = document.body.appendChild(document.createElement("button"));
				outside.textContent = "Outside";
				try {
					pressWithTouch(page.getByTestId("file-trigger").element());

					await vi.waitFor(() => page.getByTestId("file-menu").element());

					pressWithTouch(await vi.waitFor(() => page.getByTestId("share-trigger").element()));

					await vi.waitFor(() => page.getByTestId("share-menu").element());

					pressWithTouch(outside);

					// The submenu lives inside the file menu, so it is gone once the file menu closes.
					await vi.waitFor(() => {
						expect(page.getByTestId("file-menu").query()).toBe(null);
					});
					expect(page.getByTestId("share-menu").query()).toBe(null);
				} finally {
					outside.remove();
				}
			});
		});
	});

	it("ignores a delayed touch click immediately after focus opens another menu", async () => {
		await render(MenubarDemo, { variant: "contained" });

		await userEvent.click(page.getByTestId("file-trigger").element());
		await vi.waitFor(() => page.getByTestId("file-menu").element());

		const editTrigger = page.getByTestId("edit-trigger").element();

		// The focus-open below starts a 300ms cooldown during which touch clicks are ignored. Freeze
		// timers so the cooldown cannot expire before the first click, and advance past it.
		vi.useFakeTimers();
		try {
			// The original's script focus counts as keyboard focus there; after a mouse press a browser's
			// script focus isn't `:focus-visible`, which a trigger's focus opening reads.
			focusVisibly(editTrigger);
			await settle();
			page.getByTestId("edit-menu").element();

			touchClick(editTrigger);
			expect(page.getByTestId("edit-menu").query()).not.toBe(null);

			vi.advanceTimersByTime(310);
			await settle();
		} finally {
			vi.useRealTimers();
		}

		touchClick(editTrigger);

		await vi.waitFor(() => {
			expect(page.getByTestId("edit-menu").query()).toBe(null);
		});
	});

	it("closes on a touch item click immediately after focus opens another menu", async () => {
		await render(MenubarDemo, { variant: "contained" });

		await userEvent.click(page.getByTestId("file-trigger").element());
		await vi.waitFor(() => page.getByTestId("file-menu").element());

		// Freeze timers so the 300ms touch-click cooldown started by the focus-open is still active
		// when the item is clicked.
		vi.useFakeTimers();
		try {
			// The original's script focus counts as keyboard focus there; after a mouse press a browser's
			// script focus isn't `:focus-visible`, which a trigger's focus opening reads.
			focusVisibly(page.getByTestId("edit-trigger").element());
			await settle();

			touchClick(page.getByTestId("edit-item-1").element());
		} finally {
			vi.useRealTimers();
		}

		await vi.waitFor(() => {
			expect(page.getByTestId("edit-menu").query()).toBe(null);
		});
	});

	it("keeps a controlled menu open on a delayed touch click it ignores, until the cooldown ends", async () => {
		const onEditOpenChange = vi.fn();
		await render(MenubarMenus, {
			menus: [
				fileMenu(),
				{
					label: "Edit",
					triggerTestId: "edit-trigger",
					menuTestId: "edit-menu",
					controlled: true,
					onOpenChange: (open, details) => onEditOpenChange(open, details.reason),
					items: [{ label: "Copy" }],
				},
			],
		});

		await userEvent.click(page.getByTestId("file-trigger"));
		await expect.element(page.getByTestId("file-menu")).toBeInTheDocument();

		const editTrigger = page.getByTestId("edit-trigger").element() as HTMLElement;

		// Freeze timers so the 300ms touch-click cooldown started by the focus-open is still active
		// when the trigger is clicked.
		vi.useFakeTimers();
		try {
			// The original's script focus counts as keyboard focus there; after a mouse press a browser's
			// script focus isn't `:focus-visible`, which a trigger's focus opening reads.
			focusVisibly(editTrigger);
			await settle();
			expect(page.getByTestId("edit-menu").query()).not.toBe(null);
			expect(onEditOpenChange).toHaveBeenLastCalledWith(true, "trigger-focus");

			touchClick(editTrigger);
			await settle();
			expect(onEditOpenChange).toHaveBeenLastCalledWith(true, "trigger-focus");
			expect(editTrigger).toHaveAttribute("data-popup-open");

			vi.advanceTimersByTime(310);
			await settle();
		} finally {
			vi.useRealTimers();
		}

		// Once the cooldown ends, a touch click closes the menu again.
		touchClick(editTrigger);

		expect(onEditOpenChange).toHaveBeenLastCalledWith(false, "trigger-press");
		await expect.element(page.getByTestId("edit-menu")).not.toBeInTheDocument();
	});

	describe("disabled state", () => {
		it("disables menu items while the menubar is disabled", async () => {
			const handleClick = vi.fn();
			await render(MenubarMenus, {
				menubar: { disabled: true },
				menus: [
					fileMenu({
						open: true,
						items: [{ label: "Open", testId: "file-item", onclick: handleClick }],
					}),
				],
			});

			const item = page.getByTestId("file-item").element();
			expect(item).toHaveAttribute("aria-disabled", "true");

			// Playwright waits for an aria-disabled element to be enabled: the click is forced.
			await userEvent.click(item, { force: true });
			expect(handleClick).not.toHaveBeenCalled();
		});
	});
});
