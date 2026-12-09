// MenuRoot: multiple detached triggers, nested menus, a detached trigger's disabled state, and
// triggers in different popovers.

import { beforeEach, describe, expect, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import { page, userEvent } from "vitest/browser";

import { Menu } from "#lib/components/menu/index.js";
import type { MenuPopupState } from "#lib/components/menu/menu-types.js";
import type * as UserAgent from "#lib/foundation/kernel/kernel-user-agent.js";

import { dispatch, moveOnto, scriptedClick } from "../../kit/kit-events.js";
import { settle } from "../../kit/kit-frames.js";
import { away, fakeLeave } from "../../kit/kit-hover.js";
import MenuAcrossPopovers from "./fixtures/menu-across-popovers.svelte";
import MenuControlledTriggerId from "./fixtures/menu-controlled-trigger-id.svelte";
import MenuFilterRootCHandle from "./fixtures/menu-filter-root-c-handle.svelte";
import MenuTriggerDetachedHoverInstant from "./fixtures/menu-trigger-detached-hover-instant.svelte";
import MenuTriggerDetachedLateClose from "./fixtures/menu-trigger-detached-late-close.svelte";
import MenuTriggerOwnRootDisabled from "./fixtures/menu-trigger-own-root-disabled.svelte";
import MenuTriggerTwoTriggerMenu from "./fixtures/menu-trigger-two-trigger-menu.svelte";

function wait(ms: number) {
	return new Promise((resolve) => {
		setTimeout(resolve, ms);
	});
}

beforeEach(async () => {
	await userEvent.unhover(document.body);
});

vi.mock("#lib/foundation/kernel/kernel-user-agent.js", async (importOriginal) => {
	const actual = await importOriginal<typeof UserAgent>();

	return {
		userAgent: {
			...actual.userAgent,
			engine: { ...actual.userAgent.engine, webkit: false },
			screenReader: { ...actual.userAgent.screenReader, voiceOver: false },
		},
	};
});

describe("MenuRoot", () => {
	describe("multiple detached triggers", () => {
		/**
		 * Mirrors the Popover detached-trigger hover fixture: two detached hover
		 * triggers with a real position transition on the positioner and a real exit
		 * transition on the popup, handed off from trigger 1 to trigger 2 so
		 * `instantType` is `trigger-change`.
		 */
		async function renderHoverDetachedTriggers({
			settleTriggerChange = true,
		}: {
			/**
			 * Set to `false` to return while the positioner is still animating to the
			 * new trigger, so the delayed `trigger-change` restoration is still pending.
			 */
			settleTriggerChange?: boolean;
		} = {}) {
			globalThis.SOHEDRA_ANIMATIONS_DISABLED = false;

			const testMenu = Menu.createHandle<number>();
			const instantsWhileEnding: (string | undefined)[] = [];

			const utils = await render(MenuTriggerDetachedHoverInstant, {
				handle: testMenu,
				onRender: (state: MenuPopupState) => {
					if (state.transitionStatus === "ending") {
						instantsWhileEnding.push(state.instant);
					}
				},
			});

			const trigger1 = page.getByRole("button", { name: "Trigger 1" }).element();
			const trigger2 = page.getByRole("button", { name: "Trigger 2" }).element();

			// The pointer moves by script, as the original's user-event moves it, with no hit test: the
			// open hover menu blocks pointer input outside its trigger and popup, so a real pointer
			// can't reach Trigger 2. The real one waits in the corner, away from both triggers.
			await away();
			moveOnto(trigger1);
			await vi.waitFor(() => {
				expect(page.getByTestId("content").element().textContent).toBe("1");
			});
			// Placed at Trigger 1 before the pointer moves on, as the original's slower hover allows,
			// so the move to Trigger 2 runs the position transition.
			await vi.waitFor(() => {
				expect(page.getByTestId("positioner").element().style.transform).not.toBe("");
			});

			const target = trigger2.getBoundingClientRect();
			dispatch(trigger1, "mouseleave", {
				relatedTarget: trigger2,
				clientX: target.x + 1,
				clientY: target.y + 1,
			});
			moveOnto(trigger2);
			await vi.waitFor(() => {
				expect(page.getByTestId("content").element().textContent).toBe("2");
			});

			if (settleTriggerChange) {
				await vi.waitFor(() => {
					// oxlint-disable-next-line vitest/no-conditional-expect -- the helper waits for the handover only when asked
					expect(page.getByTestId("popup").element()).toHaveAttribute(
						"data-instant",
						"trigger-change",
					);
				});
			}

			// The handoff itself legitimately renders `trigger-change` while closing
			// the previous trigger's popup. Only the close that follows matters.
			instantsWhileEnding.length = 0;

			return {
				...utils,
				trigger1,
				trigger2,
				instantsWhileEnding,
				popup: page.getByTestId("popup").element(),
			};
		}

		it("does not apply the trigger-change instant to a hover close after switching triggers", async () => {
			const { trigger2, popup, instantsWhileEnding } = await renderHoverDetachedTriggers();

			fakeLeave(trigger2);
			await vi.waitFor(() => {
				expect(popup).toHaveAttribute("data-ending-style");
			});

			expect(instantsWhileEnding).not.toContain("trigger-change");
		});

		it("does not restore the trigger-change instant when a controlled close commits late", async () => {
			// A controlled consumer can accept the close but commit `open={false}` later. That commit
			// goes straight through the prop without passing back through `setOpen`, so a
			// `trigger-change` restored in the meantime would never be cleared and would collapse the
			globalThis.SOHEDRA_ANIMATIONS_DISABLED = false;

			const instantsWhileEnding: (string | undefined)[] = [];
			// Renders between the close request and its late commit. The restoration
			// has to land in this window, or the test isn't exercising the race.
			const instantsWhileClosePending: (string | undefined)[] = [];
			const openedTriggerIds: (string | undefined)[] = [];

			await render(MenuTriggerDetachedLateClose, {
				switchDuration: 200,
				commitDelay: 400,
				onOpenTrigger: (id: string | undefined) => openedTriggerIds.push(id),
				onRender: (state: MenuPopupState, closeRequested: boolean) => {
					if (state.transitionStatus === "ending") {
						instantsWhileEnding.push(state.instant);
					} else if (closeRequested) {
						instantsWhileClosePending.push(state.instant);
					}
				},
			});

			const trigger1 = page.getByRole("button", { name: "Trigger 1" }).element();
			const trigger2 = page.getByRole("button", { name: "Trigger 2" }).element();

			await userEvent.hover(trigger1);
			await vi.waitFor(() => {
				expect(page.getByTestId("popup").query()).not.toBe(null);
			});

			// Let the first open settle so moving to trigger 2 is a real switch.
			await wait(100);
			await settle();

			await userEvent.hover(trigger2);
			// Request the close while the switch is still animating.
			await userEvent.unhover(trigger2);

			await vi.waitFor(
				() => {
					expect(instantsWhileEnding.length).toBeGreaterThan(0);
				},
				{ timeout: 2000 },
			);

			expect(openedTriggerIds).toEqual(["trigger-1", "trigger-2"]);
			expect(instantsWhileClosePending).toContain("trigger-change");
			expect(instantsWhileEnding).not.toContain("trigger-change");
		});

		it("does not restore the trigger-change instant after a hover close has started", async () => {
			const { trigger2, popup } = await renderHoverDetachedTriggers({
				settleTriggerChange: false,
			});

			const positioner = page.getByTestId("positioner").element();
			await vi.waitFor(() => {
				expect(positioner.getAnimations().length).toBeGreaterThan(0);
			});
			const switchAnimations = positioner.getAnimations();

			fakeLeave(trigger2);
			await vi.waitFor(() => {
				expect(popup).toHaveAttribute("data-ending-style");
			});

			await Promise.all(switchAnimations.map((animation) => animation.finished));
			await settle();

			// Still mid-exit: the stale callback must not have marked it instant and
			// collapsed the transition.
			expect(page.getByTestId("popup").element()).toBe(popup);
			expect(popup).toHaveAttribute("data-ending-style");
			expect(popup).not.toHaveAttribute("data-instant");
		});
	});

	describe("nested menus", () => {
		describe.each([{ mode: "contained" as const }, { mode: "detached" as const }])(
			"with $mode triggers",
			({ mode }) => {
				it("supports keyboard navigation regardless of which trigger opened the menu", async () => {
					await render(MenuTriggerTwoTriggerMenu, { mode });

					const trigger1 = page.getByRole("button", { name: "Trigger 1" }).element();
					const trigger2 = page.getByRole("button", { name: "Trigger 2" }).element();

					await userEvent.click(trigger1);
					await vi.waitFor(() => page.getByTestId("menu").element());
					// The menu focuses itself a frame after opening; keys sent earlier go to the trigger.
					await vi.waitFor(() => {
						expect(page.getByRole("menu").element()).toHaveFocus();
					});

					await userEvent.keyboard("[ArrowDown]");
					await userEvent.keyboard("[ArrowDown]");

					const submenuTrigger = await vi.waitFor(() =>
						page.getByTestId("submenu-trigger").element(),
					);
					await vi.waitFor(() => {
						expect(submenuTrigger).toHaveFocus();
					});

					await userEvent.keyboard("[ArrowRight]");

					const submenuItem = await vi.waitFor(() => page.getByTestId("submenu-item").element());
					await vi.waitFor(() => {
						expect(submenuItem).toHaveFocus();
					});

					await userEvent.keyboard("[ArrowLeft]");
					await vi.waitFor(() => {
						expect(page.getByTestId("submenu").query()).toBe(null);
					});
					expect(submenuTrigger).toHaveFocus();

					await userEvent.keyboard("[Escape]");
					await vi.waitFor(() => {
						expect(page.getByTestId("menu").query()).toBe(null);
					});

					await userEvent.click(trigger2);
					await vi.waitFor(() => page.getByTestId("menu").element());
				});

				it("opens a submenu on click when hover is disabled", async () => {
					await render(MenuTriggerTwoTriggerMenu, {
						mode,
						submenuOpenOnHover: false,
					});

					const trigger1 = page.getByRole("button", { name: "Trigger 1" }).element();
					const trigger2 = page.getByRole("button", { name: "Trigger 2" }).element();

					await userEvent.click(trigger1);
					await vi.waitFor(() => page.getByTestId("menu").element());
					expect(page.getByTestId("submenu").query()).toBe(null);

					const submenuTrigger = page.getByTestId("submenu-trigger").element();
					await userEvent.click(submenuTrigger);

					const submenuItem = await vi.waitFor(() => page.getByTestId("submenu-item").element());
					expect(submenuItem.textContent).toBe("Nested");

					await userEvent.click(submenuItem);
					await vi.waitFor(() => {
						expect(page.getByTestId("menu").query()).toBe(null);
					});

					await userEvent.click(trigger2);
					await vi.waitFor(() => page.getByTestId("menu").element());
					expect(page.getByTestId("submenu").query()).toBe(null);
				});

				it("closes every level when clicking outside the deepest submenu", async () => {
					await render(MenuTriggerTwoTriggerMenu, { mode, content: "deep" });

					const trigger = page.getByRole("button", { name: "Trigger 1" }).element();
					await userEvent.click(trigger);
					await vi.waitFor(() => page.getByTestId("level-1").element());
					// The menu focuses itself a frame after opening; keys sent earlier go to the trigger.
					await vi.waitFor(() => {
						expect(page.getByRole("menu").element()).toHaveFocus();
					});

					await userEvent.keyboard("[ArrowDown]");
					await userEvent.keyboard("[ArrowDown]");

					const submenuTrigger1 = await vi.waitFor(() =>
						page.getByTestId("submenu-trigger-1").element(),
					);
					await vi.waitFor(() => {
						expect(submenuTrigger1).toHaveFocus();
					});

					await userEvent.keyboard("[ArrowRight]");
					await vi.waitFor(() => page.getByTestId("level-2").element());
					await vi.waitFor(() => {
						expect(page.getByRole("menuitem", { name: "Item 2" }).element()).toHaveFocus();
					});

					await userEvent.keyboard("[ArrowDown]");
					const submenuTrigger2 = await vi.waitFor(() =>
						page.getByTestId("submenu-trigger-2").element(),
					);
					await vi.waitFor(() => {
						expect(submenuTrigger2).toHaveFocus();
					});

					await userEvent.keyboard("[ArrowRight]");
					await vi.waitFor(() => page.getByTestId("level-3").element());

					// A scripted click, as the original's: the modal menu's backdrop covers the button.
					scriptedClick(page.getByTestId("outside"));
					await vi.waitFor(() => {
						expect(page.getByTestId("level-1").query()).toBe(null);
					});
					expect(page.getByTestId("level-2").query()).toBe(null);
					expect(page.getByTestId("level-3").query()).toBe(null);
				});

				it("selects nested items with click, drag, release", async () => {
					const clickSpy = vi.fn();
					await render(MenuTriggerTwoTriggerMenu, {
						mode,
						firstItem: "Item 1",
						nestedItem: "Nested Action",
						onNestedClick: clickSpy,
					});

					const trigger1 = page.getByRole("button", { name: "Trigger 1" }).element();
					dispatch(trigger1, "mousedown");

					await vi.waitFor(() => page.getByTestId("menu").element());

					const submenuTrigger = await vi.waitFor(() =>
						page.getByTestId("submenu-trigger").element(),
					);
					await userEvent.hover(submenuTrigger);
					await vi.waitFor(() => page.getByTestId("submenu").element());

					// Wait 200ms to enable mouseup on menu items
					await wait(200);

					const submenuItem = await vi.waitFor(() => page.getByTestId("submenu-item").element());
					dispatch(submenuItem, "mouseup");

					await vi.waitFor(() => {
						expect(page.getByTestId("menu").query()).toBe(null);
					});
					expect(clickSpy.mock.calls.length).toBe(1);

					const trigger2 = page.getByRole("button", { name: "Trigger 2" }).element();
					await userEvent.click(trigger2);
					await vi.waitFor(() => page.getByTestId("menu").element());
				});
			},
		);
	});

	// The original also renders a devtool that serializes the store, which has no counterpart here.
	describe("controlled open and triggerId fed from the change details", () => {
		async function expectOpenWith(item: string) {
			await expect.element(page.getByTestId("popup")).toBeInTheDocument();
			await expect.element(page.getByRole("menuitem")).toHaveTextContent(item);
		}

		async function expectClosed() {
			await expect.element(page.getByTestId("popup")).not.toBeInTheDocument();
		}

		it("opens from each trigger, an item, and both external buttons", async () => {
			await render(MenuControlledTriggerId);

			for (const name of ["Library", "Playback", "Sharing"]) {
				const trigger = page.getByRole("button", { name });
				await userEvent.click(trigger);
				await expectOpenWith(name);
				await expect.element(trigger).toHaveAttribute("aria-expanded", "true");

				await userEvent.click(page.getByRole("menuitem"));
				await expectClosed();
			}

			await userEvent.click(page.getByRole("button", { name: "Library" }));
			await expectOpenWith("Library");
			// Scripted clicks, as the original's: the open modal menu's backdrop covers the triggers.
			scriptedClick(page.getByRole("button", { name: "Sharing" }));
			await expectOpenWith("Sharing");
			scriptedClick(page.getByRole("button", { name: "Sharing" }));
			await expectClosed();

			await userEvent.click(page.getByRole("button", { name: "Open externally" }));
			await expectOpenWith("Playback");
			await userEvent.keyboard("[Escape]");
			await expectClosed();

			await userEvent.click(page.getByRole("button", { name: "Open via handle" }));
			await expectOpenWith("Playback");
			await userEvent.click(page.getByRole("menuitem"));
			await expectClosed();
		});
	});

	describe("prop: disabled", () => {
		it("reads the disabled state of its own root, not an enclosing Menu.Root's", async () => {
			const screen = await render(MenuTriggerOwnRootDisabled, {
				outerDisabled: true,
			});
			const outer = page.getByRole("button", { name: "Outer" });
			const detached = page.getByRole("button", { name: "Detached" });
			await expect.element(outer).toBeDisabled();
			await expect.element(detached).not.toBeDisabled();

			await screen.rerender({ outerDisabled: false });
			await expect.element(outer).not.toBeDisabled();
			await expect.element(detached).toBeDisabled();
		});
	});

	describe("triggers in different popovers", () => {
		it("closes the whole menu from a submenu item after the menu moved to another popover", async () => {
			const handle = Menu.createHandle();
			await render(MenuAcrossPopovers, { handle });

			handle.open("menu-trigger-1");
			await expect
				.element(page.getByRole("button", { name: "Menu 1" }))
				.toHaveAttribute("aria-expanded", "true");
			handle.open("menu-trigger-2");
			await expect
				.element(page.getByRole("button", { name: "Menu 2" }))
				.toHaveAttribute("aria-expanded", "true");

			(page.getByRole("menuitem", { name: "More" }).element() as HTMLElement).focus();
			await userEvent.keyboard("{ArrowRight}");
			await expect.element(page.getByRole("menuitem", { name: "Nested item" })).toHaveFocus();

			await userEvent.keyboard("{Enter}");

			await expect.element(page.getByTestId("menu")).not.toBeInTheDocument();
		});
	});
});

describe("<Menu.FilterProvider><Menu.Root/></Menu.FilterProvider>", () => {
	beforeEach(async () => {
		await userEvent.unhover(document.body);
	});

	describe("handle", () => {
		it("opens from a trigger rendered outside the root", async () => {
			await render(MenuFilterRootCHandle);

			expect(page.getByRole("menu").query()).toBe(null);

			await userEvent.click(page.getByRole("button", { name: "Actions" }).element());

			await vi.waitFor(() => {
				expect(page.getByRole("menu").element()).not.toBe(null);
			});
			await vi.waitFor(() => {
				expect(page.getByRole("searchbox", { name: "Filter actions" }).element()).toHaveFocus();
			});
			expect(page.getByRole("menuitem", { name: "Rename" }).element()).toBeVisible();
		});

		it("does not highlight an item when another detached trigger receives focus", async () => {
			const onItemHighlighted = vi.fn();
			await render(MenuFilterRootCHandle, {
				variant: "two",
				onItemHighlighted,
			});
			await userEvent.click(page.getByRole("button", { name: "First trigger" }).element());
			const input = await vi.waitFor(() =>
				page.getByRole("searchbox", { name: "Filter actions" }).element(),
			);
			await vi.waitFor(() => {
				expect(input).toHaveFocus();
			});
			onItemHighlighted.mockClear();

			page.getByRole("button", { name: "Second trigger" }).element().focus();
			await settle();

			expect(input).not.toHaveAttribute("aria-activedescendant");
			expect(page.getByRole("menuitem", { name: "Rename" }).element()).not.toHaveAttribute(
				"data-highlighted",
			);
			expect(onItemHighlighted).not.toHaveBeenCalled();
		});
	});
});
