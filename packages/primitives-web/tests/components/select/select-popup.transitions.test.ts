// Select.Popup and Select.Positioner's `data-instant` and state `instant`: `click` for a keyboard
// press or an arrow key that opens or closes, `dismiss` for Escape, none for a mouse press or a drag
// release (on fake timers, DOM read with a plain `expect`), none once the app's `open` moves it.

import { describe, expect, it, onTestFinished } from "vitest";
import { render } from "vitest-browser-svelte";
import { page, userEvent } from "vitest/browser";

import type { SelectPopupState } from "#lib/components/select/select-types.js";

import { dispatch } from "../../kit/kit-events.js";
import { nextFrame, settle } from "../../kit/kit-frames.js";
import { injectStyle } from "../../kit/kit-style.js";
import { rest, useFakeTime } from "../../kit/kit-time.js";
import SelectDemo from "./fixtures/select-demo.svelte";

const AB = [
	{ value: "a", label: "a" },
	{ value: "b", label: "b" },
];

const trigger = () => page.getByTestId("trigger");
const popup = () => page.getByTestId("popup");
const positioner = () => page.getByTestId("positioner");
const option = (name: string) => page.getByRole("option", { name, exact: true });

/**
 * The select, not aligned with its trigger; `closing` collects the `instant` state the popup
 * renders with while closed.
 */
async function setup(props: { open?: boolean } = {}) {
	const closing: Array<string | undefined> = [];
	const screen = await render(SelectDemo, {
		...props,
		items: AB,
		positionerProps: { alignItemWithTrigger: false },
		popupProps: {
			class: (state: SelectPopupState) => {
				if (!state.open) {
					closing.push(state.instant);
				}
				return undefined;
			},
		},
	});
	return { screen, closing };
}

/** Opens the select with a mouse click: the popup takes focus and skips no transition. */
async function openWithMouse() {
	await userEvent.click(trigger());
	await expect.element(popup()).toHaveFocus();
	await expect.element(popup()).toHaveAttribute("data-open");
	await expect.element(popup()).not.toHaveAttribute("data-instant");
}

/** Focuses the trigger from a script, as the cases before a key do: a click would open it. */
function focusTrigger() {
	(trigger().element() as HTMLElement).focus();
}

describe("Select.Popup", () => {
	describe("data-instant", () => {
		it('is "dismiss" when Escape closes the popup', async () => {
			const { closing } = await setup();
			await openWithMouse();
			closing.length = 0;

			await userEvent.keyboard("{Escape}");

			await expect.element(popup()).not.toHaveAttribute("data-open");
			expect(closing[0]).toBe("dismiss");
		});

		it('is "click" on the popup and the positioner when Enter on the trigger opens it', async () => {
			await setup();
			focusTrigger();

			await userEvent.keyboard("{Enter}");

			await expect.element(popup()).toHaveAttribute("data-open");
			await expect.element(popup()).toHaveAttribute("data-instant", "click");
			await expect.element(positioner()).toHaveAttribute("data-instant", "click");
		});

		it('is "click" on the popup and the positioner when an arrow key opens it', async () => {
			await setup();
			focusTrigger();

			await userEvent.keyboard("{ArrowDown}");

			await expect.element(popup()).toHaveAttribute("data-open");
			await expect.element(popup()).toHaveAttribute("data-instant", "click");
			await expect.element(positioner()).toHaveAttribute("data-instant", "click");
		});

		it('is "click" when Enter on an item closes the popup', async () => {
			const { closing } = await setup();
			await openWithMouse();
			await userEvent.keyboard("{ArrowDown}");
			await expect.element(option("a")).toHaveFocus();
			closing.length = 0;

			await userEvent.keyboard("{Enter}");

			await expect.element(trigger()).toHaveTextContent("a");
			await expect.element(popup()).not.toHaveAttribute("data-open");
			expect(closing[0]).toBe("click");
		});

		it("is absent when a mouse click on an item closes the popup", async () => {
			const { closing } = await setup();
			await openWithMouse();
			closing.length = 0;

			await userEvent.click(option("a"));

			await expect.element(trigger()).toHaveTextContent("a");
			await expect.element(popup()).not.toHaveAttribute("data-open");
			expect(closing).not.toHaveLength(0);
			expect(closing[0]).toBe(undefined);
		});

		it("is removed when the app's `open` reopens the popup after a dismissal", async () => {
			const { screen } = await setup({ open: false });
			await openWithMouse();
			await userEvent.keyboard("{Escape}");
			await expect.element(popup()).not.toHaveAttribute("data-open");

			await screen.rerender({ open: true });

			await expect.element(popup()).toHaveAttribute("data-open");
			await expect.element(popup()).not.toHaveAttribute("data-instant");
		});

		describe("a drag from the trigger", () => {
			useFakeTime();

			it("is absent when the drag releases on an item", async () => {
				const { closing } = await setup();
				// The press, the drag and the release are dispatched: the drag's distance is what
				// lets the release choose, and Playwright's moves report none in WebKit.
				dispatch(trigger(), "mousedown");
				await nextFrame();
				await settle();
				expect(popup().element()).toHaveAttribute("data-open");
				const item = option("a").element();
				dispatch(item, "pointerenter", { pointerType: "mouse" });
				for (let i = 0; i < 4; i += 1) {
					dispatch(item, "pointermove", { pointerType: "mouse", buttons: 1, movementY: 2 });
				}
				await rest(100);
				closing.length = 0;

				dispatch(item, "mouseup");
				await settle();

				expect(trigger().element()).toHaveTextContent("a");
				expect(trigger().element()).toHaveAttribute("aria-expanded", "false");
				expect(closing).not.toHaveLength(0);
				expect(closing[0]).toBe(undefined);
			});
		});

		// A long exit animation keeps the closed popup in the document, where the attribute is read.
		describe("with an app-owned `open` and an exit animation", () => {
			async function setupAnimated() {
				globalThis.SOHEDRA_ANIMATIONS_DISABLED = false;
				onTestFinished(() => {
					globalThis.SOHEDRA_ANIMATIONS_DISABLED = true;
				});
				injectStyle(`
					@keyframes select-instant-exit { to { opacity: 0; } }
					.select-instant-exit[data-ending-style] { animation: select-instant-exit 10s linear; }
				`);
				const screen = await render(SelectDemo, {
					open: false,
					items: [{ value: "a", label: "a" }],
					positionerProps: { alignItemWithTrigger: false },
					popupProps: { class: "select-instant-exit" },
				});
				focusTrigger();
				await userEvent.keyboard("{Enter}");
				await expect.element(popup()).toHaveAttribute("data-open");
				return screen;
			}

			it('stays "dismiss" when the app accepts an Escape close', async () => {
				await setupAnimated();

				await userEvent.keyboard("{Escape}");

				await expect.element(popup()).toHaveAttribute("data-ending-style");
				await expect.element(popup()).toHaveAttribute("data-instant", "dismiss");
			});

			it("is removed when the app closes a popup a key opened", async () => {
				const screen = await setupAnimated();
				await expect.element(popup()).toHaveAttribute("data-instant", "click");
				// The app's `open` catches up with the opening the select wrote back, so the close
				// below is a change of the prop.
				await screen.rerender({ open: true });

				await screen.rerender({ open: false });

				await expect.element(popup()).toHaveAttribute("data-ending-style");
				await expect.element(popup()).not.toHaveAttribute("data-instant");
			});

			it("is removed when the app reopens the popup during a dismissal", async () => {
				const screen = await setupAnimated();
				await userEvent.keyboard("{Escape}");
				await expect.element(popup()).toHaveAttribute("data-ending-style");

				await screen.rerender({ open: true });

				await expect.element(popup()).toHaveAttribute("data-open");
				await expect.element(popup()).not.toHaveAttribute("data-instant");
			});
		});
	});
});
