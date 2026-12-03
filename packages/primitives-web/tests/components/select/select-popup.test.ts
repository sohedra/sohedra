// Select.Popup: the error outside a positioner, focus moving into its items, the listbox role and
// its links on the popup or on a Select.List, its inline styles kept through measurement, and where
// finalFocus sends focus once it closes.

import { isInaccessible } from "@testing-library/dom";
import { createAttachmentKey } from "svelte/attachments";
import { describe, expect, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import { page, userEvent } from "vitest/browser";

import { nextFrame } from "../../kit/kit-frames.js";
import SelectDemo from "./fixtures/select-demo.svelte";
import SelectPlain from "./fixtures/select-plain.svelte";
import SelectPopupWithoutPositioner from "./fixtures/select-popup-without-positioner.svelte";

const trigger = () => page.getByRole("combobox");
const option = (name: string) => page.getByRole("option", { name, exact: true });
const outside = () => page.getByRole("button", { name: "Outside" });

/** Moves focus to `target` from a script: a click on the trigger would open it with the pointer. */
async function focus(target: ReturnType<typeof page.getByRole>) {
	(target.element() as HTMLElement).focus();
	await expect.element(target).toHaveFocus();
}

describe("Select.Popup", () => {
	it("throws a descriptive error when rendered outside Select.Positioner", async () => {
		const errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});

		try {
			await expect(render(SelectPopupWithoutPositioner)).rejects.toThrow(
				"Sohedra: <Select.Popup> must be placed within <Select.Positioner>.",
			);
		} finally {
			errorSpy.mockRestore();
		}
	});

	it("moves focus into the items when the first item is already highlighted", async () => {
		await render(SelectDemo, {
			rootProps: { defaultValue: "a" },
			popupButton: "Select all",
			listProps: {},
			items: [
				{ value: "a", label: "a" },
				{ value: "b", label: "b" },
				{ value: "c", label: "c" },
			],
		});
		await focus(trigger());
		await userEvent.keyboard("[Enter]");
		const a = option("a");
		await expect.element(a).toHaveAttribute("data-highlighted");
		// The opening focuses the highlighted item a frame or more later in WebKit; moving focus
		// before it lands would see it taken back.
		await expect.element(a).toHaveFocus();
		// A script's focus: WebKit doesn't focus a clicked button.
		await focus(page.getByRole("button", { name: "Select all" }));
		await expect.element(a).toHaveAttribute("data-highlighted");

		await userEvent.keyboard("[ArrowDown]");
		await expect.element(a).toHaveFocus();

		await userEvent.keyboard("[ArrowDown]");
		await expect.element(option("b")).toHaveFocus();
	});

	describe("focus guards", () => {
		it("sit around a popup in a Portal, and not around one in place that isn't modal", async () => {
			const items = [
				{ value: "a", text: "a" },
				{ value: "b", text: "b" },
			];
			const screen = await render(SelectPlain, { open: true, items });
			await expect.element(page.getByRole("listbox")).toBeVisible();
			expect(page.getByRole("listbox").element().previousElementSibling?.tagName).toBe("SPAN");

			await screen.rerender({ open: true, items, portal: false, modal: false });
			await expect.element(page.getByRole("listbox")).toBeVisible();
			expect(page.getByRole("listbox").element().previousElementSibling?.tagName).not.toBe("SPAN");
		});
	});

	describe("the listbox", () => {
		it("is the popup itself when there is no Select.List", async () => {
			await render(SelectDemo, { rootProps: { multiple: true }, items: [] });
			await expect.element(trigger()).not.toHaveAttribute("aria-controls");
			await expect.element(trigger()).toHaveAttribute("aria-expanded", "false");

			await userEvent.click(trigger());

			const popup = page.getByTestId("popup");
			await expect.element(page.getByRole("listbox")).toBeInTheDocument();
			expect(popup.element()).toBe(page.getByRole("listbox").element());
			expect(popup.element().id).not.toBe("");
			await expect.element(popup).toHaveAttribute("aria-multiselectable", "true");
			await expect.element(trigger()).toHaveAttribute("aria-controls", popup.element().id);
			await expect.element(trigger()).toHaveAttribute("aria-expanded", "true");
			await expect.element(trigger()).toHaveAttribute("aria-haspopup", "listbox");
		});

		it("is the Select.List when there is one, inside a presentational popup", async () => {
			await render(SelectDemo, {
				rootProps: { multiple: true },
				listProps: {},
				items: [
					{ value: "1", label: "Item 1" },
					{ value: "2", label: "Item 2" },
				],
			});
			await expect.element(trigger()).not.toHaveAttribute("aria-controls");
			await expect.element(trigger()).toHaveAttribute("aria-expanded", "false");
			await expect.element(trigger()).toHaveAttribute("aria-haspopup", "listbox");

			await userEvent.click(trigger());

			const popup = page.getByTestId("popup");
			const list = page.getByTestId("list");
			await expect.element(page.getByRole("listbox")).toBeInTheDocument();
			expect(list.element()).toBe(page.getByRole("listbox").element());
			await expect.element(list).toHaveAttribute("aria-multiselectable");
			await expect.element(popup).toHaveAttribute("role", "presentation");
			await expect.element(popup).not.toHaveAttribute("aria-multiselectable");
			expect(list.element().id).not.toBe("");
			await expect.element(trigger()).toHaveAttribute("aria-controls", list.element().id);
			await expect.element(trigger()).not.toHaveAttribute("aria-controls", popup.element().id);
			await expect.element(trigger()).toHaveAttribute("aria-expanded", "true");
			await expect.element(trigger()).toHaveAttribute("aria-haspopup", "listbox");
		});
	});

	it("keeps its transform-related inline styles once it is measured", async () => {
		let popupElement: HTMLElement | null = null;
		await render(SelectDemo, {
			open: true,
			items: [{ value: "1", label: "Item 1" }],
			popupProps: {
				[createAttachmentKey()]: (node: HTMLElement) => {
					node.style.setProperty("transform", "translateX(10px)");
					node.style.setProperty("scale", "0.8");
					node.style.setProperty("translate", "1px 2px");
					popupElement = node;
				},
			},
		});

		await expect.element(page.getByTestId("positioner")).toHaveAttribute("data-side");

		const element = popupElement as HTMLElement | null;
		expect(element).not.toBe(null);
		expect(element!.style.getPropertyValue("transform")).toBe("translateX(10px)");
		expect(element!.style.getPropertyValue("scale")).toBe("0.8");
		expect(element!.style.getPropertyValue("translate")).toBe("1px 2px");
	});

	describe("finalFocus", () => {
		const CLOSE = [{ value: "close", label: "Close" }];

		/** Opens the select, and closes it with a click on its item. */
		async function openAndCloseWithPointer() {
			await userEvent.click(trigger());
			await userEvent.click(option("Close"));
			await expect.element(trigger()).toHaveAttribute("aria-expanded", "false");
		}

		it("focuses the trigger by default", async () => {
			await render(SelectDemo, { items: CLOSE });

			await openAndCloseWithPointer();

			await expect.element(trigger()).toHaveFocus();
		});

		it("focuses the element it is given", async () => {
			const screen = await render(SelectDemo, { items: CLOSE });
			await screen.rerender({ popupProps: { finalFocus: outside().element() as HTMLElement } });

			await openAndCloseWithPointer();

			await expect.element(outside()).toHaveFocus();
		});

		it.each([
			{ name: "an element", returns: () => outside().element() as HTMLElement, focused: outside },
			{ name: "true", returns: () => true, focused: trigger },
			{ name: "null", returns: () => null, focused: trigger },
		])("focuses the right element when a function returns $name", async ({ returns, focused }) => {
			const finalFocusSpy = vi.fn();
			await render(SelectDemo, {
				items: CLOSE,
				popupProps: {
					finalFocus: (closeType) => {
						finalFocusSpy(closeType);
						return returns();
					},
				},
			});

			await openAndCloseWithPointer();

			await expect.element(focused()).toHaveFocus();
			expect(finalFocusSpy).toHaveBeenCalledTimes(1);
		});

		it("leaves focus where it is when false", async () => {
			await render(SelectDemo, { items: CLOSE, popupProps: { finalFocus: false } });

			await openAndCloseWithPointer();
			await nextFrame();

			await expect.element(trigger()).not.toHaveFocus();
		});

		it("passes a function the way the popup closed", async () => {
			const finalFocusSpy = vi.fn();
			await render(SelectDemo, {
				items: CLOSE,
				popupProps: {
					finalFocus: (closeType) => {
						finalFocusSpy(closeType);
						return closeType === "keyboard" ? (outside().element() as HTMLElement) : true;
					},
				},
			});

			await openAndCloseWithPointer();
			await expect.poll(() => isInaccessible(page.getByText("Close").element())).toBe(true);
			await expect.element(trigger()).toHaveFocus();
			expect(finalFocusSpy).toHaveBeenNthCalledWith(1, "mouse");

			await userEvent.click(trigger());
			await expect.element(option("Close")).toBeVisible();
			await nextFrame();
			await userEvent.keyboard("[Escape]");
			await expect.element(outside()).toHaveFocus();
			expect(finalFocusSpy).toHaveBeenNthCalledWith(2, "keyboard");
			expect(finalFocusSpy).toHaveBeenCalledTimes(2);
		});

		it("passes a function a keyboard close when Enter picks an item", async () => {
			const finalFocus = vi.fn(() => true);
			await render(SelectDemo, { items: CLOSE, popupProps: { finalFocus } });
			await focus(trigger());

			await userEvent.keyboard("{ArrowDown}");
			await expect.element(option("Close")).toHaveFocus();
			await userEvent.keyboard("{Enter}");

			await expect.element(trigger()).toHaveAttribute("aria-expanded", "false");
			expect(finalFocus).toHaveBeenLastCalledWith("keyboard");
		});
	});
});
