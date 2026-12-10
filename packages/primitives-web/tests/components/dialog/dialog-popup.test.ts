// Dialog.Popup: the part contract, the keys it passes on, its id, keepMounted, the initial and final
// focus of a modal and a non-modal popup, display: contents ancestors and its style hooks.

import { isInaccessible } from "@testing-library/dom";
import type { Component } from "svelte";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import { page, userEvent } from "vitest/browser";

import type { DialogPopupState } from "#lib/components/dialog/dialog-types.js";
import { Dialog } from "#lib/components/dialog/index.js";
import type { InteractionType } from "#lib/index.js";

import { describeDialogKeysConformance } from "../../conformance/conformance-dialog-keys.js";
import { describeConformance } from "../../conformance/conformance-part.js";
import type {
	ConformanceSetup,
	ConformanceWrapperProps,
} from "../../conformance/conformance-setup.js";
import { dispatch } from "../../kit/kit-events.js";
import { settle, nextFrame } from "../../kit/kit-frames.js";
import { liftPopups } from "../../kit/kit-style.js";
import DialogDemo from "./fixtures/dialog-demo.svelte";
import PartFocusPropsDialog, {
	type FocusPropFactory,
	type FocusTargets,
} from "./fixtures/dialog-focus-props.svelte";
import DialogPopupDisplayContents from "./fixtures/dialog-popup-display-contents.svelte";
import DialogPopupFinalFocus from "./fixtures/dialog-popup-final-focus.svelte";
import DialogPopupKeepMounted from "./fixtures/dialog-popup-keep-mounted.svelte";
import DialogPopupStyleHooks from "./fixtures/dialog-popup-style-hooks.svelte";
import DialogPopupTouch from "./fixtures/dialog-popup-touch.svelte";
import DialogPopupWrapper from "./fixtures/dialog-popup-wrapper.svelte";

// A page's styles put each popup above its modal backdrop.
beforeEach(() => {
	liftPopups();
});

/** The dialog entry, where the server finds each part. */
const DIALOG = new URL("../../../src/components/dialog/index.ts", import.meta.url).href;

/**
 * Dialog.Popup as the conformance suite sees it: in a kept-mounted Portal of a non-modal Root
 * whose `open` the state props set, so a closed popup stays. The Portal renders after mount only,
 * so the server leaves the popup out.
 */
const popupSetup: ConformanceSetup<DialogPopupState> = {
	part: Dialog.Popup as Component<Record<string, unknown>>,
	wrapper: DialogPopupWrapper as Component<ConformanceWrapperProps>,
	defaultTag: "div",
	server: {
		part: { url: DIALOG, name: "Dialog.Popup" },
		wrapper: {
			url: new URL("./fixtures/dialog-popup-wrapper.svelte", import.meta.url).href,
			name: "default",
		},
	},
	state: {
		attribute: "data-open",
		on: { open: true },
		off: { open: false },
		isOn: (state) => state.open,
	},
	clientOnly: true,
	axe: { props: { "aria-label": "Dialog" } },
};

describeConformance("Dialog.Popup", () => popupSetup);

describeDialogKeysConformance("Dialog", () => ({ parts: Dialog }));

describe("Dialog.Popup", () => {
	it("throws a descriptive error when rendered outside <Dialog.Root>", async () => {
		const errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});

		try {
			await expect(render(Dialog.Popup as never)).rejects.toThrow(
				"Sohedra: <Dialog.Popup> must be placed within <Dialog.Root>.",
			);
		} finally {
			errorSpy.mockRestore();
		}
	});

	describe("prop: id", () => {
		it("keeps the generated id the trigger controls when it is undefined", async () => {
			await render(DialogDemo, { popupProps: { id: undefined } });

			await userEvent.click(page.getByRole("button", { name: "Open" }));
			const popup = page.getByRole("dialog");
			await expect.element(popup).toHaveAttribute("id");
			const id = popup.element().id;
			expect(id).not.toBe("");
			await expect
				.element(page.getByRole("button", { name: "Open", includeHidden: true }))
				.toHaveAttribute("aria-controls", id);
		});
	});

	describe("prop: keepMounted", () => {
		it("should keep the dialog mounted when keepMounted=true", async () => {
			await render(DialogPopupKeepMounted, { keepMounted: true });

			expect(isInaccessible(page.getByRole("dialog", { includeHidden: true }).element())).toBe(
				true,
			);
		});

		it.each([
			{ name: "false", keepMounted: false },
			{ name: "undefined", keepMounted: undefined },
		])("should not keep the dialog mounted when keepMounted=$name", async ({ keepMounted }) => {
			await render(DialogPopupKeepMounted, { keepMounted });

			expect(page.getByRole("dialog", { includeHidden: true }).query()).toBe(null);
		});
	});

	// A modal dialog traps focus and marks the rest of the page inert, so it resolves the focus props
	// through a different path than a non-modal one.
	describe.each([
		{ name: "modal", modal: true },
		{ name: "non-modal", modal: false },
	])("$name", ({ modal }) => {
		function renderTest(
			props: {
				popupProps?: { initialFocus?: FocusPropFactory; finalFocus?: FocusPropFactory };
				withPopupInputs?: boolean;
			} = {},
		) {
			return render(PartFocusPropsDialog, {
				modal,
				initialFocus: props.popupProps?.initialFocus,
				finalFocus: props.popupProps?.finalFocus,
				withPopupInputs: props.withPopupInputs ?? false,
			});
		}

		const getTrigger = () => page.getByRole("button", { name: "Open", exact: true }).element();

		function expectClosed() {
			expect(page.getByText("Close", { exact: true }).query()).toBe(null);
		}

		async function findClickableClose() {
			const close = await page.getByText("Close", { exact: true }).findElement();
			await vi.waitFor(() => {
				expect(getComputedStyle(close).pointerEvents).not.toBe("none");
			});
			return close;
		}

		async function closeWithPointer() {
			await userEvent.click(await findClickableClose());
		}

		describe("prop: initialFocus", () => {
			it("focuses the first focusable element by default", async () => {
				await renderTest({ withPopupInputs: true });

				await userEvent.click(getTrigger());
				await vi.waitFor(() => {
					expect(page.getByTestId("inside-1").element()).toHaveFocus();
				});
			});

			it("focuses the element of a ref", async () => {
				await renderTest({
					withPopupInputs: true,
					popupProps: { initialFocus: ({ inside }) => inside },
				});

				await userEvent.click(getTrigger());
				await vi.waitFor(() => {
					expect(page.getByTestId("inside-2").element()).toHaveFocus();
				});
			});

			it.each([
				{
					name: "an element",
					returns: ({ inside }: FocusTargets) => inside,
					focused: "inside-2",
				},
				// `true` and `null` keep the default target, so the spy proves the function was consulted.
				{ name: "true", returns: () => true, focused: "inside-1" },
				{ name: "null", returns: () => null, focused: "inside-1" },
			])(
				"focuses the right element when a function returns $name",
				async ({ returns, focused }) => {
					const initialFocusSpy = vi.fn();
					await renderTest({
						withPopupInputs: true,
						popupProps: {
							initialFocus: (targets) => (openType: InteractionType) => {
								initialFocusSpy(openType);
								return returns(targets);
							},
						},
					});

					await userEvent.click(getTrigger());
					await vi.waitFor(() => {
						expect(page.getByTestId(focused).element()).toHaveFocus();
					});
					expect(initialFocusSpy).toHaveBeenCalledTimes(1);
				},
			);

			it("does not move focus when `false`", async () => {
				await renderTest({
					withPopupInputs: true,
					popupProps: { initialFocus: false },
				});

				const trigger = getTrigger();
				await userEvent.click(trigger);
				await page.getByText("Close", { exact: true }).findElement();
				await nextFrame();
				await settle();

				expect(trigger).toHaveFocus();
			});

			it("passes the interaction type to a function, and does nothing when it returns undefined", async () => {
				const initialFocusSpy = vi.fn();

				await renderTest({
					withPopupInputs: true,
					popupProps: {
						initialFocus:
							({ inside }) =>
							(openType: InteractionType) => {
								initialFocusSpy(openType);
								return openType === "keyboard" ? inside : undefined;
							},
					},
				});

				const trigger = getTrigger();

				await userEvent.click(trigger);
				await vi.waitFor(() => {
					expect(initialFocusSpy).toHaveBeenLastCalledWith("mouse");
				});
				expect(trigger).toHaveFocus();

				await userEvent.keyboard("[Escape]");
				await vi.waitFor(() => {
					expectClosed();
				});

				trigger.focus();
				await settle();
				await userEvent.keyboard("[Enter]");
				await vi.waitFor(() => {
					expect(page.getByTestId("inside-2").element()).toHaveFocus();
				});
				expect(initialFocusSpy).toHaveBeenLastCalledWith("keyboard");

				await userEvent.keyboard("[Escape]");
				await vi.waitFor(() => {
					expectClosed();
				});

				dispatch(trigger, "pointerdown", { pointerType: "touch" });
				dispatch(trigger, "click", { detail: 1 });
				await vi.waitFor(() => {
					expect(initialFocusSpy).toHaveBeenLastCalledWith("touch");
				});
				expect(initialFocusSpy).toHaveBeenCalledTimes(3);
			});

			it("is not called again when the popup closes", async () => {
				const initialFocusSpy = vi.fn();

				await renderTest({
					withPopupInputs: true,
					popupProps: {
						initialFocus:
							({ inside }) =>
							() => {
								initialFocusSpy();
								return inside;
							},
					},
				});

				await userEvent.click(getTrigger());
				await vi.waitFor(() => {
					expect(page.getByTestId("inside-2").element()).toHaveFocus();
				});
				expect(initialFocusSpy).toHaveBeenCalledTimes(1);

				await closeWithPointer();
				await vi.waitFor(() => {
					expect(getTrigger()).toHaveFocus();
				});
				expect(initialFocusSpy).toHaveBeenCalledTimes(1);
			});
		});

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
				await renderTest({ popupProps: { finalFocus: ({ outside }) => outside } });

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
				await page.getByText("Close", { exact: true }).findElement();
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

	describe("prop: initialFocus", () => {
		it("focuses the popup itself rather than inner content when opened by touch", async () => {
			await render(DialogPopupTouch);

			const trigger = page.getByText("Open", { exact: true }).element();
			dispatch(trigger, "pointerdown", { pointerType: "touch" });
			dispatch(trigger, "click", { detail: 1 });

			// On touch the default focuses the popup to avoid opening the virtual keyboard.
			await vi.waitFor(() => {
				expect(page.getByTestId("dialog").element()).toHaveFocus();
			});
			expect(page.getByTestId("input").element()).not.toHaveFocus();
		});
	});

	describe("display: contents ancestors", () => {
		it("keeps initial focus working when the popup is wrapped by a display: contents ancestor", async () => {
			await render(DialogPopupDisplayContents, { variant: "initial" });

			await userEvent.click(page.getByText("Open", { exact: true }).element());

			await vi.waitFor(() => {
				expect(page.getByTestId("dialog-input").element()).toHaveFocus();
			});
		});

		it("keeps trap-focus tab cycling inside the popup when wrapped by a display: contents ancestor", async () => {
			await render(DialogPopupDisplayContents, { variant: "trap" });

			const popup = page.getByTestId("dialog-popup").element();

			await vi.waitFor(() => {
				expect(page.getByTestId("first-input").element()).toHaveFocus();
			});

			await userEvent.keyboard("[Tab]");
			expect(page.getByTestId("second-button").element()).toHaveFocus();

			await userEvent.keyboard("[Tab]");
			await vi.waitFor(() => {
				expect(page.getByTestId("first-input").element()).toHaveFocus();
			});
			expect(page.getByTestId("outside-before").element()).not.toHaveFocus();
			expect(page.getByTestId("outside-after").element()).not.toHaveFocus();

			await userEvent.keyboard("[ShiftLeft>][Tab][/ShiftLeft]");
			await vi.waitFor(() => {
				expect(page.getByTestId("second-button").element()).toHaveFocus();
			});
			expect(popup.contains(document.activeElement)).toBe(true);
		});
	});

	describe("prop: finalFocus", () => {
		it("respects finalFocus when initialFocus points outside the popup", async () => {
			await render(DialogPopupFinalFocus, { withFinalFocus: true });

			await userEvent.click(page.getByText("Open", { exact: true }).element());

			await vi.waitFor(() => {
				expect(page.getByTestId("initial-outside").element()).toHaveFocus();
			});

			await userEvent.click(page.getByText("Close", { exact: true }).element());

			await vi.waitFor(() => {
				expect(page.getByTestId("final-outside").element()).toHaveFocus();
			});
		});

		it("moves final focus to trigger if initialFocus points outside the popup and finalFocus is not specified", async () => {
			await render(DialogPopupFinalFocus);

			await userEvent.click(page.getByText("Open", { exact: true }).element());

			await vi.waitFor(() => {
				expect(page.getByTestId("initial-outside").element()).toHaveFocus();
			});

			await userEvent.click(page.getByText("Close", { exact: true }).element());

			await vi.waitFor(() => {
				expect(page.getByRole("button", { name: "Open", exact: true }).element()).toHaveFocus();
			});
		});
	});

	describe("style hooks", () => {
		it.each([
			{ name: "a parent dialog", parent: "dialog" as const },
			{ name: "a parent alert dialog", parent: "alert" as const },
		])(
			"adds the `nested` and `nested-dialog-open` style hooks if a dialog has $name",
			async ({ parent }) => {
				await render(DialogPopupStyleHooks, { parent });

				const parentDialog = page.getByTestId("parent-dialog").element();
				const nestedDialog = page.getByTestId("nested-dialog").element();

				expect(parentDialog).not.toHaveAttribute("data-nested");
				expect(nestedDialog).toHaveAttribute("data-nested");

				expect(parentDialog).toHaveAttribute("data-nested-dialog-open");
				expect(nestedDialog).not.toHaveAttribute("data-nested-dialog-open");
			},
		);
	});
});
