// Menu.Root: marks items as disabled when controlled open; does not highlight items with text
// navigation when controlled open; does not close or activate items when controlled open; disables
// submenu triggers when controlled open; passes the keydown event for keyboard highlights; passes…

import { REASONS } from "@sohedra/primitives-core/foundation/kernel";
// Menu.Root: does not leave a tabbable item after tabbing out of a keepMounted menu before close;
// prop: highlightItemOnHover; prop: disabled; dynamic items; prop: onItemHighlighted
import { beforeEach, describe, expect, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import { page, server, userEvent } from "vitest/browser";

import { dispatch } from "../../kit/kit-events.js";
import { settle } from "../../kit/kit-frames.js";
import MenuBasicMenu from "./fixtures/menu-basic-menu.svelte";
import MenuRootCHighlightMenu from "./fixtures/menu-root-c-highlight-menu.svelte";
import MenuRootCReportingMenu from "./fixtures/menu-root-c-reporting-menu.svelte";
import MenuRootCTestMenu from "./fixtures/menu-root-c-test-menu.svelte";

describe("Menu.Root", () => {
	beforeEach(async () => {
		await userEvent.unhover(document.body);
	});

	describe("prop: disabled", () => {
		it("marks items as disabled when controlled open", async () => {
			await render(MenuRootCTestMenu, {
				variant: "contents",
				open: true,
				rootProps: { disabled: true },
				content: "item-kinds",
			});

			expect(page.getByTestId("item").element()).toHaveAttribute("data-disabled");
			expect(page.getByTestId("checkbox-item").element()).toHaveAttribute("data-disabled");
			expect(page.getByTestId("radio-item").element()).toHaveAttribute("data-disabled");
		});

		it("does not highlight items with text navigation when controlled open", async () => {
			await render(MenuRootCTestMenu, {
				variant: "contents",
				open: true,
				rootProps: { disabled: true },
				content: "alpha-beta",
			});

			const alpha = page.getByTestId("alpha").element();
			const beta = page.getByTestId("beta").element();

			alpha.focus();
			await settle();

			await userEvent.keyboard("b");
			await settle();

			expect(beta).not.toHaveAttribute("data-highlighted");
			expect(beta).not.toHaveFocus();
		});

		it("does not close or activate items when controlled open", async () => {
			const handleOpenChange = vi.fn();
			const handleClick = vi.fn();
			await render(MenuRootCTestMenu, {
				variant: "contents",
				open: true,
				rootProps: { disabled: true, onOpenChange: handleOpenChange },
				content: "item",
				onItemClick: handleClick,
			});

			// Playwright waits for an aria-disabled element to be enabled: the click is forced.
			await userEvent.click(page.getByTestId("item").element(), { force: true });

			expect(handleClick).not.toHaveBeenCalled();
			expect(handleOpenChange).not.toHaveBeenCalled();
		});

		it("disables submenu triggers when controlled open", async () => {
			await render(MenuRootCTestMenu, {
				variant: "contents",
				open: true,
				rootProps: { disabled: true },
				content: "submenu",
				submenuTriggerProps: { openOnHover: false },
			});

			const submenuTrigger = page.getByTestId("submenu-trigger").element();

			expect(submenuTrigger).toHaveAttribute("data-disabled");

			// Playwright waits for an aria-disabled element to be enabled: the click is forced.
			await userEvent.click(submenuTrigger, { force: true });

			expect(page.getByTestId("submenu-popup").query()).toBe(null);
		});
	});

	describe("prop: onItemHighlighted", () => {
		it("passes the keydown event for keyboard highlights", async () => {
			const onItemHighlighted = vi.fn();
			await render(MenuRootCHighlightMenu, { onItemHighlighted });

			const trigger = page.getByRole("button", { name: "Toggle" }).element();
			trigger.focus();
			await settle();
			await userEvent.keyboard("[Enter]");
			await vi.waitFor(() => {
				expect(page.getByRole("menuitem", { name: "One" }).element()).toHaveFocus();
			});

			await userEvent.keyboard("{ArrowDown}");
			await vi.waitFor(() => {
				expect(page.getByRole("menuitem", { name: "Two" }).element()).toHaveFocus();
			});

			const details = onItemHighlighted.mock.lastCall?.[1];
			expect(details.reason).toBe(REASONS.keyboard);
			expect(details.event).toBeInstanceOf(KeyboardEvent);
			expect(details.event.key).toBe("ArrowDown");
		});

		it("passes the keydown event for typeahead highlights", async () => {
			const onItemHighlighted = vi.fn();
			await render(MenuRootCHighlightMenu, { onItemHighlighted });

			const trigger = page.getByRole("button", { name: "Toggle" }).element();
			trigger.focus();
			await settle();
			await userEvent.keyboard("[Enter]");
			await vi.waitFor(() => {
				expect(page.getByRole("menuitem", { name: "One" }).element()).toHaveFocus();
			});

			await userEvent.keyboard("t");
			await vi.waitFor(() => {
				expect(page.getByRole("menuitem", { name: "Two" }).element()).toHaveFocus();
			});

			const details = onItemHighlighted.mock.lastCall?.[1];
			expect(details.reason).toBe(REASONS.keyboard);
			expect(details.event).toBeInstanceOf(KeyboardEvent);
			expect(details.event.key).toBe("t");
		});

		// WebKit: list navigation ignores a mousemove without movement there (the
		// `isStationaryWebKitPointer`), and this one has none, so the item never highlights.
		it.skipIf(server.browser === "webkit")(
			"passes native mouse and pointer events for pointer highlights",
			async () => {
				const onItemHighlighted = vi.fn();
				await render(MenuRootCHighlightMenu, { onItemHighlighted });

				dispatch(page.getByRole("button", { name: "Toggle" }).element(), "click");
				const item = await vi.waitFor(() => page.getByRole("menuitem", { name: "Two" }).element());
				const hoverEvent = new MouseEvent("mousemove", { bubbles: true });
				dispatch(item, hoverEvent);
				await vi.waitFor(() => {
					expect(onItemHighlighted).toHaveBeenLastCalledWith(item, expect.anything());
				});

				const details = onItemHighlighted.mock.lastCall?.[1];
				expect(details.reason).toBe(REASONS.pointer);
				expect(details.event).toBeInstanceOf(MouseEvent);
				expect(details.event).toBe(hoverEvent);
				expect(details.event).not.toBeInstanceOf(PointerEvent);

				const leaveEvent = new PointerEvent("pointerleave", {
					pointerType: "mouse",
				});
				dispatch(item, leaveEvent);
				await vi.waitFor(() => {
					expect(onItemHighlighted).toHaveBeenLastCalledWith(
						undefined,
						expect.objectContaining({ reason: "pointer", event: leaveEvent }),
					);
				});
				expect(onItemHighlighted.mock.lastCall?.[1].event).toBe(leaveEvent);
			},
		);

		it("passes the mouse event when a submenu trigger is hovered", async () => {
			const onItemHighlighted = vi.fn();
			await render(MenuRootCHighlightMenu, { onItemHighlighted });

			dispatch(page.getByRole("button", { name: "Toggle" }).element(), "click");
			const submenuTrigger = await vi.waitFor(() =>
				page.getByRole("menuitem", { name: "Three" }).element(),
			);
			dispatch(submenuTrigger, "mouseenter");
			await vi.waitFor(() => {
				expect(onItemHighlighted).toHaveBeenLastCalledWith(submenuTrigger, expect.anything());
			});

			const details = onItemHighlighted.mock.lastCall?.[1];
			expect(details.reason).toBe(REASONS.pointer);
			expect(details.event).toBeInstanceOf(MouseEvent);
		});

		describe("reporting after the callback or the list changes", () => {
			async function openWithKeyboard() {
				const trigger = page.getByRole("button", { name: "Toggle" }).element();
				trigger.focus();
				await settle();
				await userEvent.keyboard("[Enter]");
				await vi.waitFor(() => {
					expect(page.getByRole("menuitem", { name: "One" }).element()).toHaveFocus();
				});
			}

			it("does not report a stale highlight reason for a later list change", async () => {
				const onItemHighlighted = vi.fn();
				const view = await render(MenuRootCReportingMenu, {
					onItemHighlighted,
					inserted: false,
				});

				await openWithKeyboard();
				await userEvent.keyboard("[ArrowDown]");
				await vi.waitFor(() => {
					expect(page.getByRole("menuitem", { name: "Two" }).element()).toHaveFocus();
				});
				expect(onItemHighlighted.mock.lastCall?.[1].reason).toBe(REASONS.keyboard);

				onItemHighlighted.mockClear();
				await view.rerender({ inserted: true });

				await vi.waitFor(() => {
					expect(onItemHighlighted).toHaveBeenCalled();
				});
				expect(onItemHighlighted.mock.lastCall?.[1].reason).toBe(REASONS.none);
			});

			it("reports highlights correctly after onItemHighlighted is removed and added back", async () => {
				const onItemHighlighted = vi.fn();
				const view = await render(MenuRootCReportingMenu, {
					onItemHighlighted,
				});

				await openWithKeyboard();
				const one = page.getByRole("menuitem", { name: "One" }).element();
				const two = page.getByRole("menuitem", { name: "Two" }).element();

				// Moving while unobserved, then back once observed again, reports the keyboard move.
				await view.rerender({ onItemHighlighted: undefined });
				await userEvent.keyboard("[ArrowDown]");
				await vi.waitFor(() => {
					expect(two).toHaveFocus();
				});
				await view.rerender({ onItemHighlighted });
				onItemHighlighted.mockClear();
				await userEvent.keyboard("[ArrowUp]");
				await vi.waitFor(() => {
					expect(onItemHighlighted).toHaveBeenLastCalledWith(
						one,
						expect.objectContaining({ reason: REASONS.keyboard }),
					);
				});
			});

			// WebKit: list navigation ignores a mousemove without movement there (the
			// `isStationaryWebKitPointer`), and `user.hover` dispatches one, so the item never
			// highlights.
			it.skipIf(server.browser === "webkit")(
				"reports clearing a highlight made before onItemHighlighted was added",
				async () => {
					const onItemHighlighted = vi.fn();
					const view = await render(MenuRootCReportingMenu);

					await userEvent.click(page.getByRole("button", { name: "Toggle" }).element());
					const one = await vi.waitFor(() => page.getByRole("menuitem", { name: "One" }).element());
					await userEvent.hover(one);
					await vi.waitFor(() => {
						expect(one).toHaveAttribute("data-highlighted");
					});

					await view.rerender({ onItemHighlighted });
					await userEvent.unhover(one);
					await vi.waitFor(() => {
						expect(onItemHighlighted).toHaveBeenLastCalledWith(
							undefined,
							expect.objectContaining({ reason: REASONS.pointer }),
						);
					});
				},
			);
		});
	});
});

describe("Menu smoke", () => {
	it("opens on click, highlights with arrows and closes on item click", async () => {
		const onItemClick = vi.fn();
		await render(MenuBasicMenu, { onItemClick });
		const trigger = page.getByTestId("trigger").element();
		await userEvent.click(trigger);
		const menu = await vi.waitFor(() => page.getByRole("menu").element());
		expect(trigger).toHaveAttribute("aria-expanded", "true");
		expect(trigger).toHaveAttribute("aria-haspopup", "menu");
		expect(trigger.getAttribute("aria-controls")).toBe(menu.id);
		await vi.waitFor(() => expect(menu).toHaveFocus());
		await userEvent.keyboard("{ArrowDown}");
		const items = page.getByRole("menuitem").elements();
		await vi.waitFor(() => expect(items[0]).toHaveFocus());
		expect(items[0]).toHaveAttribute("data-highlighted");
		await userEvent.keyboard("{ArrowDown}");
		await vi.waitFor(() => expect(items[1]).toHaveFocus());
		await userEvent.keyboard("{ArrowDown}");
		await vi.waitFor(() => expect(items[2]).toHaveFocus());
		await userEvent.keyboard("{Enter}");
		expect(onItemClick).toHaveBeenCalledWith("three");
		await vi.waitFor(() => expect(page.getByRole("menu").query()).toBe(null));
		await vi.waitFor(() => expect(trigger).toHaveFocus());
	});

	it("opens with ArrowDown on the trigger, highlighting the first item", async () => {
		await render(MenuBasicMenu);
		const trigger = page.getByTestId("trigger").element();
		trigger.focus();
		await userEvent.keyboard("{ArrowDown}");
		await vi.waitFor(() => page.getByRole("menu").element());
		await vi.waitFor(() => expect(page.getByText("One", { exact: true }).element()).toHaveFocus());
		await userEvent.keyboard("{End}");
		await vi.waitFor(() => expect(page.getByTestId("submenu-trigger").element()).toHaveFocus());
		await userEvent.keyboard("{ArrowRight}");
		await vi.waitFor(() => page.getByTestId("submenu-popup").element());
		await vi.waitFor(() =>
			expect(page.getByText("Nested one", { exact: true }).element()).toHaveFocus(),
		);
		await userEvent.keyboard("{ArrowLeft}");
		await vi.waitFor(() => expect(page.getByTestId("submenu-popup").query()).toBe(null));
		expect(page.getByTestId("submenu-trigger").element()).toHaveFocus();
		await userEvent.keyboard("{Escape}");
		await vi.waitFor(() => expect(page.getByRole("menu").query()).toBe(null));
	});

	it("toggles checkbox and radio items and supports typeahead", async () => {
		await render(MenuBasicMenu);
		await userEvent.click(page.getByTestId("trigger").element());
		await vi.waitFor(() => page.getByRole("menu").element());
		const checkbox = page.getByRole("menuitemcheckbox").element();
		expect(checkbox).toHaveAttribute("aria-checked", "false");
		await userEvent.click(checkbox);
		expect(checkbox).toHaveAttribute("aria-checked", "true");
		expect(page.getByTestId("checkbox-indicator").element()).toHaveAttribute("data-checked");
		const [alpha, beta] = page.getByRole("menuitemradio").elements();
		expect(alpha).toHaveAttribute("aria-checked", "true");
		await userEvent.click(beta);
		expect(beta).toHaveAttribute("aria-checked", "true");
		expect(alpha).toHaveAttribute("aria-checked", "false");
		// The search starts after the highlight (Beta) and wraps; aria-disabled items still match.
		await userEvent.keyboard("t");
		await vi.waitFor(() => expect(page.getByText("Two", { exact: true }).element()).toHaveFocus());
		await userEvent.keyboard("t");
		await vi.waitFor(() =>
			expect(page.getByText("Three", { exact: true }).element()).toHaveFocus(),
		);
	});
});
