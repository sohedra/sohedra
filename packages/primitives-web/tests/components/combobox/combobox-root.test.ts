// Combobox.Root: sets the id on the input when it is outside the popup; sets the id on the trigger
// when the input is inside the popup; should render disabled state on all interactive components;
// should not open popup when disabled; should prevent keyboard interactions when disabled; should…

import { beforeEach, describe, expect, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import { page, userEvent } from "vitest/browser";

import type {} from "#lib/components/combobox/combobox-types.js";

import { dispatch } from "../../kit/kit-events.js";
import ComboboxEnabledInEffect from "./fixtures/combobox-enabled-in-effect.svelte";
import ComboboxFrame from "./fixtures/combobox-frame.svelte";
import ComboboxTree from "./fixtures/combobox-tree.svelte";

const ab = [
	{ value: "a", text: "a" },
	{ value: "b", text: "b" },
];

const FRUITS = ["Apple", "Banana", "Cherry"];

describe("Combobox.Root", () => {
	beforeEach(() => {
		globalThis.SOHEDRA_ANIMATIONS_DISABLED = true;
	});

	describe("prop: id", () => {
		it("sets the id on the input when it is outside the popup", async () => {
			await render(ComboboxTree, { rendered: ab, rootProps: { id: "test-id" } });

			const input = page.getByRole("combobox").element();
			await vi.waitFor(() => {
				expect(input).toHaveAttribute("id", "test-id");
			});
		});

		it("sets the id on the trigger when the input is inside the popup", async () => {
			await render(ComboboxTree, {
				rendered: ab,
				inputInside: true,
				withTrigger: true,
				rootProps: { id: "test-id", defaultOpen: true },
			});

			const trigger = page.getByTestId("trigger").element();
			const input = page.getByTestId("input").element();

			expect(trigger).toHaveAttribute("id", "test-id");
			expect(input).not.toHaveAttribute("id", "test-id");
		});
	});

	describe("prop: disabled", () => {
		it("should render disabled state on all interactive components", async () => {
			await render(ComboboxTree, {
				rendered: [
					{ value: "a", text: "a", props: { "data-testid": "item-a" } },
					{ value: "b", text: "b", props: { "data-testid": "item-b" } },
				],
				withTrigger: true,
				rootProps: { disabled: true },
			});

			const input = page.getByTestId("input").element();
			const trigger = page.getByTestId("trigger").element();

			expect(input).toHaveAttribute("disabled");
			expect(trigger).toHaveAttribute("disabled");

			// Verify interactions are disabled
			await userEvent.click(trigger, { force: true });
			expect(page.getByRole("listbox").query()).toBe(null);
		});

		it("should not open popup when disabled", async () => {
			await render(ComboboxTree, {
				rendered: ab,
				withTrigger: true,
				rootProps: { disabled: true },
			});

			const input = page.getByTestId("input").element();
			const trigger = page.getByTestId("trigger").element();

			await userEvent.click(input, { force: true });
			expect(page.getByRole("listbox").query()).toBe(null);

			await userEvent.click(trigger, { force: true });
			expect(page.getByRole("listbox").query()).toBe(null);
		});

		it("should prevent keyboard interactions when disabled", async () => {
			await render(ComboboxTree, { rendered: ab, rootProps: { disabled: true } });

			const input = page.getByTestId("input").element();

			await userEvent.type(input, "a");
			expect(page.getByRole("listbox").query()).toBe(null);
		});

		it("should set disabled attribute on hidden input", async () => {
			await render(ComboboxTree, {
				rendered: [ab[0]!],
				rootProps: { disabled: true, name: "test" },
			});

			const hiddenInput = page.getByRole("textbox", { includeHidden: true }).element();
			expect(hiddenInput).toHaveAttribute("disabled");
		});

		// The original's `useLayoutEffect` and `useEffect` both run after the DOM updates, as `$effect`
		// does; `$effect.pre` runs before it, when no part can have updated its element yet.
		it.each([{ name: "$effect" }])(
			"enables the input and trigger before a parent $name runs",
			async () => {
				const onEnabled = vi.fn();
				await render(ComboboxEnabledInEffect, { onEnabled });
				const input = page.getByRole("combobox");
				await expect.element(input).toBeDisabled();

				await userEvent.click(page.getByRole("button", { name: "enable" }));

				expect(onEnabled.mock.calls).toEqual([[{ input: false, trigger: false }]]);
				await expect.element(input).toHaveFocus();
			},
		);
	});

	describe("prop: required", () => {
		it("does not mark the hidden input as required when selection exists in multiple mode", async () => {
			await render(ComboboxTree, {
				withPortal: false,
				rootProps: { multiple: true, required: true, name: "languages", value: ["a"] },
			});

			const hiddenInput = page.getByRole("textbox", { includeHidden: true }).element();
			expect(hiddenInput).not.toBe(null);
			expect(hiddenInput).not.toHaveAttribute("required");
		});

		it("keeps the hidden input required when no selection exists in multiple mode", async () => {
			await render(ComboboxTree, {
				withPortal: false,
				rootProps: { multiple: true, required: true, name: "languages", value: [] },
			});

			const hiddenInput = page.getByRole("textbox", { includeHidden: true }).element();
			expect(hiddenInput).not.toBe(null);
			expect(hiddenInput).toHaveAttribute("required");
		});
	});

	describe("prop: readOnly", () => {
		it("should render readOnly state on the input", async () => {
			await render(ComboboxTree, { withPortal: false, rootProps: { readOnly: true } });

			const input = page.getByTestId("input").element();

			expect(input).toHaveAttribute("aria-readonly", "true");
			expect(input).toHaveAttribute("readonly");
		});

		it('should expose aria-autocomplete="none" when readOnly', async () => {
			await render(ComboboxTree, { withPortal: false, rootProps: { readOnly: true } });

			expect(page.getByTestId("input").element()).toHaveAttribute("aria-autocomplete", "none");
		});

		it("should open the popup from the input and the trigger when readOnly", async () => {
			await render(ComboboxTree, {
				rendered: ab,
				withTrigger: true,
				rootProps: { readOnly: true },
			});

			await userEvent.click(page.getByTestId("input").element());
			expect(await vi.waitFor(() => page.getByRole("listbox").element())).toHaveAttribute(
				"aria-readonly",
				"true",
			);

			await userEvent.keyboard("{Escape}");
			await vi.waitFor(() => {
				expect(page.getByRole("listbox").query()).toBe(null);
			});

			await userEvent.click(page.getByTestId("trigger").element());
			expect(await vi.waitFor(() => page.getByRole("listbox").element())).not.toBe(null);
		});

		it("should browse the items with the arrow keys when readOnly", async () => {
			await render(ComboboxTree, { rendered: ab, rootProps: { readOnly: true } });

			const input = page.getByTestId("input").element();
			await userEvent.click(input);
			await vi.waitFor(() => page.getByRole("listbox").element());

			await userEvent.keyboard("{ArrowDown}");
			await vi.waitFor(() => {
				expect(page.getByRole("option", { name: "a" }).element()).toHaveAttribute(
					"data-highlighted",
				);
			});

			await userEvent.keyboard("{ArrowDown}");
			await vi.waitFor(() => {
				expect(page.getByRole("option", { name: "b" }).element()).toHaveAttribute(
					"data-highlighted",
				);
			});
		});

		it("should not change the input value when typing while readOnly", async () => {
			const onInputValueChange = vi.fn();
			await render(ComboboxTree, {
				rendered: ab,
				rootProps: { readOnly: true, onInputValueChange },
			});

			const input = page.getByTestId("input").element();

			await userEvent.type(input, "a");

			expect(input).toHaveValue("");
			expect(onInputValueChange).not.toHaveBeenCalled();
		});

		it("should set readOnly attribute on hidden input", async () => {
			await render(ComboboxTree, {
				rendered: [ab[0]!],
				rootProps: { readOnly: true, name: "test" },
			});

			const hiddenInput = page.getByRole("textbox", { includeHidden: true }).element();
			expect(hiddenInput).toHaveAttribute("readonly");
		});

		it("should prevent value changes when readOnly with items", async () => {
			const handleValueChange = vi.fn();
			await render(ComboboxTree, {
				rendered: [
					{ value: "a", text: "a", props: { "data-testid": "item-a" } },
					{ value: "b", text: "b", props: { "data-testid": "item-b" } },
				],
				rootProps: { readOnly: true, onValueChange: handleValueChange, defaultOpen: true },
			});

			const itemA = page.getByTestId("item-a").element();
			await userEvent.click(itemA);

			expect(handleValueChange.mock.calls.length).toBe(0);
		});

		it("should not submit the form with Enter on a highlighted item when readOnly", async () => {
			const onSubmit = vi.fn();
			await render(ComboboxFrame, {
				form: {
					onsubmit: (event: SubmitEvent) => {
						event.preventDefault();
						onSubmit();
					},
				},
				withSubmit: true,
				tree: { rendered: ab, rootProps: { readOnly: true } },
			});

			await userEvent.click(page.getByTestId("input").element());
			await vi.waitFor(() => page.getByRole("listbox").element());

			await userEvent.keyboard("{ArrowDown}");
			await vi.waitFor(() => {
				expect(page.getByRole("option", { name: "a" }).element()).toHaveAttribute(
					"data-highlighted",
				);
			});

			await userEvent.keyboard("{Enter}");

			expect(onSubmit).not.toHaveBeenCalled();
		});

		it("should report arrow-key highlights as keyboard-driven when readOnly", async () => {
			const onItemHighlighted = vi.fn();
			await render(ComboboxTree, {
				rendered: ab,
				rootProps: { readOnly: true, onItemHighlighted },
			});

			// Opening by pointer marks pointer activity, which the arrow key must clear.
			await userEvent.click(page.getByTestId("input").element());
			await vi.waitFor(() => page.getByRole("listbox").element());
			onItemHighlighted.mockClear();

			await userEvent.keyboard("{ArrowDown}");

			await vi.waitFor(() => {
				expect(onItemHighlighted).toHaveBeenCalledWith(
					"a",
					expect.objectContaining({ reason: "keyboard" }),
				);
			});
		});

		it("should not commit a value with Enter on a highlighted item when readOnly", async () => {
			const handleValueChange = vi.fn();
			await render(ComboboxTree, {
				rendered: ab,
				rootProps: { readOnly: true, onValueChange: handleValueChange },
			});

			const input = page.getByTestId("input").element();
			await userEvent.click(input);
			await vi.waitFor(() => page.getByRole("listbox").element());

			await userEvent.keyboard("{ArrowDown}");
			await vi.waitFor(() => {
				expect(page.getByRole("option", { name: "a" }).element()).toHaveAttribute(
					"data-highlighted",
				);
			});

			await userEvent.keyboard("{Enter}");

			expect(handleValueChange.mock.calls.length).toBe(0);
			expect(input).toHaveValue("");
		});
	});

	describe("coverage edge cases", () => {
		it("normalizes a controlled null value when selecting in multiple mode", async () => {
			const onValueChange = vi.fn();
			await render(ComboboxTree, {
				rendered: [{ value: "apple", text: "apple" }],
				bareList: true,
				rootProps: { multiple: true, value: null, defaultOpen: true, onValueChange },
			});

			dispatch(page.getByRole("option", { name: "apple" }).element(), "click");

			expect(onValueChange).toHaveBeenCalledWith(["apple"], expect.anything());
		});

		it("normalizes a controlled null value while closed in multiple mode", async () => {
			await render(ComboboxTree, {
				items: ["apple"],
				withPortal: false,
				withProbe: true,
				rootProps: { multiple: true, value: null },
			});

			expect(page.getByTestId("selected-index").element()).toHaveTextContent("null");
		});
	});
});

describe("Combobox smoke", () => {
	it("filters as the user types and selects with Enter", async () => {
		const onValueChange = vi.fn();
		await render(ComboboxTree, {
			items: FRUITS,
			rootProps: { onValueChange },
		});
		const input = page.getByTestId("input").element() as HTMLInputElement;
		expect(input).toHaveAttribute("role", "combobox");
		await userEvent.click(input);
		await vi.waitFor(() => page.getByRole("listbox").element());
		expect(page.getByRole("option").elements()).toHaveLength(3);
		await userEvent.type(input, "an");
		await vi.waitFor(() => expect(page.getByRole("option").elements()).toHaveLength(1));
		await userEvent.keyboard("{ArrowDown}");
		await vi.waitFor(() =>
			expect(page.getByRole("option", { name: "Banana" }).element()).toHaveAttribute(
				"data-highlighted",
			),
		);
		await userEvent.keyboard("{Enter}");
		expect(onValueChange).toHaveBeenCalledWith("Banana", expect.anything());
		await vi.waitFor(() => expect(page.getByRole("listbox").query()).toBe(null));
		expect(input.value).toBe("Banana");
	});

	it("selects with a click", async () => {
		await render(ComboboxTree, { items: FRUITS });
		const input = page.getByTestId("input").element() as HTMLInputElement;
		await userEvent.click(input);
		await userEvent.click(
			await vi.waitFor(() => page.getByRole("option", { name: "Cherry" }).element()),
		);
		await vi.waitFor(() => expect(page.getByRole("listbox").query()).toBe(null));
		expect(input.value).toBe("Cherry");
	});

	it("toggles values in multiple mode", async () => {
		const onValueChange = vi.fn();
		await render(ComboboxTree, {
			items: FRUITS,
			withChips: true,
			rootProps: { multiple: true, onValueChange },
		});
		const input = page.getByTestId("input").element() as HTMLInputElement;
		await userEvent.click(input);
		await userEvent.click(
			await vi.waitFor(() => page.getByRole("option", { name: "Apple" }).element()),
		);
		expect(onValueChange).toHaveBeenLastCalledWith(["Apple"], expect.anything());
		await userEvent.click(page.getByRole("option", { name: "Cherry" }).element());
		expect(onValueChange).toHaveBeenLastCalledWith(["Apple", "Cherry"], expect.anything());
		expect(page.getByTestId("chip").elements()).toHaveLength(2);
	});
});
