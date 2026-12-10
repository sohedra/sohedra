// Menu.Popup: throws when rendered outside Menu.Positioner; uses an aria-label instead of the
// trigger label; uses aria-labelledby from a render element; enters the items at the list
// boundary when an arrow key…

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import { page, userEvent } from "vitest/browser";

import type { InteractionType } from "#lib/index.js";

import { dispatch } from "../../kit/kit-events.js";
import { nextFrame, settle } from "../../kit/kit-frames.js";
import MenuDialogKeys from "./fixtures/menu-dialog-keys.svelte";
import MenuPartsPopupCustomContent from "./fixtures/menu-parts-popup-custom-content.svelte";
import MenuPartsPopupFinalFocus from "./fixtures/menu-parts-popup-final-focus.svelte";
import MenuPartsPopupFocusProps, {
	type FocusPropFactory,
	type FocusTargets,
} from "./fixtures/menu-parts-popup-focus-props.svelte";
import MenuPartsPopupLabelled from "./fixtures/menu-parts-popup-labelled.svelte";
import MenuPartsPopupMissingPositioner from "./fixtures/menu-parts-popup-missing-positioner.svelte";

const wait = (ms: number) =>
	new Promise<void>((resolve) => {
		setTimeout(resolve, ms);
	});

describe("Menu.Popup", () => {
	it("throws when rendered outside Menu.Positioner", async () => {
		const errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});

		try {
			await expect(render(MenuPartsPopupMissingPositioner)).rejects.toThrow(
				"Sohedra: <Menu.Popup> must be placed within <Menu.Positioner>.",
			);
		} finally {
			errorSpy.mockRestore();
		}
	});

	it("uses an aria-label instead of the trigger label", async () => {
		await render(MenuPartsPopupLabelled, { variant: "aria-label" });

		const popup = page.getByRole("menu", { name: "Commands" }).element();
		expect(popup).not.toHaveAttribute("aria-labelledby");
	});

	it("uses aria-labelledby from a render element", async () => {
		await render(MenuPartsPopupLabelled, { variant: "render-labelledby" });

		expect(page.getByRole("menu", { name: "Commands" }).element()).toHaveAttribute(
			"aria-labelledby",
			"commands-label",
		);
	});

	it("enters the items at the list boundary when an arrow key leaves custom popup content", async () => {
		await render(MenuPartsPopupCustomContent, { content: "button" });

		await userEvent.click(page.getByRole("button", { name: "Open" }).element());
		const one = await vi.waitFor(() => page.getByRole("menuitem", { name: "One" }).element());
		one.focus();
		await settle();
		await userEvent.keyboard("[ArrowDown]");
		// Mid-list, so continuing from the highlight would reach Three instead.
		await vi.waitFor(() =>
			expect(page.getByRole("menuitem", { name: "Two" }).element()).toHaveFocus(),
		);

		page.getByRole("button", { name: "Custom" }).element().focus();
		await settle();
		await userEvent.keyboard("[ArrowDown]");

		await vi.waitFor(() => expect(one).toHaveFocus());
	});

	it("moves focus into the items when the boundary item is already highlighted", async () => {
		await render(MenuPartsPopupCustomContent, { content: "link" });

		page.getByRole("button", { name: "Open" }).element().focus();
		await settle();
		await userEvent.keyboard("[Enter]");

		const one = await vi.waitFor(() => page.getByRole("menuitem", { name: "One" }).element());
		await vi.waitFor(() => expect(one).toHaveAttribute("data-highlighted"));
		// The highlighted item takes focus a frame after the highlight: let it, so it doesn't take
		// focus back from the link.
		await vi.waitFor(() => expect(one).toHaveFocus());
		page.getByRole("link", { name: "Profile" }).element().focus();
		await settle();
		expect(one).toHaveAttribute("data-highlighted");

		await userEvent.keyboard("[ArrowDown]");
		await vi.waitFor(() => expect(one).toHaveFocus());

		await userEvent.keyboard("[ArrowDown]");
		await vi.waitFor(() =>
			expect(page.getByRole("menuitem", { name: "Two" }).element()).toHaveFocus(),
		);
	});

	it("moves focus into the items when the last item is already highlighted", async () => {
		await render(MenuPartsPopupCustomContent, { content: "link" });

		page.getByRole("button", { name: "Open" }).element().focus();
		await settle();
		await userEvent.keyboard("[ArrowUp]");

		const three = await vi.waitFor(() => page.getByRole("menuitem", { name: "Three" }).element());
		await vi.waitFor(() => expect(three).toHaveAttribute("data-highlighted"));
		// The highlighted item takes focus a frame after the highlight: let it, so it doesn't take
		// focus back from the link.
		await vi.waitFor(() => expect(three).toHaveFocus());
		page.getByRole("link", { name: "Profile" }).element().focus();
		await settle();
		expect(three).toHaveAttribute("data-highlighted");

		await userEvent.keyboard("[ArrowUp]");
		await vi.waitFor(() => expect(three).toHaveFocus());

		await userEvent.keyboard("[ArrowUp]");
		await vi.waitFor(() =>
			expect(page.getByRole("menuitem", { name: "Two" }).element()).toHaveFocus(),
		);
	});

	// The popupFocusPropsTests({ initialFocus: false, createComponent: Root > Trigger "Open"
	// > … > Popup finalFocus > children, Item "Close" }).
	describe("popup focus props", () => {
		function renderTest(
			props: {
				popupProps?: { finalFocus?: FocusPropFactory };
				withPopupInputs?: boolean;
			} = {},
		) {
			return render(MenuPartsPopupFocusProps, {
				finalFocus: props.popupProps?.finalFocus,
				withPopupInputs: props.withPopupInputs ?? false,
			});
		}

		const getTrigger = () => page.getByRole("button", { name: "Open" }).element();

		function expectClosed() {
			expect(page.getByText("Close", { exact: true }).query()).toBe(null);
		}

		async function findClickableClose() {
			const close = await vi.waitFor(() => page.getByText("Close", { exact: true }).element());
			// Positioners ignore pointer events until they have been positioned.
			await vi.waitFor(() => {
				expect(getComputedStyle(close).pointerEvents).not.toBe("none");
			});
			return close;
		}

		async function closeWithPointer() {
			await userEvent.click(await findClickableClose());
		}

		describe("prop: finalFocus", () => {
			it("focuses the trigger by default", async () => {
				await renderTest();

				await userEvent.click(getTrigger());
				await closeWithPointer();

				await vi.waitFor(() => {
					expect(getTrigger()).toHaveFocus();
				});
			});

			it("focuses the element of a ref", async () => {
				await renderTest({
					popupProps: { finalFocus: ({ outside }) => outside },
				});

				await userEvent.click(getTrigger());
				await closeWithPointer();

				await vi.waitFor(() => {
					expect(page.getByTestId("outside-target").element()).toHaveFocus();
				});
			});

			it.each([
				{
					name: "an element",
					returns: ({ outside }: FocusTargets) => outside,
					getFocused: () => page.getByTestId("outside-target").element(),
				},
				// `true` and `null` keep the default target, so the spy proves the function was consulted.
				{ name: "true", returns: () => true, getFocused: getTrigger },
				{ name: "null", returns: () => null, getFocused: getTrigger },
			])(
				"focuses the right element when a function returns $name",
				async ({ returns, getFocused }) => {
					const finalFocusSpy = vi.fn();
					await renderTest({
						popupProps: {
							finalFocus: (targets) => (closeType: InteractionType) => {
								finalFocusSpy(closeType);
								return returns(targets);
							},
						},
					});

					await userEvent.click(getTrigger());
					await closeWithPointer();

					await vi.waitFor(() => {
						expect(getFocused()).toHaveFocus();
					});
					expect(finalFocusSpy).toHaveBeenCalledTimes(1);
				},
			);

			it("does not move focus when `false`", async () => {
				await renderTest({ popupProps: { finalFocus: false } });

				await userEvent.click(getTrigger());
				await closeWithPointer();
				await vi.waitFor(() => {
					expectClosed();
				});
				await nextFrame();
				await settle();

				expect(getTrigger()).not.toHaveFocus();
				// The focused close control was removed, so focus falls back to the body.
				expect(document.body).toHaveFocus();
			});

			it("passes the close type to a function", async () => {
				const finalFocusSpy = vi.fn();

				await renderTest({
					popupProps: {
						finalFocus:
							({ outside }) =>
							(closeType: InteractionType) => {
								finalFocusSpy(closeType);
								return closeType === "keyboard" ? outside : true;
							},
					},
				});

				const trigger = getTrigger();

				await userEvent.click(trigger);
				// user-event's synthetic clicks carry no pointer type, so the mouse press is dispatched
				// directly.
				const close = await findClickableClose();
				dispatch(close, "pointerdown", { pointerType: "mouse" });
				dispatch(close, "click", { detail: 1 });
				await vi.waitFor(() => {
					expectClosed();
				});
				await vi.waitFor(() => {
					expect(trigger).toHaveFocus();
				});
				expect(finalFocusSpy).toHaveBeenNthCalledWith(1, "mouse");

				await userEvent.click(trigger);
				await vi.waitFor(() => page.getByText("Close", { exact: true }).element());
				await nextFrame();
				await settle();
				await userEvent.keyboard("[Escape]");
				await vi.waitFor(() => {
					expect(page.getByTestId("outside-target").element()).toHaveFocus();
				});
				expect(finalFocusSpy).toHaveBeenNthCalledWith(2, "keyboard");
				expect(finalFocusSpy).toHaveBeenCalledTimes(2);
			});
		});
	});

	describe("prop: finalFocus", () => {
		it("receives the interaction type of the item press that closed the menu", async () => {
			const finalFocus = vi.fn(() => true);

			await render(MenuPartsPopupFinalFocus, { finalFocus });

			const trigger = page.getByText("Open", { exact: true }).element();

			await userEvent.click(trigger);
			const item = await vi.waitFor(() => page.getByText("Close", { exact: true }).element());
			dispatch(item, "pointerdown", { pointerType: "mouse" });
			dispatch(item, "click", { detail: 1 });
			await vi.waitFor(() => {
				expect(trigger).toHaveFocus();
			});
			expect(finalFocus).toHaveBeenLastCalledWith("mouse");

			await userEvent.keyboard("{Enter}");
			await vi.waitFor(() => page.getByText("Close", { exact: true }).element());
			await userEvent.keyboard("{Enter}");
			await vi.waitFor(() => {
				expect(trigger).toHaveFocus();
			});
			expect(finalFocus).toHaveBeenLastCalledWith("keyboard");
		});

		it("receives the mouse interaction type after a drag-release item selection", async () => {
			const finalFocus = vi.fn(() => true);

			await render(MenuPartsPopupFinalFocus, { finalFocus });

			const trigger = page.getByText("Open", { exact: true }).element();
			dispatch(trigger, "mousedown");
			const item = await vi.waitFor(() => page.getByText("Close", { exact: true }).element());

			// Drag-release selection is only armed 200ms after the trigger press.
			await wait(200);
			await settle();
			dispatch(item, "mouseup");

			await vi.waitFor(() => {
				expect(page.getByText("Close", { exact: true }).query()).toBe(null);
			});
			expect(finalFocus).toHaveBeenLastCalledWith("mouse");
		});
	});
});

// Menu's rows of the dialog popups' key tests: a dialog under a Menu.Root, or inside its submenu.
describe("composite key propagation", () => {
	let receivedKeys: string[];
	function recordKey(event: KeyboardEvent) {
		receivedKeys.push(event.key);
	}
	beforeEach(() => {
		receivedKeys = [];
		document.addEventListener("keydown", recordKey);
	});
	afterEach(() => {
		document.removeEventListener("keydown", recordKey);
	});

	it("lets document listeners receive navigation keys when under a Menu.Root with no open menu", async () => {
		await render(MenuDialogKeys, { scenario: "under-root" });
		const editor = page.getByRole("textbox", { name: "Editor" });
		await userEvent.click(editor);
		await expect.element(editor).toHaveFocus();

		await userEvent.keyboard("[ArrowUp][ArrowDown][ArrowLeft][ArrowRight][Home][End]");
		expect(receivedKeys).toEqual([
			"ArrowUp",
			"ArrowDown",
			"ArrowLeft",
			"ArrowRight",
			"Home",
			"End",
		]);
	});

	it("keeps the parent submenu open when ArrowLeft is pressed in a dialog inside it", async () => {
		await render(MenuDialogKeys, { scenario: "in-submenu" });
		const submenuTrigger = page.getByRole("menuitem", { name: "More" });
		const editor = page.getByRole("textbox", { name: "Editor" });
		(editor.element() as HTMLElement).focus();
		await settle();
		expect(editor.element()).toHaveFocus();
		await expect.element(submenuTrigger).toHaveAttribute("aria-expanded", "true");

		await userEvent.keyboard("[ArrowLeft]");
		await settle();
		expect(submenuTrigger.element()).toHaveAttribute("aria-expanded", "true");
		expect(editor.element()).toHaveFocus();
	});
});
