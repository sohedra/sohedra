// <Menu.SubmenuTrigger /> with a screen reader press: toggles the submenu on repeated screen
// reader activation with the default `openOnHover`; does not close the submenu on the trailing
// click of a screen reader press with `openOnHover={false}`; opens on a screen reader press…

import { describe, expect, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import { page, userEvent } from "vitest/browser";

import { dispatch, screenReaderPress } from "../../kit/kit-events.js";
import { nextFrame } from "../../kit/kit-frames.js";
import MenuDeferredFilterableSubmenu from "./fixtures/menu-deferred-filterable-submenu.svelte";
import MenuSubmenuTestMenu from "./fixtures/menu-submenu-test-menu.svelte";

/** The `Test`, with `submenuTriggerProps` on the submenu trigger. */
const testMenu = (submenuTriggerProps: Record<string, unknown> = {}) => ({
	triggerLabel: "Open menu",
	submenuTriggerProps: {
		"data-testid": "submenu-trigger",
		...submenuTriggerProps,
	},
	submenuItems: ["Alpha", "Beta"],
});

function fireScreenReaderMouseDown(element: Element) {
	dispatch(element, "pointerdown", {
		pointerType: "mouse",
		width: 1,
		height: 1,
		pressure: 0,
		detail: 0,
		buttons: 0,
	});
	dispatch(element, "mousedown", { detail: 0 });
}

async function waitForFrames(count = 2) {
	for (let i = 0; i < count; i += 1) {
		await nextFrame();
	}
}

describe("<Menu.SubmenuTrigger /> with a screen reader press", () => {
	it("toggles the submenu on repeated screen reader activation with the default `openOnHover`", async () => {
		await render(MenuSubmenuTestMenu, testMenu());

		await userEvent.click(page.getByRole("button", { name: "Open menu" }).element());
		const submenuTrigger = await vi.waitFor(() => page.getByTestId("submenu-trigger").element());

		screenReaderPress(submenuTrigger);

		// Let opening focus settle before activating again.
		await vi.waitFor(() => page.getByTestId("submenu").element());
		await waitForFrames();

		screenReaderPress(submenuTrigger);

		await vi.waitFor(() => {
			expect(page.getByTestId("submenu").query()).toBe(null);
		});
		expect(page.getByTestId("parent-menu").element()).not.toBe(null);
		await waitForFrames();

		screenReaderPress(submenuTrigger);

		expect(await vi.waitFor(() => page.getByTestId("submenu").element())).not.toBe(null);
		await waitForFrames();
		expect(page.getByTestId("parent-menu").element()).not.toBe(null);
	});

	it("does not close the submenu on the trailing click of a screen reader press with `openOnHover={false}`", async () => {
		await render(MenuSubmenuTestMenu, testMenu({ openOnHover: false }));

		await userEvent.click(page.getByRole("button", { name: "Open menu" }).element());
		const submenuTrigger = await vi.waitFor(() => page.getByTestId("submenu-trigger").element());

		fireScreenReaderMouseDown(submenuTrigger);

		await vi.waitFor(() => page.getByTestId("submenu").element());

		// The trailing click must not toggle the freshly opened submenu closed.
		dispatch(submenuTrigger, "click", { detail: 0 });
		await waitForFrames();

		expect(page.getByTestId("submenu").query()).not.toBe(null);
	});

	it("opens on a screen reader press without waiting a frame", async () => {
		await render(MenuSubmenuTestMenu, testMenu());

		await userEvent.click(page.getByRole("button", { name: "Open menu" }).element());
		const submenuTrigger = await vi.waitFor(() => page.getByTestId("submenu-trigger").element());

		fireScreenReaderMouseDown(submenuTrigger);

		// The reader re-syncs focus to its cursor right after the press, so the open cannot wait.
		expect(page.getByTestId("submenu").query()).not.toBe(null);
	});

	it("reports the trigger, not a pressed descendant, as the opener", async () => {
		const onOpenChange = vi.fn();
		await render(MenuSubmenuTestMenu, {
			triggerLabel: "Open menu",
			submenuRootProps: { onOpenChange },
			submenuTriggerProps: { "data-testid": "submenu-trigger" },
			withIcon: true,
		});

		await userEvent.click(page.getByRole("button", { name: "Open menu" }).element());
		const submenuTrigger = await vi.waitFor(() => page.getByTestId("submenu-trigger").element());

		screenReaderPress(page.getByTestId("icon").element());

		await vi.waitFor(() => page.getByTestId("submenu").element());
		expect(onOpenChange).toHaveBeenCalledWith(
			true,
			expect.objectContaining({ trigger: submenuTrigger }),
		);
	});

	it("ignores an ordinary mouse press with the default `openOnHover`", async () => {
		await render(MenuSubmenuTestMenu, testMenu());

		await userEvent.click(page.getByRole("button", { name: "Open menu" }).element());
		const submenuTrigger = await vi.waitFor(() => page.getByTestId("submenu-trigger").element());

		// A real mouse press has a pressed button even when it reports no pressure.
		dispatch(submenuTrigger, "pointerdown", {
			pointerType: "mouse",
			width: 1,
			height: 1,
			pressure: 0,
			detail: 0,
			buttons: 1,
		});
		dispatch(submenuTrigger, "mousedown");
		dispatch(submenuTrigger, "click", { detail: 1 });

		await waitForFrames();

		expect(page.getByTestId("submenu").query()).toBe(null);
	});

	it("opens a filterable submenu from a filterable parent and focuses its input", async () => {
		await render(MenuDeferredFilterableSubmenu);

		await vi.waitFor(() => {
			expect(page.getByRole("searchbox", { name: "Filter actions" }).element()).toHaveFocus();
		});
		const submenuTrigger = page.getByTestId("submenu-trigger").element();

		screenReaderPress(submenuTrigger);

		expect(await vi.waitFor(() => page.getByTestId("submenu").element())).not.toBe(null);
		await vi.waitFor(() => {
			expect(page.getByRole("searchbox", { name: "Filter more" }).element()).toHaveFocus();
		});
	});

	it("keeps focus in a kept-mounted filterable submenu opened by a screen reader press", async () => {
		await render(MenuDeferredFilterableSubmenu, { keepMounted: true });

		await vi.waitFor(() => {
			expect(page.getByRole("searchbox", { name: "Filter actions" }).element()).toHaveFocus();
		});

		screenReaderPress(page.getByTestId("submenu-trigger").element());

		await vi.waitFor(() => {
			expect(page.getByRole("searchbox", { name: "Filter more" }).element()).toHaveFocus();
		});
		// The stale return-focus cleanup must not pull focus back to the parent input.
		await waitForFrames();
		expect(page.getByRole("searchbox", { name: "Filter more" }).element()).toHaveFocus();
	});
});
