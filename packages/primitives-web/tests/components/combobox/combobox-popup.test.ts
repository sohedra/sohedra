// Combobox.Popup: exposes open state via data attributes mapping; sets role to presentation when
// input renders outside the popup; sets role to dialog when input renders inside the popup; focuses
// the popup instead of its input when opened by touch; honors initialFocus={false}; returns focus…

import { beforeEach, describe, expect, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import { page, userEvent } from "vitest/browser";

import { dispatch } from "../../kit/kit-events.js";
import { enterValue } from "../../kit/kit-form.js";
import ComboboxTree from "./fixtures/combobox-tree.svelte";

const insidePopup = {
	inputInside: true,
	withTrigger: true,
	withValue: true,
};

function addCloseAnimation(onTestFinished: (fn: () => void) => void) {
	globalThis.SOHEDRA_ANIMATIONS_DISABLED = false;
	// Long enough that a slow run still reopens before the close finishes.
	const style = document.createElement("style");
	style.textContent = `
    @keyframes combobox-close-test {
      to {
        opacity: 0;
      }
    }

    .animation-test-popup[data-ending-style] {
      animation: combobox-close-test 10s linear;
    }
  `;
	document.head.append(style);
	onTestFinished(() => {
		globalThis.SOHEDRA_ANIMATIONS_DISABLED = true;
		style.remove();
	});
}

describe("Combobox.Popup", () => {
	beforeEach(() => {
		globalThis.SOHEDRA_ANIMATIONS_DISABLED = true;
	});

	it("exposes open state via data attributes mapping", async () => {
		await render(ComboboxTree, { withList: false, rootProps: { defaultOpen: true } });

		const popup = await vi.waitFor(() => page.getByTestId("popup").element());
		expect(popup).toHaveAttribute("data-open");
	});

	it("sets role to presentation when input renders outside the popup", async () => {
		await render(ComboboxTree, {
			withList: false,
			items: ["Apple"],
			rootProps: { defaultOpen: true },
		});

		const popup = await vi.waitFor(() => page.getByTestId("popup").element());
		await vi.waitFor(() => {
			expect(popup).toHaveAttribute("role", "presentation");
		});
	});

	it("sets role to dialog when input renders inside the popup", async () => {
		await render(ComboboxTree, {
			withList: false,
			inputInside: true,
			items: ["Apple"],
			rootProps: { defaultOpen: true },
		});

		const popup = await vi.waitFor(() => page.getByTestId("popup").element());
		await vi.waitFor(() => {
			expect(popup).toHaveAttribute("role", "dialog");
		});
	});

	it("focuses the popup instead of its input when opened by touch", async () => {
		await render(ComboboxTree, { withList: false, inputInside: true, withTrigger: true });

		const trigger = page.getByTestId("trigger").element();
		dispatch(trigger, "pointerdown", { pointerType: "touch" });
		dispatch(trigger, "mousedown");

		await vi.waitFor(() => {
			expect(page.getByTestId("popup").element()).toHaveFocus();
		});
		expect(page.getByTestId("input").element()).not.toHaveFocus();
	});

	it("honors initialFocus={false}", async () => {
		await render(ComboboxTree, {
			withList: false,
			inputInside: true,
			withTrigger: true,
			popupProps: { initialFocus: false },
		});

		const trigger = page.getByTestId("trigger").element();
		trigger.focus();
		dispatch(trigger, "click");

		await vi.waitFor(() => page.getByTestId("input").element());
		expect(trigger).toHaveFocus();
	});

	it("returns focus to an explicitly provided element when the popup closes", async () => {
		await render(ComboboxTree, {
			buttons: [{ testId: "final-focus", label: "final focus", onclick: () => {} }],
			rendered: [{ value: "a", text: "a" }],
			rootProps: { defaultOpen: true },
			popupProps: { finalFocus: () => page.getByTestId("final-focus").element() },
		});
		await userEvent.keyboard("{Escape}");

		await vi.waitFor(() => {
			expect(page.getByRole("button", { name: "final focus" }).element()).toHaveFocus();
		});
	});

	it("passes the close type of an item press to a finalFocus function", async () => {
		const finalFocus = vi.fn(() => false);
		await render(ComboboxTree, {
			rendered: [
				{ value: "a", text: "a" },
				{ value: "b", text: "b" },
			],
			popupProps: { finalFocus },
		});
		const input = page.getByTestId("input");
		await userEvent.click(input);
		// A real click carries no pointer type here, so the mouse press is dispatched.
		const option = page.getByRole("option", { name: "a" });
		await expect.element(option).toBeInTheDocument();
		dispatch(option, "pointerdown", { pointerType: "mouse" });
		dispatch(option, "click", { detail: 1 });
		await expect.element(page.getByRole("listbox")).not.toBeInTheDocument();
		expect(finalFocus).toHaveBeenLastCalledWith("mouse");

		(input.element() as HTMLElement).focus();
		await userEvent.keyboard("{ArrowDown}");
		await expect.element(page.getByRole("listbox")).toBeInTheDocument();
		await userEvent.keyboard("{ArrowDown}{Enter}");
		await expect.element(page.getByRole("listbox")).not.toBeInTheDocument();
		expect(finalFocus).toHaveBeenLastCalledWith("keyboard");
	});
});

describe("Combobox.Root", () => {
	beforeEach(() => {
		globalThis.SOHEDRA_ANIMATIONS_DISABLED = true;
	});

	it("does not focus input when closing via trigger click (input inside popup)", async () => {
		await render(ComboboxTree, {
			...insidePopup,
			items: ["One", "Two", "Three"],
			popupProps: { "aria-label": "Demo" },
			inputProps: { "aria-label": "combobox-input" },
		});

		const trigger = page.getByTestId("trigger").element();
		await userEvent.click(trigger);

		expect(await vi.waitFor(() => page.getByRole("listbox").element())).not.toBe(null);

		const input = await vi.waitFor(() =>
			page.getByRole("combobox", { name: "combobox-input" }).element(),
		);
		await vi.waitFor(() => expect(input).toHaveFocus());

		await userEvent.click(trigger);
		await vi.waitFor(() => {
			expect(trigger).toHaveFocus();
		});
	});

	describe("input inside popup composition", () => {
		it("selects with the keyboard, restores focus, and resets the query on reopen", async () => {
			await render(ComboboxTree, {
				...insidePopup,
				valueProps: { placeholder: "Select a fruit" },
				items: ["Apple", "Banana", "Cherry"],
				popupProps: { "aria-label": "Fruits" },
			});

			const trigger = page.getByTestId("trigger").element();
			await userEvent.click(trigger);

			const input = await vi.waitFor(() => page.getByTestId("input").element());
			await vi.waitFor(() => expect(input).toHaveFocus());

			await userEvent.type(input, "ban");
			await userEvent.keyboard("{ArrowDown}{Enter}");

			await vi.waitFor(() => expect(page.getByRole("dialog").query()).toBe(null));
			expect(trigger).toHaveFocus();
			expect(trigger).toHaveTextContent("Banana");

			await userEvent.click(trigger);

			const reopenedInput = await vi.waitFor(() => page.getByTestId("input").element());
			expect(reopenedInput).toHaveValue("");

			const banana = await vi.waitFor(() => page.getByRole("option", { name: "Banana" }).element());
			expect(banana).toHaveAttribute("aria-selected", "true");
			await vi.waitFor(() => expect(banana).toHaveAttribute("data-highlighted"));
		});

		it("discards an uncommitted query on Escape and preserves the selection", async () => {
			const onValueChange = vi.fn();
			await render(ComboboxTree, {
				...insidePopup,
				items: ["Apple", "Banana", "Cherry"],
				rootProps: { defaultValue: "Apple", onValueChange },
				popupProps: { "aria-label": "Fruits" },
			});

			const trigger = page.getByTestId("trigger").element();
			await userEvent.click(trigger);
			await userEvent.type(await vi.waitFor(() => page.getByTestId("input").element()), "ban");
			await userEvent.keyboard("{Escape}");

			await vi.waitFor(() => expect(page.getByRole("dialog").query()).toBe(null));
			expect(trigger).toHaveFocus();
			expect(trigger).toHaveTextContent("Apple");
			expect(onValueChange).not.toHaveBeenCalled();

			await userEvent.click(trigger);

			expect(await vi.waitFor(() => page.getByTestId("input").element())).toHaveValue("");
			expect(
				await vi.waitFor(() => page.getByRole("option", { name: "Apple" }).element()),
			).toHaveAttribute("aria-selected", "true");
			expect(
				await vi.waitFor(() => page.getByRole("option", { name: "Banana" }).element()),
			).not.toBe(null);
		});

		it("keeps filtering responsive when the selection close is canceled", async () => {
			await render(ComboboxTree, {
				...insidePopup,
				valueProps: { placeholder: "Select a fruit" },
				items: ["Apple", "Apricot", "Banana"],
				rootProps: {
					onOpenChange: (open: boolean, eventDetails: { cancel(): void }) => {
						if (!open) {
							eventDetails.cancel();
						}
					},
				},
				popupProps: { "aria-label": "Fruits" },
			});

			await userEvent.click(page.getByTestId("trigger").element());
			const input = await vi.waitFor(() => page.getByTestId("input").element());
			await userEvent.type(input, "ap");
			await userEvent.click(page.getByRole("option", { name: "Apple" }).element());

			expect(page.getByRole("dialog").element()).not.toBe(null);
			expect(page.getByTestId("trigger").element()).toHaveTextContent("Apple");

			await userEvent.clear(input);
			await userEvent.type(input, "ba");

			expect(
				await vi.waitFor(() => page.getByRole("option", { name: "Banana" }).element()),
			).not.toBe(null);
			expect(page.getByRole("option", { name: "Apple" }).query()).toBe(null);
		});

		it("clears a single-select query and restores the selection when reopening during the close animation", async ({
			onTestFinished,
		}) => {
			addCloseAnimation(onTestFinished);

			await render(ComboboxTree, {
				inputInside: true,
				withTrigger: true,
				withProbe: true,
				withEmpty: true,
				emptyText: "No matches",
				items: ["Apple", "Banana"],
				rootProps: { defaultValue: "Banana" },
				popupProps: { class: "animation-test-popup" },
			});

			const trigger = page.getByTestId("trigger").element();
			await userEvent.click(trigger);
			const input = await vi.waitFor(() => page.getByTestId("input").element());
			await userEvent.clear(input);
			await userEvent.type(input, "banana");
			await userEvent.keyboard("{Escape}");

			const popup = page.getByTestId("popup").element();
			await vi.waitFor(() => expect(popup).toHaveAttribute("data-ending-style"));

			await userEvent.click(trigger);

			await vi.waitFor(() => expect(popup).not.toHaveAttribute("data-ending-style"));
			expect(page.getByTestId("selected-index").element()).toHaveTextContent("1");
			expect(input).toHaveValue("");
			expect(page.getByRole("option", { name: "Apple" }).element()).not.toBe(null);
			const bananaItem = page.getByRole("option", { name: "Banana" }).element();
			await vi.waitFor(() => expect(bananaItem).toHaveAttribute("data-highlighted"));
			await vi.waitFor(() => expect(input).toHaveAttribute("aria-activedescendant", bananaItem.id));
		});

		it("preserves a typed query when input reopens single-select during the close animation", async ({
			onTestFinished,
		}) => {
			addCloseAnimation(onTestFinished);

			await render(ComboboxTree, {
				inputInside: true,
				withTrigger: true,
				withEmpty: true,
				emptyText: "No matches",
				items: ["Apple", "Banana"],
				popupProps: { class: "animation-test-popup" },
			});

			await userEvent.click(page.getByTestId("trigger").element());
			const input = await vi.waitFor(() => page.getByTestId("input").element());
			await userEvent.type(input, "ap");
			await userEvent.keyboard("{Escape}");

			const popup = page.getByTestId("popup").element();
			await vi.waitFor(() => expect(popup).toHaveAttribute("data-ending-style"));

			// The closing popup is inert and focus is back on the trigger: a script types instead.
			enterValue(input, "apb", { inputType: "insertText", data: "b" });

			await vi.waitFor(() => expect(popup).not.toHaveAttribute("data-ending-style"));
			expect(input).toHaveValue("apb");
			expect(page.getByRole("status").element()).toHaveTextContent("No matches");
			expect(page.getByRole("option").query()).toBe(null);
		});
	});
});
