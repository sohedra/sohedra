// Select.Root's highlight under the pointer: on a move over an item, or not with
// `highlightItemOnHover` off, the first item on a press that opens it, and the highlight a touch or
// a closing popup leaves in place.

import { describe, expect, it } from "vitest";
import { render } from "vitest-browser-svelte";
import { page, userEvent } from "vitest/browser";

import { dispatch, touchPress } from "../../kit/kit-events.js";
import { settle } from "../../kit/kit-frames.js";
import { holdPointer } from "../../kit/kit-pointer.js";
import { injectStyle } from "../../kit/kit-style.js";
import SelectDemo from "./fixtures/select-demo.svelte";

const ABC = [
	{ value: "a", label: "a" },
	{ value: "b", label: "b" },
	{ value: "c", label: "c" },
];

const trigger = () => page.getByRole("combobox");
const option = (name: string) => page.getByRole("option", { name, exact: true });

/** A real hover, then a move with a movement: Playwright's WebKit reports none for its own moves. */
async function hover(name: string) {
	await userEvent.hover(option(name));
	dispatch(option(name), "mousemove", { movementX: 1, movementY: 1 });
}

describe("Select.Root", () => {
	it("highlights the selected item again when a touch reopens it after leaving it", async () => {
		await render(SelectDemo, { items: ABC });
		// No real input presses with a touch pointer: the touch's events are dispatched.
		touchPress(trigger());
		await expect.element(page.getByRole("listbox")).toBeInTheDocument();
		// Settled, as a user's tap finds it: the opening highlighted the first item.
		await expect.element(option("a")).toHaveAttribute("data-highlighted");
		// The item leaves the page with the click; its leave event comes after.
		const optionB = option("b").element();
		dispatch(optionB, "pointerdown", { pointerType: "touch" });
		dispatch(optionB, "click");
		dispatch(optionB, "mouseleave", { clientX: -1, clientY: -1 });

		touchPress(trigger());

		await expect.element(option("b")).toHaveAttribute("data-highlighted");
	});

	describe("highlightItemOnHover", () => {
		it("highlights an item the pointer moves over by default", async () => {
			await render(SelectDemo, { rootProps: { defaultOpen: true }, items: ABC });

			await hover("b");

			await expect.element(option("b")).toHaveAttribute("data-highlighted");
		});

		it("highlights no item the pointer moves over when off", async () => {
			await render(SelectDemo, {
				rootProps: { defaultOpen: true, highlightItemOnHover: false },
				items: ABC,
			});

			await hover("b");
			await settle();

			await expect.element(option("b")).not.toHaveAttribute("data-highlighted");
		});

		it("keeps the keyboard's highlight when the pointer leaves the popup while off", async () => {
			await render(SelectDemo, {
				rootProps: { defaultOpen: true, highlightItemOnHover: false },
				items: ABC,
			});
			await hover("a");
			const popup = page.getByRole("listbox");
			await expect.element(popup).toHaveFocus();
			await userEvent.keyboard("{ArrowDown}");
			await expect.element(option("a")).toHaveAttribute("data-highlighted");

			await userEvent.unhover(popup);

			await expect.element(option("a")).toHaveAttribute("data-highlighted");
		});
	});

	it("highlights the first item on a press that opens an aligned select with no value", async () => {
		await render(SelectDemo, {
			style: "padding-top: 120px; padding-left: 24px",
			triggerProps: { style: "width: 120px; height: 36px" },
			valueProps: { placeholder: "Pick one" },
			popupProps: { style: "max-height: none" },
			items: ABC,
		});
		await userEvent.hover(trigger());

		const press = await holdPointer();

		await expect.element(option("a")).toHaveAttribute("data-highlighted");
		// Released here, so the release can't reach the next case's select.
		await press.release();
	});

	it("keeps the highlight where it is while the popup animates out", async ({ onTestFinished }) => {
		globalThis.SOHEDRA_ANIMATIONS_DISABLED = false;
		onTestFinished(() => {
			globalThis.SOHEDRA_ANIMATIONS_DISABLED = true;
		});
		injectStyle(`@keyframes select-test-exit { to { opacity: 0; } }
			.select-test-exit[data-ending-style] { animation: select-test-exit 10s; }`);
		await render(SelectDemo, {
			positionerProps: { alignItemWithTrigger: false },
			popupProps: { class: "select-test-exit" },
			items: ABC.slice(0, 2),
		});
		// A script's focus: a click on the trigger would open it with the pointer.
		(trigger().element() as HTMLElement).focus();
		await userEvent.keyboard("{ArrowDown}");
		await expect.element(option("a")).toHaveFocus();
		await userEvent.keyboard("{ArrowDown}");
		await expect.element(option("b")).toHaveFocus();

		await userEvent.keyboard("{Escape}");
		await expect.element(page.getByTestId("popup")).toHaveAttribute("data-ending-style");
		await expect.element(option("b")).toHaveAttribute("data-highlighted");

		// Items moving under the pointer while the popup fades out don't take the highlight. The
		// move is dispatched: Playwright waits for an animating element to settle before it moves.
		dispatch(option("a"), "mousemove", { movementX: 1, movementY: 1 });
		await expect.element(option("b")).toHaveAttribute("data-highlighted");
	});
});
