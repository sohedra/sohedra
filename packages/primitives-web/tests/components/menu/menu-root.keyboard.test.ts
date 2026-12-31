// Menu.Root keyboard: highlights the first item when the items render a microtask after a keyboard
// opening; moves focus to the first item after a screen reader; sets aria-orientation on a
// horizontal popup; does not render aria-orientation on a vertical popup; changes the highlighted…

import { REASONS } from "@sohedra/primitives-core/foundation/kernel";
// Menu.Root: returns focus on Escape after a controlled root ignores a Shift+Tab close; keeps
// focus in the menu when a Shift+Tab close is canceled; hover opening; opening; warns that nested
// menus ignore the modal prop…
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import { page, userEvent } from "vitest/browser";

import type {} from "#lib/components/menu/menu-types.js";

import { dispatch } from "../../kit/kit-events.js";
import { settle } from "../../kit/kit-frames.js";
import MenuMovingItems from "./fixtures/menu-moving-items.svelte";
import MenuRootACases from "./fixtures/menu-root-a-cases.svelte";
import MenuRootAOpeningMenu from "./fixtures/menu-root-a-opening-menu.svelte";
import MenuRootCDynamic from "./fixtures/menu-root-c-dynamic.svelte";
import MenuWithFields from "./fixtures/menu-with-fields.svelte";

describe("Menu.Root", () => {
	beforeEach(async () => {
		await userEvent.unhover(document.body);
	});

	it.each([
		{ change: "an item came above it", names: ["new", "a", "b", "c"] },
		{ change: "it went first", names: ["b", "a", "c"] },
		{ change: "it went last", names: ["a", "c", "b"] },
		{ change: "others came and went around it", names: ["d", "b", "e", "a"] },
	])(
		"keeps the highlight and the focus on an item, and Enter picks it, once $change",
		async ({ names }) => {
			const log: string[] = [];
			const screen = await render(MenuMovingItems, { names: ["a", "b", "c"], log });
			await userEvent.click(page.getByRole("button", { name: "Open" }));
			await userEvent.keyboard("{ArrowDown}{ArrowDown}");
			const item = page.getByRole("menuitem", { name: "b", exact: true });
			await expect.element(item).toHaveFocus();

			await screen.rerender({ names });
			await settle();

			await expect.element(item).toHaveFocus();
			await expect.element(item).toHaveAttribute("data-highlighted");
			expect(document.querySelectorAll("[data-highlighted]")).toHaveLength(1);
			await userEvent.keyboard("{Enter}");
			expect(log).toEqual(["b"]);
		},
	);

	it("leaves what is typed to a text field in the popup, and takes its arrow down", async () => {
		await render(MenuWithFields);
		await userEvent.click(page.getByRole("button", { name: "Toggle" }));

		await userEvent.click(page.getByTestId("name"));
		await userEvent.keyboard("last lap");
		await expect.element(page.getByTestId("name")).toHaveValue("last lap");
		await expect.element(page.getByTestId("name")).toHaveFocus();

		await userEvent.click(page.getByTestId("first"));
		await userEvent.keyboard("la");
		await expect.element(page.getByTestId("first")).toHaveValue("l");
		await expect.element(page.getByTestId("second")).toHaveValue("a");
		await expect.element(page.getByTestId("second")).toHaveFocus();

		await userEvent.click(page.getByTestId("name"));
		await userEvent.keyboard("{ArrowDown}");
		await expect.element(page.getByRole("menuitem", { name: "Apply" })).toHaveFocus();
	});

	it.each([
		["slider", "Volume"],
		["checkbox", "Muted"],
	] as const)("finds an item by a letter typed on a %s in the popup", async (role, name) => {
		await render(MenuWithFields);
		await userEvent.click(page.getByRole("button", { name: "Toggle" }));

		page.getByRole(role, { name }).element().focus();
		await userEvent.keyboard("l");
		await expect.element(page.getByRole("menuitem", { name: "Last" })).toHaveFocus();
	});

	describe("opening", () => {
		it("highlights the first item when the items render a microtask after a keyboard opening", async () => {
			await render(MenuRootAOpeningMenu, { deferItems: true });

			page.getByTestId("trigger").element().focus();
			await settle();
			await userEvent.keyboard("{ArrowDown}");

			await vi.waitFor(() => {
				expect(page.getByRole("menuitem", { name: "One" }).element()).toHaveFocus();
			});
		});

		it.each([
			{ name: "a zero-size press", init: { width: 0, height: 0 } },
			{
				name: "Chrome's 1x1 pressureless press",
				init: { width: 1, height: 1, pressure: 0 },
			},
		])("moves focus to the first item after a screen reader $name", async ({ init }) => {
			await render(MenuRootAOpeningMenu);
			const trigger = page.getByTestId("trigger").element();

			// Screen readers synthesize the press; the click itself can still report `detail: 1`.
			dispatch(trigger, "pointerdown", {
				pointerType: "mouse",
				buttons: 0,
				...init,
			});
			dispatch(trigger, "mousedown", { detail: 1 });
			dispatch(trigger, "pointerup", { pointerType: "mouse", ...init });
			dispatch(trigger, "mouseup", { detail: 1 });
			dispatch(trigger, "click", { detail: 1 });

			await vi.waitFor(() => {
				expect(page.getByRole("menuitem", { name: "One" }).element()).toHaveFocus();
			});
		});
	});

	describe.each([
		{ name: "contained triggers", variant: "contained" as const },
		{ name: "detached triggers", variant: "detached" as const },
	])("when using $name", ({ variant }) => {
		it("sets aria-orientation on a horizontal popup", async () => {
			await render(MenuRootACases, {
				variant,
				rootProps: { defaultOpen: true, orientation: "horizontal" },
			});

			expect(page.getByRole("menu").element()).toHaveAttribute("aria-orientation", "horizontal");
		});

		it("does not render aria-orientation on a vertical popup", async () => {
			await render(MenuRootACases, {
				variant,
				rootProps: { defaultOpen: true },
			});

			// `menu` is implicitly vertical.
			expect(page.getByRole("menu").element()).not.toHaveAttribute("aria-orientation");
		});

		describe("keyboard navigation", () => {
			it("changes the highlighted item using the arrow keys", async () => {
				await render(MenuRootACases, { variant });

				const trigger = page.getByRole("button", { name: "Toggle" }).element();
				trigger.focus();
				await settle();

				await userEvent.keyboard("[Enter]");

				const item1 = page.getByTestId("item-1").element();
				const item2 = page.getByTestId("item-2").element();
				const item3 = page.getByTestId("item-3").element();

				await vi.waitFor(() => {
					expect(item1).toHaveFocus();
				});

				await userEvent.keyboard("{ArrowDown}");
				await vi.waitFor(() => {
					expect(item2).toHaveFocus();
				});

				await userEvent.keyboard("{ArrowDown}");
				await vi.waitFor(() => {
					expect(item3).toHaveFocus();
				});

				await userEvent.keyboard("{ArrowUp}");
				await vi.waitFor(() => {
					expect(item2).toHaveFocus();
				});
			});

			it("navigates across grouped items with arrow keys and text", async () => {
				await render(MenuRootACases, { variant, content: "groups" });

				const trigger = page.getByRole("button", { name: "Toggle" }).element();
				trigger.focus();
				await settle();
				await userEvent.keyboard("[Enter]");

				const apple = page.getByRole("menuitem", { name: "Apple" }).element();
				const banana = page.getByRole("menuitem", { name: "Banana" }).element();
				const cherry = page.getByRole("menuitem", { name: "Cherry" }).element();

				await vi.waitFor(() => {
					expect(apple).toHaveFocus();
				});
				await userEvent.keyboard("{ArrowDown}");
				await vi.waitFor(() => {
					expect(banana).toHaveFocus();
				});
				await userEvent.keyboard("{ArrowDown}");
				await vi.waitFor(() => {
					expect(cherry).toHaveFocus();
				});

				apple.focus();
				await settle();
				await userEvent.keyboard("c");
				await vi.waitFor(() => {
					expect(cherry).toHaveFocus();
				});
			});

			it("closes with a `detail === 0` click event on keyboard item activation", async () => {
				const openChangeSpy = vi.fn();

				await render(MenuRootACases, {
					variant,
					rootProps: { onOpenChange: openChangeSpy },
				});

				const trigger = page.getByRole("button", { name: "Toggle" }).element();
				trigger.focus();
				await settle();

				await userEvent.keyboard("[Enter]");

				const item1 = page.getByTestId("item-1").element();
				await vi.waitFor(() => {
					expect(item1).toHaveFocus();
				});

				await userEvent.keyboard("[Enter]");

				await vi.waitFor(() => {
					expect(openChangeSpy.mock.lastCall?.[0]).toBe(false);
				});

				expect(openChangeSpy.mock.lastCall?.[1].reason).toBe(REASONS.itemPress);
				// Keyboard activation clicks carry `detail === 0`, which MenuRoot classifies
				// as a keyboard (instant) activation.
				expect((openChangeSpy.mock.lastCall?.[1].event as MouseEvent | undefined)?.detail).toBe(0);
			});

			it("changes the highlighted item using the Home and End keys", async () => {
				await render(MenuRootACases, { variant });

				const trigger = page.getByRole("button", { name: "Toggle" }).element();
				trigger.focus();
				await settle();

				await userEvent.keyboard("[Enter]");
				const item1 = page.getByTestId("item-1").element();
				const item5 = page.getByTestId("item-5").element();

				await vi.waitFor(() => {
					expect(item1).toHaveFocus();
				});

				await userEvent.keyboard("{End}");
				await vi.waitFor(() => {
					expect(item5).toHaveFocus();
				});

				await userEvent.keyboard("{Home}");
				await vi.waitFor(() => {
					expect(item1).toHaveFocus();
				});
			});

			it("includes disabled items during keyboard navigation", async () => {
				await render(MenuRootACases, { variant });

				const trigger = page.getByRole("button", { name: "Toggle" }).element();
				trigger.focus();
				await settle();

				await userEvent.keyboard("[Enter]");

				const item1 = page.getByTestId("item-1").element();
				const item2 = page.getByTestId("item-2").element();
				const disabledItem3 = page.getByTestId("item-3").element();

				await vi.waitFor(() => {
					expect(item1).toHaveFocus();
				});

				await userEvent.keyboard("{ArrowDown}");

				await vi.waitFor(() => {
					expect(item2).toHaveFocus();
				});

				await userEvent.keyboard("{ArrowDown}");

				await vi.waitFor(() => {
					expect(disabledItem3).toHaveFocus();
				});

				expect(disabledItem3).toHaveAttribute("aria-disabled", "true");
			});

			it("skips items hidden with CSS during keyboard navigation", async () => {
				await render(MenuRootACases, { variant, content: "hidden-first" });

				const trigger = page.getByRole("button", { name: "Toggle" }).element();
				trigger.focus();
				await settle();

				await userEvent.keyboard("[Enter]");

				const hiddenItem = page.getByTestId("item-1").element();
				const item2 = page.getByTestId("item-2").element();
				const item3 = page.getByTestId("item-3").element();

				await vi.waitFor(() => {
					expect(item2).toHaveFocus();
				});
				expect(hiddenItem).toHaveAttribute("tabindex", "-1");

				await userEvent.keyboard("{ArrowDown}");
				await vi.waitFor(() => {
					expect(item3).toHaveFocus();
				});

				await userEvent.keyboard("{ArrowUp}");
				await vi.waitFor(() => {
					expect(item2).toHaveFocus();
				});
			});

			describe("text navigation", () => {
				it("changes the highlighted item", async () => {
					await render(MenuRootACases, {
						variant,
						open: true,
						content: "letters",
					});

					const items = page.getByRole("menuitem").elements();

					items[0]!.focus();
					await settle();

					await userEvent.keyboard("c");
					await vi.waitFor(() => {
						expect(page.getByText("Ca", { exact: true }).element()).toHaveFocus();
					});

					expect(page.getByText("Ca", { exact: true }).element()).toHaveAttribute("tabindex", "0");

					await userEvent.keyboard("d");
					await vi.waitFor(() => {
						expect(page.getByText("Cd", { exact: true }).element()).toHaveFocus();
					});

					expect(page.getByText("Cd", { exact: true }).element()).toHaveAttribute("tabindex", "0");
				});

				// JSDOM-only in upstream (`it.skipIf(!false)`); the behaviour is the browser's too. In a
				// browser the menu renders after the click and focuses itself a frame after opening (keys
				// sent earlier go to the trigger), so the items are awaited and the menu's focus with them.
				it("changes the highlighted item using text navigation on label prop", async () => {
					await render(MenuRootACases, { variant, content: "labelled" });

					const trigger = page.getByRole("button", { name: "Toggle" }).element();
					await userEvent.click(trigger);
					// As `findAllByRole`: waits for at least one.
					const items = await vi.waitFor(() => {
						const found = page.getByRole("menuitem").elements();
						expect(found.length).toBeGreaterThan(0);
						return found;
					});
					await settle();
					await vi.waitFor(() => {
						expect(page.getByTestId("menu").element()).toHaveFocus();
					});

					await userEvent.keyboard("b");
					await vi.waitFor(() => {
						expect(items[1]).toHaveFocus();
					});

					await vi.waitFor(() => {
						expect(items[1]).toHaveAttribute("tabindex", "0");
					});

					await userEvent.keyboard("b");
					await vi.waitFor(() => {
						expect(items[2]).toHaveFocus();
					});

					await vi.waitFor(() => {
						expect(items[2]).toHaveAttribute("tabindex", "0");
					});

					await userEvent.keyboard("b");
					await vi.waitFor(() => {
						expect(items[2]).toHaveFocus();
					});

					await vi.waitFor(() => {
						expect(items[2]).toHaveAttribute("tabindex", "0");
					});
				});

				it("skips items hidden with CSS in text navigation", async () => {
					await render(MenuRootACases, {
						variant,
						open: true,
						content: "hidden-apple",
					});

					const hiddenItem = page.getByTestId("item-hidden").element();
					const apricotItem = page.getByTestId("item-apricot").element();
					const bananaItem = page.getByTestId("item-banana").element();

					bananaItem.focus();
					await settle();

					await userEvent.keyboard("a");
					await vi.waitFor(() => {
						expect(apricotItem).toHaveFocus();
					});

					expect(hiddenItem).toHaveAttribute("tabindex", "-1");
				});

				it("skips natively disabled items in text navigation", async () => {
					await render(MenuRootACases, {
						variant,
						open: true,
						content: "native-disabled",
					});

					const appleItem = page.getByText("Apple", { exact: true }).element();
					const bananaItem = page.getByTestId("item-banana").element();
					const blueberryItem = page.getByTestId("item-blueberry").element();

					appleItem.focus();
					await settle();

					await userEvent.keyboard("b");
					await vi.waitFor(() => {
						expect(blueberryItem).toHaveFocus();
					});

					expect(bananaItem).toHaveAttribute("tabindex", "-1");
					expect(bananaItem).not.toHaveAttribute("data-highlighted");
				});

				it("skips the non-stringifiable items", async () => {
					await render(MenuRootACases, {
						variant,
						open: true,
						content: "non-stringifiable",
					});

					const items = page.getByRole("menuitem").elements();

					items[0]!.focus();
					await settle();

					await userEvent.keyboard("b");
					await vi.waitFor(() => {
						expect(page.getByText("Ba", { exact: true }).element()).toHaveFocus();
					});
					expect(page.getByText("Ba", { exact: true }).element()).toHaveAttribute("tabindex", "0");

					await userEvent.keyboard("c");
					await vi.waitFor(() => {
						expect(page.getByText("Bc", { exact: true }).element()).toHaveFocus();
					});
					expect(page.getByText("Bc", { exact: true }).element()).toHaveAttribute("tabindex", "0");
				});

				it("navigate to options with diacritic characters", async () => {
					await render(MenuRootACases, {
						variant,
						open: true,
						content: "diacritic",
					});

					const items = page.getByRole("menuitem").elements();

					items[0]!.focus();
					await settle();

					await userEvent.keyboard("b");
					await vi.waitFor(() => {
						expect(page.getByText("Ba", { exact: true }).element()).toHaveFocus();
					});
					expect(page.getByText("Ba", { exact: true }).element()).toHaveAttribute("tabindex", "0");

					// Playwright types a character off the US layout as text, with no keydown: the key is
					// dispatched, as the original's user-event does.
					dispatch(document.activeElement!, "keydown", { key: "ą" });
					await vi.waitFor(() => {
						expect(page.getByText("Bą", { exact: true }).element()).toHaveFocus();
					});
					expect(page.getByText("Bą", { exact: true }).element()).toHaveAttribute("tabindex", "0");
				});

				it("navigate to next options that begin with diacritic characters", async () => {
					await render(MenuRootACases, {
						variant,
						open: true,
						content: "diacritic-start",
					});

					const items = page.getByRole("menuitem").elements();

					items[0]!.focus();
					await settle();

					// Playwright types a character off the US layout as text, with no keydown: the key is
					// dispatched, as the original's user-event does.
					dispatch(document.activeElement!, "keydown", { key: "ą" });
					await vi.waitFor(() => {
						expect(page.getByText("ąa", { exact: true }).element()).toHaveFocus();
					});
					expect(page.getByText("ąa", { exact: true }).element()).toHaveAttribute("tabindex", "0");
				});

				it("does not trigger the onClick event when Space is pressed during text navigation", async () => {
					const handleClick = vi.fn();

					await render(MenuRootACases, {
						variant,
						open: true,
						content: "click-items",
						onItemClick: handleClick,
					});

					const items = page.getByRole("menuitem").elements();

					items[0]!.focus();
					await settle();

					await userEvent.keyboard("Item T");

					expect(handleClick.mock.calls.length > 0).toBe(false);

					await vi.waitFor(() => {
						expect(items[1]).toHaveFocus();
					});
				});

				it("does not open a submenu when pressing Space during a typeahead session", async () => {
					await render(MenuRootACases, {
						variant,
						open: true,
						content: "playlist-submenu",
					});

					const submenuTrigger = page.getByTestId("submenu-trigger").element();

					submenuTrigger.focus();
					await settle();

					await userEvent.keyboard("Add to p");

					await vi.waitFor(() => {
						expect(submenuTrigger).toHaveFocus();
					});

					await userEvent.keyboard("[Space]");
					expect(page.getByTestId("submenu").query()).toBe(null);

					await userEvent.keyboard("[Space]");
					expect(page.getByTestId("submenu").query()).toBe(null);
				});

				it("opens a focused submenu trigger with Space when not typing", async () => {
					await render(MenuRootACases, { variant, open: true });

					const submenuTrigger = page.getByTestId("submenu-trigger").element();

					submenuTrigger.focus();
					await settle();

					await userEvent.keyboard("[Space]");
					expect(page.getByTestId("submenu").query()).not.toBe(null);
				});

				it('matches "Item 2" after "Item " currently matches "Item 1"', async () => {
					await render(MenuRootACases, {
						variant,
						open: true,
						content: "numbered",
					});

					const item1 = page.getByRole("menuitem", { name: "Item 1" }).element();
					const item2 = page.getByTestId("item-2").element();

					item1.focus();
					await settle();

					await userEvent.keyboard("Item 2");
					expect(item2).toHaveFocus();
				});

				it("matches a submenu trigger label after a space + numeric suffix", async () => {
					await render(MenuRootACases, {
						variant,
						open: true,
						content: "numbered-submenu",
					});

					const item1 = page.getByRole("menuitem", { name: "Item 1" }).element();
					const submenuTrigger = page.getByTestId("submenu-trigger").element();

					item1.focus();
					await settle();

					await userEvent.keyboard("Item 2");
					expect(submenuTrigger).toHaveFocus();
					expect(page.getByTestId("submenu").query()).toBe(null);
				});
			});
		});
	});

	describe("dynamic items", () => {
		beforeEach(() => {
			vi.useFakeTimers({ shouldAdvanceTime: true });
		});

		afterEach(() => {
			vi.useRealTimers();
		});

		it("skips null items when navigating", async () => {
			await render(MenuRootCDynamic);

			const trigger = page.getByText("Toggle", { exact: true }).element();

			trigger.focus();
			await settle();

			await userEvent.keyboard("{ArrowDown}");

			await vi.waitFor(() => {
				expect(page.getByRole("menu").query()).not.toBe(null);
			});

			await userEvent.keyboard("{ArrowDown}");
			await userEvent.keyboard("{ArrowDown}"); // Share
			await userEvent.keyboard("{ArrowDown}"); // loops back to Add to Library

			expect(page.getByRole("menuitem", { name: "Add to Library" }).query()).toHaveFocus();
		});
	});
});
