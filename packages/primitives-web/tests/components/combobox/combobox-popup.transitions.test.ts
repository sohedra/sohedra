// Combobox.Popup (transitions): clears the pending filter with the; releases the frozen query when
// reopening during the close animation with the input outside the popup; keeps filtered popup
// content stable while closing with input inside popup; keeps filtered popup content stable when…

import { REASONS } from "@sohedra/primitives-core/foundation/kernel";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import { page, userEvent } from "vitest/browser";

import type {
	ComboboxPopupState,
	ComboboxRootChangeEventDetails,
} from "#lib/components/combobox/combobox-types.js";

import { createOwner } from "../../kit/kit-owner.svelte.js";
import { animateClosing } from "../../kit/kit-style.js";
import ComboboxTree from "./fixtures/combobox-tree.svelte";

const items = ["apple", "apricot", "banana"];

const animated = { popupProps: { class: "animation-test-popup" } };

const cancelItemPressClear = (_value: string, eventDetails: ComboboxRootChangeEventDetails) => {
	if (eventDetails.isItemPress) {
		eventDetails.cancel();
	}
};

describe("Combobox.Root", () => {
	beforeEach(() => {
		globalThis.SOHEDRA_ANIMATIONS_DISABLED = true;
	});

	describe("prop: multiple", () => {
		it('clears the pending filter with the "input-clear" reason when reopening interrupts the close animation', async () => {
			animateClosing(".animation-test-popup", "10s");

			const onInputValueChange = vi.fn(cancelItemPressClear);

			await render(ComboboxTree, {
				...animated,
				items,
				inputInside: true,
				withTrigger: true,
				rootProps: { multiple: true, onInputValueChange },
			});

			const trigger = page.getByTestId("trigger").element();
			await userEvent.click(trigger);

			const input = await vi.waitFor(() => page.getByTestId("input").element());
			await vi.waitFor(() => expect(input).toHaveFocus());

			await userEvent.type(input, "app");
			await userEvent.keyboard("{Escape}");

			const popup = page.getByTestId("popup").element();
			await vi.waitFor(() => expect(popup).toHaveAttribute("data-ending-style"));

			const callsBeforeReopen = onInputValueChange.mock.calls.length;
			await userEvent.click(trigger);

			await vi.waitFor(() => expect(page.getByTestId("input").element()).toHaveValue(""));

			const cleanupCall = onInputValueChange.mock.calls
				.slice(callsBeforeReopen)
				.find((call) => call[0] === "");
			expect(cleanupCall).not.toBe(undefined);
			expect(cleanupCall?.[1].reason).toBe(REASONS.inputClear);
			expect(cleanupCall?.[1].isItemPress).toBe(undefined);
			// The synthetic placeholder event proves cleanup clears never carry the reopening gesture.
			expect(cleanupCall?.[1].event.type).toBe("sohedra");
		});

		it("releases the frozen query when reopening during the close animation with the input outside the popup", async () => {
			animateClosing(".animation-test-popup", "10s");

			await render(ComboboxTree, {
				...animated,
				items,
				withTrigger: true,
				rootProps: { multiple: true },
			});

			const input = page.getByTestId("input").element();
			await userEvent.type(input, "app");
			await userEvent.keyboard("{Escape}");

			const popup = page.getByTestId("popup").element();
			await vi.waitFor(() => expect(popup).toHaveAttribute("data-ending-style"));

			await userEvent.click(page.getByTestId("trigger").element());

			await vi.waitFor(() => expect(input).toHaveValue(""));
			expect(
				await vi.waitFor(() => page.getByRole("option", { name: "banana" }).element()),
			).not.toBe(null);
		});

		it("keeps filtered popup content stable while closing with input inside popup", async () => {
			animateClosing(".animation-test-popup", "10s");

			await render(ComboboxTree, {
				items,
				inputInside: true,
				withTrigger: true,
				withValue: true,
				withEmpty: true,
				emptyText: "No matches",
				popupProps: { class: "animation-test-popup", "aria-label": "Fruits" },
				rootProps: { multiple: true },
			});

			const trigger = page.getByTestId("trigger").element();
			await userEvent.click(trigger);

			const input = await vi.waitFor(() => page.getByTestId("input").element());
			await userEvent.type(input, "zz");

			await vi.waitFor(() => {
				expect(page.getByRole("status").element()).toHaveTextContent("No matches");
			});
			expect(page.getByText("apple", { exact: true }).query()).toBe(null);

			await userEvent.keyboard("{Escape}");

			const popup = page.getByTestId("popup").element();
			await vi.waitFor(() => {
				expect(popup).toHaveAttribute("data-ending-style");
			});

			expect(page.getByRole("status").element()).toHaveTextContent("No matches");
			expect(page.getByText("apple", { exact: true }).query()).toBe(null);

			// The close animation is long so a slow run can't finish it before the checks above.
			popup.getAnimations().forEach((animation) => animation.finish());
			await vi.waitFor(() => {
				expect(page.getByTestId("popup").query()).toBe(null);
			});

			await userEvent.click(trigger);

			const reopenedInput = await vi.waitFor(() => page.getByTestId("input").element());
			expect(reopenedInput).toHaveValue("");
			expect(page.getByText("apple", { exact: true }).element()).not.toBe(null);
		});

		it("keeps filtered popup content stable when input changes during the close animation", async () => {
			animateClosing(".animation-test-popup", "10s");

			await render(ComboboxTree, {
				...animated,
				items,
				inputInside: true,
				withTrigger: true,
				rootProps: { multiple: true },
			});

			await userEvent.click(page.getByTestId("trigger").element());
			const input = await vi.waitFor(() => page.getByTestId("input").element());
			await userEvent.type(input, "ap");
			await userEvent.keyboard("{Escape}");

			const popup = page.getByTestId("popup").element();
			await vi.waitFor(() => expect(popup).toHaveAttribute("data-ending-style"));

			await userEvent.clear(input);

			expect(page.getByText("apple", { exact: true }).element()).not.toBe(null);
			expect(page.getByText("apricot", { exact: true }).element()).not.toBe(null);
			expect(page.getByText("banana", { exact: true }).query()).toBe(null);
		});

		it("clears the deferred popup input when reopening during close animation", async () => {
			animateClosing(".animation-test-popup", "10s");

			await render(ComboboxTree, {
				items,
				inputInside: true,
				withTrigger: true,
				withValue: true,
				withEmpty: true,
				emptyText: "No matches",
				popupProps: { class: "animation-test-popup", "aria-label": "Fruits" },
				rootProps: { multiple: true },
			});

			const trigger = page.getByTestId("trigger").element();
			await userEvent.click(trigger);

			const input = await vi.waitFor(() => page.getByTestId("input").element());
			await userEvent.type(input, "zz");

			await vi.waitFor(() => {
				expect(page.getByRole("status").element()).toHaveTextContent("No matches");
			});

			await userEvent.keyboard("{Escape}");

			const popup = page.getByTestId("popup").element();
			await vi.waitFor(() => {
				expect(popup).toHaveAttribute("data-ending-style");
			});

			await userEvent.click(trigger);

			await vi.waitFor(() => {
				expect(popup).not.toHaveAttribute("data-ending-style");
			});

			expect(page.getByTestId("input").element()).toHaveValue("");
			expect(page.getByText("apple", { exact: true }).element()).not.toBe(null);
			expect(page.getByText("banana", { exact: true }).element()).not.toBe(null);
		});
	});
});

describe("Combobox.Popup", () => {
	describe("data-instant", () => {
		const popup = () => page.getByTestId("popup");
		const positioner = () => page.getByTestId("positioner");
		const input = () => page.getByTestId("input");

		/** The combobox with a trigger; `closing` collects the `instant` the closing popup renders. */
		async function setup(rootProps: Record<string, unknown> = {}) {
			const closing: Array<string | undefined> = [];
			await render(ComboboxTree, {
				items: ["Apple", "Banana"],
				withTrigger: true,
				rootProps,
				popupProps: {
					class: (state: ComboboxPopupState) => {
						if (!state.open) {
							closing.push(state.instant);
						}
						return undefined;
					},
				},
			});
			return { closing };
		}

		it('is "dismiss" when Escape closes the popup', async () => {
			const { closing } = await setup();
			await userEvent.click(input());
			await expect.element(popup()).toHaveAttribute("data-open");
			await expect.element(popup()).not.toHaveAttribute("data-instant");
			closing.length = 0;

			await userEvent.keyboard("{Escape}");

			await expect.element(popup()).not.toBeInTheDocument();
			expect(closing[0]).toBe("dismiss");
		});

		it('stays "dismiss" on the popup while the exit animation runs', async () => {
			animateClosing(".animation-test-popup", "10s");
			await render(ComboboxTree, {
				items: ["Apple"],
				rootProps: { defaultOpen: true },
				popupProps: { class: "animation-test-popup" },
			});
			await expect.element(popup()).not.toHaveAttribute("data-instant");
			(input().element() as HTMLElement).focus();

			await userEvent.keyboard("{Escape}");

			await expect.element(popup()).toHaveAttribute("data-ending-style");
			await expect.element(popup()).toHaveAttribute("data-instant", "dismiss");
		});

		it.each([
			{ name: "a keyboard press on the trigger", testId: "trigger", key: "{Enter}" },
			{ name: "an arrow key on the trigger", testId: "trigger", key: "{ArrowDown}" },
			{ name: "an arrow key on the input", testId: "input", key: "{ArrowDown}" },
		])(
			'is "click" on the popup and the positioner when $name opens the popup',
			async ({ testId, key }) => {
				await setup();
				(page.getByTestId(testId).element() as HTMLElement).focus();

				await userEvent.keyboard(key);

				await expect.element(popup()).toHaveAttribute("data-open");
				await expect.element(popup()).toHaveAttribute("data-instant", "click");
				await expect.element(positioner()).toHaveAttribute("data-instant", "click");
			},
		);

		it('is "click" when Enter selects the highlighted item', async () => {
			const { closing } = await setup();
			await userEvent.click(input());
			await userEvent.keyboard("{ArrowDown}");
			await expect.element(popup()).not.toHaveAttribute("data-instant");
			closing.length = 0;

			await userEvent.keyboard("{Enter}");

			await expect.element(input()).toHaveValue("Apple");
			await expect.element(popup()).not.toBeInTheDocument();
			expect(closing[0]).toBe("click");
		});

		it("is absent when a mouse press on an item closes the popup", async () => {
			const { closing } = await setup();
			await userEvent.click(input());
			await expect.element(popup()).toHaveAttribute("data-open");
			closing.length = 0;

			await userEvent.click(page.getByRole("option", { name: "Apple" }));

			await expect.element(input()).toHaveValue("Apple");
			await expect.element(popup()).not.toBeInTheDocument();
			expect(closing).not.toHaveLength(0);
			expect(closing[0]).toBe(undefined);
		});

		it("is removed when a controlled `open` reopens the popup after a dismissal", async () => {
			const owner = createOwner({
				open: false,
				onOpenChange: (next: boolean) => (owner.open = next),
			});
			await render(ComboboxTree, {
				items: ["Apple"],
				rootProps: owner,
				buttons: [{ testId: "open", label: "Open externally", onclick: () => (owner.open = true) }],
			});
			await userEvent.click(input());
			await expect.element(popup()).toHaveAttribute("data-open");
			await userEvent.keyboard("{Escape}");
			await expect.element(popup()).not.toBeInTheDocument();

			await userEvent.click(page.getByTestId("open"));

			await expect.element(popup()).toHaveAttribute("data-open");
			await expect.element(popup()).not.toHaveAttribute("data-instant");
		});

		describe("controlled `open` prop", () => {
			/** A controlled combobox whose owner applies every change after `delay` (or at once). */
			async function controlled(onRequest: (next: boolean) => boolean = () => true) {
				const owner = createOwner({
					open: false,
					onOpenChange: (next: boolean) => {
						if (onRequest(next)) {
							owner.open = next;
						}
					},
				});
				const closing: Array<string | undefined> = [];
				await render(ComboboxTree, {
					items: ["Apple", "Banana"],
					withTrigger: true,
					rootProps: owner,
					buttons: [
						{ testId: "close", label: "Close", onclick: () => (owner.open = false) },
						{ testId: "reopen", label: "Reopen", onclick: () => (owner.open = true) },
					],
					popupProps: {
						class: (state: ComboboxPopupState) => {
							if (!state.open) {
								closing.push(state.instant);
							}
							return undefined;
						},
					},
				});
				return { owner, closing };
			}

			it('stays "dismiss" when the parent accepts an Escape close', async () => {
				const { closing } = await controlled();
				await userEvent.click(input());
				await expect.element(popup()).toHaveAttribute("data-open");
				closing.length = 0;

				await userEvent.keyboard("{Escape}");

				await expect.element(popup()).not.toBeInTheDocument();
				expect(closing[0]).toBe("dismiss");
			});

			it("is removed when the prop closes a popup that a keyboard press opened", async () => {
				const { owner, closing } = await controlled();
				(page.getByTestId("trigger").element() as HTMLElement).focus();
				await userEvent.keyboard("{Enter}");
				await expect.element(popup()).toHaveAttribute("data-instant", "click");
				closing.length = 0;

				owner.open = false;

				await expect.element(popup()).not.toBeInTheDocument();
				expect(closing[0]).toBe(undefined);
			});

			it("is removed when the prop reopens the popup during a dismissal", async () => {
				// By test id: the suite's `class` function collects the closing state.
				animateClosing('[data-testid="popup"]', "10s");
				const { owner } = await controlled();
				await userEvent.click(input());
				await expect.element(popup()).toHaveAttribute("data-open");
				await userEvent.keyboard("{Escape}");
				await expect.element(popup()).toHaveAttribute("data-instant", "dismiss");

				owner.open = true;

				await expect.element(popup()).toHaveAttribute("data-open");
				await expect.element(popup()).not.toHaveAttribute("data-instant");
			});
		});
	});
});
