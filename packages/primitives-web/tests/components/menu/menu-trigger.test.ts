// Menu.Trigger: the disabled trigger, the keys that open the menu, its open and pressed attributes,
// impatient clicks while hover opens it, Shift+Tab from the open trigger and its server render.

import type { SohedraEvent } from "@sohedra/primitives-core/foundation/kernel";
import { MENU_PATIENT_CLICK_THRESHOLD as PATIENT_CLICK_THRESHOLD } from "@sohedra/primitives-core/menu";
import { flushSync } from "svelte";
import { describe, expect, it, onTestFinished, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import { page, userEvent } from "vitest/browser";

import { Menu } from "#lib/components/menu/index.js";

import { dispatch } from "../../kit/kit-events.js";
import { settle } from "../../kit/kit-frames.js";
import { renderOnServer, ssrHydration } from "../../kit/kit-server.js";
import { useFakeTime, rest } from "../../kit/kit-time.js";
import MenuDemo from "./fixtures/menu-demo.svelte";
import MenuTriggerInComposite from "./fixtures/menu-trigger-in-composite.svelte";
import MenuTriggerInPopover from "./fixtures/menu-trigger-in-popover.svelte";
import MenuTriggerMenu from "./fixtures/menu-trigger-menu.svelte";
import MenuTriggerSsrMenu from "./fixtures/menu-trigger-ssr-menu.svelte";
import MenuTriggerVetoedClose from "./fixtures/menu-trigger-vetoed-close.svelte";

describe("Menu.Trigger", () => {
	it("throws without Menu.Root or a handle", async () => {
		const errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});

		try {
			await expect(render(Menu.Trigger as never)).rejects.toThrow(
				"Sohedra: <Menu.Trigger> must be placed within <Menu.Root> or given a handle.",
			);
		} finally {
			errorSpy.mockRestore();
		}
	});

	describe("tabbing backward from the open trigger", () => {
		it.each([true, false])("focuses the preceding element when modal=%s", async (modal) => {
			globalThis.SOHEDRA_ANIMATIONS_DISABLED = false;

			await render(MenuTriggerMenu, {
				beforeButton: true,
				rootProps: { modal },
				triggerText: "Toggle",
				item: "Item",
			});

			const trigger = page.getByRole("button", { name: "Toggle" }).element();
			await userEvent.click(trigger);
			await vi.waitFor(() => {
				expect(page.getByRole("menu").element()).toHaveFocus();
			});

			// Menu normally closes on Shift+Tab from its content. Focus the trigger while it stays open.
			trigger.focus();
			await settle();
			expect(trigger).toHaveAttribute("aria-expanded", "true");

			await userEvent.tab({ shift: true });

			await vi.waitFor(() => {
				expect(page.getByRole("button", { name: "Before" }).element()).toHaveFocus();
			});
			await vi.waitFor(() => {
				expect(page.getByRole("menu").query()).toBe(null);
			});
		});
	});

	describe("prop: disabled", () => {
		it("should render a disabled button", async () => {
			await render(MenuTriggerMenu, {
				triggerProps: { disabled: true },
				withPopup: false,
			});

			const button = page.getByRole("button").element();
			expect(button).toHaveProperty("disabled", true);
		});

		it("should not open the menu when clicked", async () => {
			await render(MenuTriggerMenu, { triggerProps: { disabled: true } });

			const button = page.getByRole("button").element();
			// Playwright waits for a disabled element to be enabled: the click is forced.
			await userEvent.click(button, { force: true });

			expect(page.getByRole("menu", { includeHidden: false }).query()).toBe(null);
		});
	});

	it("removes the hover mouseup listener when unmounted before mouseup", async () => {
		// The trigger listens on the window, not the document (so an item's delegated `mouseup`
		// runs first).
		const addEventListenerSpy = vi.spyOn(window, "addEventListener");
		const removeEventListenerSpy = vi.spyOn(window, "removeEventListener");

		try {
			const view = await render(MenuTriggerMenu, {
				triggerProps: { delay: 0, openOnHover: true },
				triggerText: "Open",
			});

			const trigger = page.getByRole("button", { name: "Open" }).element();
			addEventListenerSpy.mockClear();
			await userEvent.hover(trigger);
			await vi.waitFor(() => page.getByRole("menu", { includeHidden: false }).element());

			const mouseUpListener = addEventListenerSpy.mock.calls.find(
				(call) => call[0] === "mouseup",
			)?.[1];
			expect(mouseUpListener).toBeTypeOf("function");

			await view.unmount();
			expect(removeEventListenerSpy).toHaveBeenCalledWith("mouseup", mouseUpListener);
		} finally {
			addEventListenerSpy.mockRestore();
			removeEventListenerSpy.mockRestore();
		}
	});

	describe("keyboard navigation", () => {
		const cases = [
			{ buttonType: "native", key: "ArrowUp" },
			{ buttonType: "native", key: "ArrowDown" },
			{ buttonType: "non-native", key: "ArrowUp" },
			{ buttonType: "non-native", key: "ArrowDown" },
			{ buttonType: "non-native", key: "Enter" },
			{ buttonType: "non-native", key: "Space" },
		] as const;

		it.each(cases)(
			"opens the menu when pressing $key on a $buttonType button",
			async ({ buttonType, key }) => {
				await render(MenuTriggerMenu, {
					triggerText: "Open",
					item: "1",
					...(buttonType === "native"
						? {}
						: {
								renderAs: "span" as const,
								triggerProps: { nativeButton: false },
							}),
				});

				const button = page.getByRole("button", { name: "Open" }).element();
				expect(button.tagName).toBe(buttonType === "native" ? "BUTTON" : "SPAN");
				button.focus();
				await settle();

				await userEvent.keyboard(`[${key}]`);

				expect(page.getByRole("menu", { includeHidden: false }).element()).toBeInTheDocument();
			},
		);
	});

	it.each([
		{
			name: "stays open when the mouseup lands inside the popup",
			insidePopup: true,
		},
		{
			name: "closes when the mouseup lands outside the popup",
			insidePopup: false,
		},
	])("a hover-opened menu in a shadow root $name", async ({ insidePopup }) => {
		const host = document.createElement("div");
		document.body.append(host);
		// The pointer leaves once the menu is gone: an open hover menu blocks pointer input outside it.
		onTestFinished(() => host.remove());
		const shadowRoot = host.attachShadow({ mode: "open" });

		await render(MenuDemo, {
			triggerText: "Open",
			triggerProps: { openOnHover: true, delay: 0 },
			portalProps: { container: shadowRoot },
			items: [],
		});

		const trigger = page.getByRole("button", { name: "Open" });
		await userEvent.hover(trigger);
		await expect.element(trigger).toHaveAttribute("aria-expanded", "true");

		const popup = shadowRoot.querySelector('[role="menu"]');
		expect(popup).not.toBe(null);

		dispatch(
			insidePopup ? popup! : document.body,
			new MouseEvent("mouseup", {
				bubbles: true,
				cancelable: true,
				composed: true,
				clientX: 500,
				clientY: 500,
			}),
		);
		await settle();

		expect(trigger.element()).toHaveAttribute("aria-expanded", String(insidePopup));
	});

	describe("inside a composite", () => {
		/** Tabs to "First", arrows to the trigger, and opens the menu with Enter. */
		async function openFromComposite() {
			// The composite navigates with ArrowRight itself, so the final check can't come from an
			// inert composite.
			await userEvent.keyboard("[Tab]");
			await expect.element(page.getByRole("button", { name: "First" })).toHaveFocus();
			await userEvent.keyboard("[ArrowRight]");
			await expect.element(page.getByRole("button", { name: "Open" })).toHaveFocus();

			await userEvent.keyboard("[Enter]");
			const item = page.getByRole("menuitem", { name: "Item" });
			await expect.element(item).toHaveFocus();
			return item;
		}

		// A portal container inside the toolbar puts the menu in the toolbar's DOM.
		it.each([
			{ name: "portaled outside the toolbar", portalInside: false },
			{ name: "portaled inside the toolbar", portalInside: true },
		])(
			"keeps toolbar focus when arrow keys are pressed inside the menu and lets other keys through $name",
			async ({ portalInside }) => {
				const onParentKeyDown = vi.fn<(event: KeyboardEvent) => void>();
				// The original's parent hears the menu's keys through React's tree. Portaled out of the
				// toolbar, the menu is a child of the body here: the document stands for the parent.
				if (!portalInside) {
					document.addEventListener("keydown", onParentKeyDown);
					onTestFinished(() => document.removeEventListener("keydown", onParentKeyDown));
				}
				await render(MenuTriggerInComposite, {
					group: "toolbar",
					portalInside,
					onParentKeyDown: portalInside ? onParentKeyDown : undefined,
				});
				const item = await openFromComposite();

				onParentKeyDown.mockClear();
				await userEvent.keyboard("[ArrowRight]");
				await settle();

				await expect.element(item).toHaveFocus();
				expect(page.getByRole("button", { name: "Last" }).element()).not.toHaveFocus();

				await userEvent.keyboard("{F1}");

				const parentKeys = onParentKeyDown.mock.calls.map(([event]) => event.key);
				expect(parentKeys).toContain("F1");
				// A popup portalled outside the toolbar lets the arrow reach the document, where it
				// moves nothing: the toolbar's focus, checked above, is what the original's parent
				// check stands for there.
				expect(parentKeys.includes("ArrowRight")).toBe(!portalInside);
			},
		);

		// Unlike a toolbar, a toggle group doesn't stop keys at the popup, so only the relay that
		// Menubar alone uses keeps them out of the group.
		it("keeps toggle group focus when arrow keys are pressed inside the menu", async () => {
			await render(MenuTriggerInComposite, { group: "toggle-group" });
			const item = await openFromComposite();

			await userEvent.keyboard("[ArrowRight]");
			await settle();

			await expect.element(item).toHaveFocus();
			expect(page.getByRole("button", { name: "Last" }).element()).not.toHaveFocus();
		});
	});

	describe("style hooks", () => {
		it("should have the data-popup-open and data-pressed attributes when open", async () => {
			await render(MenuTriggerMenu, { withPopup: false });

			const trigger = page.getByRole("button").element() as HTMLElement;

			trigger.click();
			await settle();

			expect(trigger).toHaveAttribute("data-popup-open");
			expect(trigger).toHaveAttribute("data-pressed");
		});

		it("keeps the data-popup-open attribute and handle.isOpen when a controlled close is vetoed", async () => {
			const handle = Menu.createHandle();

			await render(MenuTriggerVetoedClose, { handle });

			const trigger = page.getByRole("button", { name: "Actions" }).element();
			await userEvent.click(trigger);

			await vi.waitFor(() => page.getByRole("menu").element());
			expect(trigger).toHaveAttribute("data-popup-open");
			expect(handle.isOpen).toBe(true);

			// The modal menu's backdrop covers the button: the click is forced, landing on the backdrop.
			await userEvent.click(page.getByRole("button", { name: "Outside" }).element(), {
				force: true,
			});

			expect(page.getByRole("menu").element()).toHaveAttribute("data-open");
			expect(trigger).toHaveAttribute("data-popup-open");
			expect(handle.isOpen).toBe(true);
		});
	});

	describe("impatient clicks with `openOnHover=true`", () => {
		useFakeTime();

		it("does not close the menu if the user clicks too quickly", async () => {
			await render(MenuTriggerMenu, {
				triggerProps: { delay: 0, openOnHover: true },
				withPopup: false,
			});

			const trigger = page.getByRole("button").element();

			dispatch(trigger, "mousemove");

			await rest(PATIENT_CLICK_THRESHOLD - 1);

			dispatch(trigger, "click");

			expect(trigger).toHaveAttribute("data-popup-open");
		});

		it("closes the menu if the user clicks patiently", async () => {
			await render(MenuTriggerMenu, {
				triggerProps: { delay: 0, openOnHover: true },
			});

			const trigger = page.getByRole("button").element();

			dispatch(trigger, "mouseenter");

			await rest(PATIENT_CLICK_THRESHOLD);

			dispatch(trigger, "click");

			expect(trigger).not.toHaveAttribute("data-popup-open");

			// Leaving the trigger afterwards doesn't reopen it.
			dispatch(trigger, "mouseleave");

			expect(trigger).not.toHaveAttribute("data-popup-open");
		});

		it("sticks if the user clicks impatiently", async () => {
			await render(MenuTriggerMenu, {
				triggerProps: { delay: 0, openOnHover: true },
				withPopup: false,
			});

			const trigger = page.getByRole("button").element();

			dispatch(trigger, "mouseenter");

			await rest(PATIENT_CLICK_THRESHOLD - 1);

			dispatch(trigger, "click");
			dispatch(trigger, "mouseleave");

			expect(trigger).toHaveAttribute("data-popup-open");

			await rest(1);

			expect(trigger).toHaveAttribute("data-popup-open");
		});

		it("sticks when clicked before the hover delay completes", async () => {
			await render(MenuTriggerMenu, {
				triggerProps: { openOnHover: true, delay: 300 },
				triggerText: "Open",
				popupText: "Content",
			});

			const trigger = page.getByRole("button").element();

			dispatch(trigger, "mouseenter");
			dispatch(trigger, "mousemove");

			await rest(100);

			// User clicks impatiently to open
			dispatch(trigger, "click");

			expect(trigger).toHaveAttribute("data-popup-open");

			dispatch(trigger, "mouseleave");

			expect(trigger).toHaveAttribute("data-popup-open");
		});

		it("should keep the menu open when re-hovered and clicked within the patient threshold", async () => {
			await render(MenuTriggerMenu, {
				triggerProps: { openOnHover: true, delay: 100 },
				triggerText: "Open",
				popupText: "Content",
			});

			const trigger = page.getByRole("button").element();

			dispatch(trigger, "mouseenter");
			dispatch(trigger, "mousemove");

			await rest(100);
			await settle();

			expect(page.getByText("Content", { exact: true }).element()).not.toBe(null);

			await rest(PATIENT_CLICK_THRESHOLD);

			dispatch(trigger, "mouseleave");
			dispatch(trigger, "mouseenter");
			dispatch(trigger, "mousemove");

			dispatch(trigger, "click");
			expect(page.getByText("Content", { exact: true }).element()).not.toBe(null);
		});
	});

	it("keeps a hover-opened menu open when mouseup lands outside the trigger DOM but within its bounds", async () => {
		await render(MenuTriggerMenu, {
			triggerProps: {
				openOnHover: true,
				delay: 0,
				style: "width: 120px; height: 40px; display: block",
			},
			triggerText: "Open",
		});

		const trigger = page.getByRole("button", { name: "Open" }).element();
		await userEvent.hover(trigger);
		expect(page.getByRole("menu").query()).not.toBe(null);

		const rect = trigger.getBoundingClientRect();
		dispatch(document.body, "mouseup", {
			clientX: rect.left + rect.width / 2,
			clientY: rect.top + rect.height / 2,
		});

		expect(page.getByRole("menu").query()).not.toBe(null);
	});

	describe("preventSohedraHandler", () => {
		it("prevents opening the menu with a mouse when `preventSohedraHandler` is called in onmousedown", async () => {
			await render(MenuTriggerMenu, {
				triggerProps: {
					onmousedown: (event: SohedraEvent<MouseEvent>) => event.preventSohedraHandler(),
				},
			});

			const button = page.getByRole("button").element();
			await userEvent.click(button);

			expect(page.getByRole("menu", { includeHidden: false }).query()).toBe(null);
		});

		it("prevents opening the menu with keyboard when `preventSohedraHandler` is called in onclick", async () => {
			await render(MenuTriggerMenu, {
				triggerProps: {
					onclick: (event: SohedraEvent<MouseEvent>) => event.preventSohedraHandler(),
				},
			});

			const button = page.getByRole("button").element();
			button.focus();
			await settle();

			await userEvent.keyboard("[Enter]");

			expect(page.getByRole("menu", { includeHidden: false }).query()).toBe(null);
		});
	});

	it("does not have role prop inside a Popover", async () => {
		await render(MenuTriggerInPopover);

		const button = page.getByTestId("menu-trigger").element();
		expect(button).not.toHaveAttribute("role");
	});

	it("has a role prop inside a Popover when not a native button", async () => {
		await render(MenuTriggerInPopover, { nonNative: true });

		const button = page.getByTestId("menu-trigger").element();
		expect(button).toHaveAttribute("role", "button");
	});

	// The server renders a menu's trigger only (its Portal renders after mount), and hydration
	// picks the menu up from there.
	describe("server rendering", () => {
		/** The server HTML of the menu with `defaultOpen`. */
		function serverMenu(defaultOpen: boolean) {
			return renderOnServer(new URL("./fixtures/menu-trigger-ssr-menu.svelte", import.meta.url), {
				defaultOpen,
			});
		}

		it("hydrates a closed menu's trigger without warnings and opens it", async () => {
			const { before, after } = ssrHydration(
				MenuTriggerSsrMenu,
				{ defaultOpen: false },
				await serverMenu(false),
				(container) => {
					const trigger = container.querySelector<HTMLElement>("[data-testid=trigger]")!;
					expect(trigger).toHaveAttribute("aria-expanded", "false");
					expect(trigger).toHaveAttribute("aria-haspopup", "menu");
					expect(trigger).not.toHaveAttribute("aria-controls");
					expect(document.querySelector("[data-sohedra-portal]")).toBe(null);
					trigger.click();
					flushSync();
					expect(trigger).toHaveAttribute("aria-expanded", "true");
					expect(page.getByRole("menu").element()).toBeInTheDocument();
					expect(trigger).toHaveAttribute("aria-controls", page.getByRole("menu").element().id);
				},
			);
			expect(before.map(({ tag }) => tag)).toEqual(["button"]);
			expect(after).toEqual(before);
		});

		it("hydrates a defaultOpen menu without warnings, then shows the popup", async () => {
			let menu: Element | null = null;
			const { before } = ssrHydration(
				MenuTriggerSsrMenu,
				{ defaultOpen: true },
				await serverMenu(true),
				(container) => {
					const trigger = container.querySelector("[data-testid=trigger]");
					menu = page.getByRole("menu").element();
					expect(menu.closest("[data-sohedra-portal]")?.parentElement).toBe(document.body);
					expect(menu).toHaveAttribute("data-open");
					expect(page.getByRole("menuitem").elements()).toHaveLength(2);
					expect(trigger).toHaveAttribute("aria-expanded", "true");
					expect(trigger).toHaveAttribute("aria-controls", menu.id);
				},
			);
			expect(before.map(({ tag }) => tag)).toEqual(["button"]);
			expect(before[0]!.data).not.toHaveProperty("data-popup-open");
			expect(menu).not.toBe(null);
		});
	});
});
