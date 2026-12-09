// Menu.SubmenuTrigger: keeps a hover-opened submenu open when pressing %s; closes a touch-opened
// submenu on a second tap; keeps a submenu open on direct trigger focus but closes it on guard
// return; closes a submenu when its focus guard is in a shadow-root portal; follows a submenu…

import type { MenuRootView } from "@sohedra/primitives-core/menu";
import { afterEach, describe, expect, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import { page, userEvent } from "vitest/browser";

import { Menu } from "#lib/components/menu/index.js";
import type { WebTypes } from "#lib/foundation/kernel/index.js";

import { dispatch } from "../../kit/kit-events.js";
import { settle, nextFrame } from "../../kit/kit-frames.js";
import MenuSubmenuDisabledRender from "./fixtures/menu-submenu-disabled-render.svelte";
import MenuSubmenuIdChange from "./fixtures/menu-submenu-id-change.svelte";
import MenuSubmenuOutsideMenu from "./fixtures/menu-submenu-outside-menu.svelte";
import MenuSubmenuTestMenu from "./fixtures/menu-submenu-test-menu.svelte";

/** The `TestComponent`: an open menu with an item and a submenu, in `direction`. */
const directionMenu = (direction: "ltr" | "rtl") => ({
	open: true,
	triggerLabel: "Open menu",
	beforeItems: ["1"],
	submenuTriggerLabel: "2",
	submenuItems: ["2.1", "2.2"],
	direction,
});

/** A finger's tap on `target`: the touch pointer's down and up, then the compatibility mouse events. */
function touchTap(target: Element) {
	dispatch(target, "pointerdown", {
		pointerType: "touch",
		bubbles: true,
		cancelable: true,
	});
	dispatch(target, "pointerup", {
		pointerType: "touch",
		bubbles: true,
		cancelable: true,
	});
	dispatch(target, "mousedown", { bubbles: true, cancelable: true });
	dispatch(target, "mouseup", { bubbles: true, cancelable: true });
	dispatch(target, "click", { bubbles: true, cancelable: true });
}

describe("Menu.SubmenuTrigger", () => {
	async function waitForAnimationFrame() {
		await nextFrame();
	}

	afterEach(waitForAnimationFrame);

	it.each(["Enter", "Space"])("keeps a hover-opened submenu open when pressing %s", async (key) => {
		await render(MenuSubmenuTestMenu);

		await userEvent.click(page.getByRole("button", { name: "Actions" }).element());
		const trigger = await vi.waitFor(() => page.getByRole("menuitem", { name: "More" }).element());
		await userEvent.hover(trigger);
		await vi.waitFor(() => page.getByTestId("submenu").element());
		await vi.waitFor(() => {
			expect(trigger).toHaveFocus();
		});

		await userEvent.keyboard(`[${key}]`);
		await waitForAnimationFrame();

		expect(page.getByTestId("submenu").element()).not.toBe(null);
		expect(page.getByTestId("parent-menu").element()).not.toBe(null);
	});

	it("closes a touch-opened submenu on a second tap", async () => {
		await render(MenuSubmenuTestMenu, {
			rootProps: { defaultOpen: true },
			withTrigger: false,
		});

		const trigger = page.getByRole("menuitem", { name: "More" }).element();
		touchTap(trigger);
		await settle();
		await vi.waitFor(() => page.getByTestId("submenu").element());
		await waitForAnimationFrame();

		touchTap(trigger);
		await settle();

		await vi.waitFor(() => {
			expect(page.getByTestId("submenu").query()).toBe(null);
		});
		expect(page.getByTestId("parent-menu").element()).not.toBe(null);
	});

	it("keeps a submenu open on direct trigger focus but closes it on guard return", async () => {
		await render(MenuSubmenuTestMenu, { afterItems: ["Play Next"] });

		await userEvent.keyboard("[Tab][Enter]");
		const trigger = page.getByRole("menuitem", { name: "More" }).element();
		await vi.waitFor(() => {
			expect(trigger).toHaveFocus();
		});
		await userEvent.keyboard("[ArrowRight]");
		const item = page.getByRole("menuitem", { name: "Alpha" }).element();
		await vi.waitFor(() => {
			expect(item).toHaveFocus();
		});

		trigger.focus();
		await settle();
		await settle();
		expect(page.getByTestId("submenu").element()).not.toBe(null);

		item.focus();
		await settle();

		const submenu = page.getByTestId("submenu").element();
		const guard = submenu.parentElement?.querySelector<HTMLElement>(
			'[data-sohedra-focus-guard][data-type="inside"]',
		);
		expect(guard).toBeTruthy();

		guard?.focus();
		await settle();
		await vi.waitFor(() => {
			expect(trigger).toHaveFocus();
		});

		await vi.waitFor(() => {
			expect(page.getByTestId("submenu").query()).toBe(null);
		});
		expect(page.getByTestId("parent-menu").element()).not.toBe(null);

		await userEvent.keyboard("[ArrowDown]");
		await vi.waitFor(() => {
			expect(page.getByRole("menuitem", { name: "Play Next" }).element()).toHaveFocus();
		});
	});

	it("closes a submenu when its focus guard is in a shadow-root portal", async () => {
		const host = document.createElement("div");
		document.body.append(host);
		const shadowRoot = host.attachShadow({ mode: "open" });

		try {
			await render(MenuSubmenuTestMenu, {
				afterItems: ["Play Next"],
				submenuContainer: shadowRoot,
			});

			await userEvent.keyboard("[Tab][Enter]");
			const trigger = page.getByRole("menuitem", { name: "More" }).element();
			await vi.waitFor(() => {
				expect(trigger).toHaveFocus();
			});
			await userEvent.keyboard("[ArrowRight]");
			await vi.waitFor(() => {
				expect(shadowRoot.activeElement?.textContent).toBe("Alpha");
			});

			const submenu = shadowRoot.querySelector<HTMLElement>('[data-testid="submenu"]');
			const guard = submenu?.parentElement?.querySelector<HTMLElement>(
				'[data-sohedra-focus-guard][data-type="inside"]',
			);
			expect(guard).toBeTruthy();

			const item = shadowRoot.querySelector<HTMLElement>('[role="menuitem"]');
			trigger.focus();
			await settle();
			await settle();
			expect(shadowRoot.querySelector('[data-testid="submenu"]')).not.toBe(null);

			item?.focus();
			await settle();
			guard?.focus();
			await settle();
			await vi.waitFor(() => {
				expect(trigger).toHaveFocus();
			});
			await vi.waitFor(() => {
				expect(shadowRoot.querySelector('[data-testid="submenu"]')).toBe(null);
			});
			expect(page.getByTestId("parent-menu").element()).not.toBe(null);

			await userEvent.keyboard("[ArrowDown]");
			await vi.waitFor(() => {
				expect(page.getByRole("menuitem", { name: "Play Next" }).element()).toHaveFocus();
			});
		} finally {
			host.remove();
		}
	});

	it("follows a submenu trigger id change", async () => {
		let store: MenuRootView<WebTypes> | null = null;

		const view = await render(MenuSubmenuIdChange, {
			id: "first",
			onStore: (value: MenuRootView<WebTypes>) => {
				store = value;
			},
		});

		const submenuTrigger = page.getByText("More", { exact: true }).element();
		expect(store!.popup.triggers.getById("first")).toBe(submenuTrigger);

		await view.rerender({ id: "second" });

		expect(store!.popup.triggers.getById("first")).toBeUndefined();
		expect(store!.popup.triggers.getById("second")).toBe(submenuTrigger);
		expect(store!.popup.triggers.size).toBe(1);
	});

	it("throws when rendered outside Menu.SubmenuRoot", async () => {
		const errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});

		try {
			await expect(render(Menu.SubmenuTrigger as never)).rejects.toThrow(
				"Sohedra: <Menu.SubmenuTrigger> must be placed within <Menu.SubmenuRoot>.",
			);
		} finally {
			errorSpy.mockRestore();
		}
	});

	it("throws when Menu.SubmenuRoot is rendered outside a menu", async () => {
		const errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});

		try {
			await expect(render(MenuSubmenuOutsideMenu)).rejects.toThrow(
				"Sohedra: <Menu.SubmenuRoot> must be placed within <Menu.Root>.",
			);
		} finally {
			errorSpy.mockRestore();
		}
	});

	it.each([
		{ direction: "ltr", openKey: "ArrowRight" },
		{ direction: "rtl", openKey: "ArrowLeft" },
	] as const)(
		"opens the submenu with $openKey and highlights a single item in $direction direction",
		async ({ direction, openKey }) => {
			await render(MenuSubmenuTestMenu, directionMenu(direction));
			const submenuTrigger = page.getByText("2", { exact: true }).element();

			dispatch(submenuTrigger, "focus");
			dispatch(submenuTrigger, "keydown", { key: openKey });

			const submenuItems = await vi.waitFor(() => page.getByRole("menuitem").elements());
			const submenuItem1 = submenuItems.find((item) => item.textContent === "2.1");

			await vi.waitFor(() => {
				expect(submenuItem1).toHaveFocus();
			});

			// Only the first submenu item is highlighted; no other submenu or parent menu item is.
			const highlightedItems = page
				.getByRole("menuitem")
				.elements()
				.filter((item) => item.hasAttribute("data-highlighted"));
			expect(highlightedItems).toEqual([submenuItem1]);
		},
	);

	it("sets tabIndex to 0 on the submenu trigger after opening the submenu with a keydown event", async () => {
		await render(MenuSubmenuTestMenu, directionMenu("ltr"));
		const submenuTrigger = page.getByText("2", { exact: true }).element();

		dispatch(submenuTrigger, "focus");
		dispatch(submenuTrigger, "keydown", { key: "ArrowRight" });

		await vi.waitFor(() => {
			expect(submenuTrigger).toHaveAttribute("tabIndex", "0");
		});
	});

	it("uses the label prop for text navigation", async () => {
		await render(MenuSubmenuTestMenu, {
			open: true,
			withTrigger: false,
			beforeItems: ["Alpha"],
			submenuTriggerProps: {
				"data-testid": "submenu-trigger",
				label: "Reports",
			},
			submenuItems: ["Monthly"],
		});

		dispatch(page.getByText("Alpha", { exact: true }).element(), "focus");
		await userEvent.keyboard("r");

		await vi.waitFor(() => {
			expect(page.getByTestId("submenu-trigger").element()).toHaveFocus();
		});
	});

	describe("prop: disabled", () => {
		const disabledMenu = (delay?: number) => ({
			open: true,
			triggerLabel: "Open menu",
			beforeItems: ["1"],
			submenuTriggerProps: {
				disabled: true,
				...(delay === undefined ? {} : { delay }),
			},
			submenuTriggerLabel: "Open submenu",
			submenuTestId: "submenu-popup",
			submenuItems: ["2.1", "2.2"],
		});

		it("should render with disabled attributes when disabled prop is set", async () => {
			await render(MenuSubmenuTestMenu, disabledMenu());

			const submenuTrigger = page.getByRole("menuitem", { name: "Open submenu" }).element();

			expect(submenuTrigger).toHaveAttribute("data-disabled");
			expect(submenuTrigger).toHaveAttribute("aria-disabled", "true");
		});

		it("does not open on hover when disabled", async () => {
			await render(MenuSubmenuTestMenu, disabledMenu(0));

			const submenuTrigger = page.getByRole("menuitem", { name: "Open submenu" }).element();

			await userEvent.hover(submenuTrigger);

			expect(page.getByTestId("submenu-popup").query()).toBe(null);
		});

		it("should warn when a disabled element is detected via render prop with JSX element", async () => {
			const warnSpy = vi
				.spyOn(console, "warn")
				.mockName("console.warn")
				.mockImplementation(() => {});
			try {
				await render(MenuSubmenuDisabledRender, { withTrigger: true });

				expect(warnSpy).toHaveBeenCalledTimes(1);
				expect(warnSpy).toHaveBeenCalledWith(
					expect.stringContaining(
						"Sohedra: A disabled element was detected on <Menu.SubmenuTrigger>. To properly disable the trigger, use the `disabled` prop on the component instead of setting it on the rendered element.",
					),
				);
				expect(warnSpy.mock.lastCall?.[0]).not.toContain("undefined");
			} finally {
				warnSpy.mockRestore();
			}
		});
	});
});
