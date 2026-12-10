// Combobox.List (keyboard): loops focus from last to first item with ArrowDown by default; loops
// focus from first to last item with ArrowUp by default; does not loop focus from last to first
// with ArrowDown when loopFocus={false}; does not loop focus from first to last with ArrowUp when…

import { beforeEach, describe, expect, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import { page, userEvent } from "vitest/browser";

import { dispatch } from "../../kit/kit-events.js";
import { settle } from "../../kit/kit-frames.js";
import ComboboxFrame from "./fixtures/combobox-frame.svelte";
import ComboboxTree from "./fixtures/combobox-tree.svelte";

const fruits = ["apple", "banana", "cherry"];

const spec = (value: string) => ({ value, text: value });

describe("Combobox.Root", () => {
	beforeEach(() => {
		globalThis.SOHEDRA_ANIMATIONS_DISABLED = true;
	});

	describe("prop: loopFocus", () => {
		it("loops focus from last to first item with ArrowDown by default", async () => {
			await render(ComboboxTree, { items: fruits });

			const input = page.getByRole("combobox").element() as HTMLInputElement;
			input.focus();
			await settle();

			// ArrowUp opens and focuses last item
			await userEvent.keyboard("{ArrowUp}");

			await vi.waitFor(() => expect(page.getByRole("listbox").element()).not.toBe(null));

			const options = page.getByRole("option").elements();

			await vi.waitFor(() => {
				expect(input).toHaveAttribute("aria-activedescendant", options[2].id);
			});

			// Loop cycles through input
			await userEvent.keyboard("{ArrowDown}");

			await vi.waitFor(() => {
				expect(input).not.toHaveAttribute("aria-activedescendant");
			});

			// Then to first item
			await userEvent.keyboard("{ArrowDown}");

			await vi.waitFor(() => {
				expect(input).toHaveAttribute("aria-activedescendant", options[0].id);
			});
		});

		it("loops focus from first to last item with ArrowUp by default", async () => {
			await render(ComboboxTree, { items: fruits });

			const input = page.getByRole("combobox").element() as HTMLInputElement;
			input.focus();
			await settle();

			// ArrowDown opens and focuses first item
			await userEvent.keyboard("{ArrowDown}");

			await vi.waitFor(() => expect(page.getByRole("listbox").element()).not.toBe(null));

			const options = page.getByRole("option").elements();

			await vi.waitFor(() => {
				expect(input).toHaveAttribute("aria-activedescendant", options[0].id);
			});

			// Loop cycles through input
			await userEvent.keyboard("{ArrowUp}");

			await vi.waitFor(() => {
				expect(input).not.toHaveAttribute("aria-activedescendant");
			});

			// Then to last item
			await userEvent.keyboard("{ArrowUp}");

			await vi.waitFor(() => {
				expect(input).toHaveAttribute("aria-activedescendant", options[2].id);
			});
		});

		it("does not loop focus from last to first with ArrowDown when loopFocus={false}", async () => {
			await render(ComboboxTree, {
				items: fruits,
				rootProps: { loopFocus: false },
			});

			const input = page.getByRole("combobox").element() as HTMLInputElement;
			input.focus();
			await settle();

			// ArrowUp opens and focuses last item
			await userEvent.keyboard("{ArrowUp}");

			await vi.waitFor(() => expect(page.getByRole("listbox").element()).not.toBe(null));

			const options = page.getByRole("option").elements();

			await vi.waitFor(() => {
				expect(input).toHaveAttribute("aria-activedescendant", options[2].id);
			});

			// Should stay at last item (no loop)
			await userEvent.keyboard("{ArrowDown}");

			await vi.waitFor(() => {
				expect(input).toHaveAttribute("aria-activedescendant", options[2].id);
			});
		});

		it("does not loop focus from first to last with ArrowUp when loopFocus={false}", async () => {
			await render(ComboboxTree, {
				items: fruits,
				rootProps: { loopFocus: false },
			});

			const input = page.getByRole("combobox").element() as HTMLInputElement;
			input.focus();
			await settle();

			// ArrowDown opens and focuses first item
			await userEvent.keyboard("{ArrowDown}");

			await vi.waitFor(() => expect(page.getByRole("listbox").element()).not.toBe(null));

			const options = page.getByRole("option").elements();

			await vi.waitFor(() => {
				expect(input).toHaveAttribute("aria-activedescendant", options[0].id);
			});

			// Should stay at first item (no loop)
			await userEvent.keyboard("{ArrowUp}");

			await vi.waitFor(() => {
				expect(input).toHaveAttribute("aria-activedescendant", options[0].id);
			});
		});
	});

	describe("keyboard interaction", () => {
		it("focuses first item on ArrowDown and last item on ArrowUp", async () => {
			await render(ComboboxTree, {
				rendered: ["apple", "banana", "cherry"].map(spec),
			});

			const input = page.getByTestId("input").element();

			input.focus();
			await settle();

			await userEvent.keyboard("{ArrowDown}");
			await vi.waitFor(() => {
				const first = page.getByRole("option", { name: "apple" }).element();
				expect(input).toHaveAttribute("aria-activedescendant", first.id);
			});

			await userEvent.keyboard("{Escape}");

			await vi.waitFor(() => {
				expect(page.getByRole("listbox").query()).toBe(null);
			});

			await userEvent.keyboard("{ArrowUp}");

			await vi.waitFor(() => {
				const last = page.getByRole("option", { name: "cherry" }).element();
				expect(input).toHaveAttribute("aria-activedescendant", last.id);
			});
		});

		it("opens, navigates with ArrowDown, and Enter selects", async () => {
			const items = ["apple", "banana", "cherry"];

			await render(ComboboxTree, { items, keyed: true });

			const input = page.getByTestId("input").element();

			await userEvent.click(input);
			await vi.waitFor(() => expect(page.getByRole("listbox").element()).not.toBe(null));

			// Highlight first item and select it
			await userEvent.keyboard("{ArrowDown}");
			await userEvent.keyboard("{Enter}");

			expect(page.getByRole("listbox").query()).toBe(null);
			expect(input).toHaveValue("apple");
		});

		it("Enter selects with manual indices provided to items", async () => {
			const items = ["apple", "banana", "cherry"];

			await render(ComboboxTree, { items, keyed: true, indexed: true });

			const input = page.getByTestId("input").element();

			await userEvent.click(input);
			await vi.waitFor(() => {
				expect(page.getByRole("listbox").element()).not.toBe(null);
			});

			await userEvent.type(input, "c"); // filter to "cherry"
			await userEvent.keyboard("{ArrowDown}");
			await userEvent.keyboard("{Enter}");

			await vi.waitFor(() => {
				expect(input).toHaveValue("cherry");
			});
		});

		it('clicking on "listbox" keeps the focus on the input', async () => {
			const items = ["apple", "banana", "cherry"];

			await render(ComboboxTree, { items, keyed: true });

			const input = page.getByRole("combobox").element();

			await userEvent.click(input);
			await vi.waitFor(() => {
				expect(page.getByRole("listbox").element()).not.toBe(null);
			});

			// Sent to the listbox itself, as the original's click: a real one lands on the item at its
			// center.
			const listbox = page.getByRole("listbox").element();
			for (const type of ["pointerdown", "mousedown", "pointerup", "mouseup", "click"]) {
				dispatch(listbox, type);
			}
			expect(input).toHaveFocus();

			await userEvent.keyboard("{ArrowDown}");
			await userEvent.keyboard("{Enter}");

			await vi.waitFor(() => {
				expect(input).toHaveValue("apple");
			});
		});

		it("Escape closes the popup without committing when nothing highlighted", async () => {
			await render(ComboboxTree, {
				items: ["a", "b"],
				rendered: ["a", "b"].map(spec),
				rootProps: { defaultOpen: true },
			});

			const input = page.getByTestId("input").element();
			expect(page.getByRole("listbox").query()).not.toBe(null);

			await userEvent.keyboard("{Escape}");
			expect(page.getByRole("listbox").query()).toBe(null);
			expect(input).toHaveValue("");
		});

		it("bubbles Escape key when rendered inline without Positioner/Popup", async () => {
			const onOuterKeyDown = vi.fn();

			await render(ComboboxFrame, {
				onOuterKeyDown: (event: KeyboardEvent) => {
					if (event.key === "Escape") {
						onOuterKeyDown();
					}
				},
				tree: {
					bareList: true,
					rendered: ["a", "b"].map(spec),
					rootProps: { inline: true, defaultOpen: true },
				},
			});

			const input = page.getByTestId("input").element();
			await userEvent.click(input);

			await vi.waitFor(() => {
				expect(page.getByRole("listbox").element()).not.toBe(null);
			});

			await userEvent.keyboard("{Escape}");

			expect(onOuterKeyDown.mock.calls.length).toBe(1);
		});

		it("keeps input value on Enter when inline and no item is highlighted", async () => {
			await render(ComboboxTree, {
				bareList: true,
				items: ["Apple", "Banana"],
				keyed: true,
				rootProps: { inline: true },
			});

			const input = page.getByTestId("input").element();

			await userEvent.click(input);
			await userEvent.type(input, "Ba");

			expect(input).not.toHaveAttribute("aria-activedescendant");
			expect(input).toHaveValue("Ba");

			await userEvent.keyboard("{Enter}");

			expect(input).toHaveValue("Ba");
		});

		it("bubbles Escape key when list is empty and popup hidden with CSS", async () => {
			const onOuterKeyDown = vi.fn();

			await render(ComboboxFrame, {
				onOuterKeyDown: (event: KeyboardEvent) => {
					if (event.key === "Escape") {
						onOuterKeyDown();
					}
				},
				tree: { items: [], keyed: true, rootProps: { defaultOpen: true } },
			});

			const positioner = await vi.waitFor(() => page.getByTestId("positioner").element());
			positioner.style.display = "none";

			const input = page.getByRole("combobox").element();
			await userEvent.click(input);
			await userEvent.keyboard("{Escape}");

			expect(onOuterKeyDown.mock.calls.length).toBe(1);
		});

		it("does not bubble Escape key when Empty component is present", async () => {
			const onOuterKeyDown = vi.fn();

			await render(ComboboxFrame, {
				onOuterKeyDown: (event: KeyboardEvent) => {
					if (event.key === "Escape") {
						onOuterKeyDown();
					}
				},
				tree: {
					items: [],
					keyed: true,
					withEmpty: true,
					emptyText: "No results.",
					rootProps: { defaultOpen: true },
				},
			});

			const positioner = await vi.waitFor(() => page.getByTestId("positioner").element());
			positioner.style.display = "none";

			const input = page.getByRole("combobox").element();
			await userEvent.click(input);
			await userEvent.keyboard("{Escape}");

			expect(onOuterKeyDown.mock.calls.length).toBe(0);
		});
	});
});
