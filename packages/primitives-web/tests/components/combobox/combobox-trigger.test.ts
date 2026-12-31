// Combobox.Trigger: sets tabIndex to -1 when not used as the main anchor; should render aria-
// disabled attribute when disabled; should inherit disabled state from ComboboxRoot; should inherit
// disabled state from Field.Root; should not open popup when disabled; ignores native keydown…

import { REASONS } from "@sohedra/primitives-core/foundation/kernel";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import { page, userEvent } from "vitest/browser";

import { dispatch, screenReaderPress } from "../../kit/kit-events.js";
import { settle } from "../../kit/kit-frames.js";
import ComboboxAutocompleteTree from "./fixtures/combobox-autocomplete-tree.svelte";
import ComboboxDivTrigger from "./fixtures/combobox-div-trigger.svelte";
import ComboboxFrame from "./fixtures/combobox-frame.svelte";
import ComboboxSparseRegistry from "./fixtures/combobox-sparse-registry.svelte";
import ComboboxTree from "./fixtures/combobox-tree.svelte";
import ComboboxTriggerWithTextarea from "./fixtures/combobox-trigger-with-textarea.svelte";

const ab = [
	{ value: "a", text: "a" },
	{ value: "b", text: "b" },
];

/** A Root with only a Trigger ("Open", `data-testid="trigger"`). */
const triggerOnly = { withInput: false, withTrigger: true, withPortal: false };

const placeholderTree = {
	withInput: false,
	withTrigger: true,
	withValue: true,
	valueProps: { placeholder: "Select" },
	rendered: [{ value: "a", text: "a" }],
};

describe("Combobox.Trigger", () => {
	beforeEach(() => {
		globalThis.SOHEDRA_ANIMATIONS_DISABLED = true;
	});

	it("sets tabIndex to -1 when not used as the main anchor", async () => {
		await render(ComboboxTree, { withTrigger: true, withPortal: false });

		const input = page.getByRole("combobox").element();
		const trigger = page.getByTestId("trigger").element();

		expect(trigger).toHaveAttribute("tabindex", "-1");

		await userEvent.click(input);
		expect(trigger).toHaveAttribute("tabindex", "-1");

		await userEvent.click(trigger);
		expect(trigger).toHaveAttribute("tabindex", "-1");
	});

	describe("prop: disabled", () => {
		it("should render aria-disabled attribute when disabled", async () => {
			await render(ComboboxTree, { ...triggerOnly, triggerProps: { disabled: true } });

			const trigger = page.getByTestId("trigger").element();
			expect(trigger).toHaveAttribute("disabled");
		});

		it("should inherit disabled state from ComboboxRoot", async () => {
			await render(ComboboxTree, { ...triggerOnly, rootProps: { disabled: true } });

			const trigger = page.getByTestId("trigger").element();
			expect(trigger).toHaveAttribute("disabled");
		});

		it("should inherit disabled state from Field.Root", async () => {
			await render(ComboboxFrame, { field: { disabled: true }, tree: triggerOnly });

			const trigger = page.getByTestId("trigger").element();
			expect(trigger).toHaveAttribute("disabled");
		});

		it("should not open popup when disabled", async () => {
			await render(ComboboxTree, {
				withInput: false,
				withTrigger: true,
				rendered: ab,
				triggerProps: { disabled: true },
			});

			const trigger = page.getByTestId("trigger").element();
			await userEvent.click(trigger, { force: true });

			expect(page.getByRole("listbox").query()).toBe(null);
		});

		it("ignores native keydown events on a disabled non-native trigger", async () => {
			const onOpenChange = vi.fn();
			await render(ComboboxDivTrigger, { rootProps: { onOpenChange } });

			const trigger = page.getByTestId("trigger").element();
			trigger.dispatchEvent(
				new KeyboardEvent("keydown", { key: "ArrowDown", bubbles: true, cancelable: true }),
			);
			await settle();

			expect(onOpenChange).not.toHaveBeenCalled();
		});

		it("should prioritize local disabled over root disabled", async () => {
			await render(ComboboxTree, {
				...triggerOnly,
				rootProps: { disabled: false },
				triggerProps: { disabled: true },
			});

			const trigger = page.getByTestId("trigger").element();
			expect(trigger).toHaveAttribute("disabled");
		});
	});

	it.each([
		{
			name: "single selection",
			control: { component: "combobox", defaultValue: "apple" },
			expectedValue: "apple",
		},
		{
			name: "no selection",
			control: { component: "autocomplete", defaultValue: "query" },
			expectedValue: "query",
		},
	])("validates the $name value when blurred", async ({ control, expectedValue }) => {
		const validate = vi.fn();
		const field = { validationMode: "onBlur", validate };
		if (control.component === "combobox") {
			await render(ComboboxFrame, {
				field,
				tree: { ...triggerOnly, rootProps: { defaultValue: control.defaultValue } },
			});
		} else {
			await render(ComboboxAutocompleteTree, {
				field,
				inputInside: true,
				defaultValue: control.defaultValue,
			});
		}

		const trigger = page.getByTestId("trigger").element();
		dispatch(trigger, "focus");
		dispatch(trigger, "blur");

		expect(validate).toHaveBeenCalledWith(expectedValue, expect.anything());
	});

	it("ignores a pending mouseup after the trigger unmounts", async () => {
		const onOpenChange = vi.fn();

		const view = await render(ComboboxTree, {
			withTrigger: true,
			inputInside: true,
			rootProps: { onOpenChange },
		});
		dispatch(page.getByTestId("trigger").element(), "mousedown");

		await vi.waitFor(() => expect(onOpenChange).toHaveBeenCalledWith(true, expect.anything()));
		onOpenChange.mockClear();

		await view.rerender({ withTrigger: false });

		dispatch(document.body, "mouseup", { clientX: 100, clientY: 100 });
		expect(onOpenChange).not.toHaveBeenCalled();
	});

	it("does not select when closed typeahead matches a sparse label without a value", async () => {
		const onValueChange = vi.fn();

		await render(ComboboxSparseRegistry, { rootProps: { onValueChange } });

		const trigger = page.getByRole("combobox").element();
		trigger.focus();
		await userEvent.keyboard("a");

		expect(onValueChange).not.toHaveBeenCalled();
	});

	describe("prop: readOnly", () => {
		it("applies the data-readonly style hook only when readOnly", async () => {
			const view = await render(ComboboxTree, {
				...triggerOnly,
				rootProps: { readOnly: true },
			});

			const trigger = page.getByTestId("trigger").element();
			expect(trigger).toHaveAttribute("data-readonly", "");

			await view.rerender({ rootProps: { readOnly: false } });
			expect(trigger).not.toHaveAttribute("data-readonly");
		});

		it("opens the popup when readOnly", async () => {
			await render(ComboboxTree, {
				withInput: false,
				withTrigger: true,
				rendered: ab,
				rootProps: { readOnly: true },
			});

			const trigger = page.getByTestId("trigger").element();
			await userEvent.click(trigger);

			expect(await vi.waitFor(() => page.getByRole("listbox").element())).toHaveAttribute(
				"aria-readonly",
				"true",
			);
		});

		it.each([
			{ name: "ArrowDown", key: "{ArrowDown}" },
			{ name: "ArrowUp", key: "{ArrowUp}" },
			{ name: "Enter", key: "{Enter}" },
			{ name: "Space", key: "[Space]" },
		])("opens on $name when readOnly", async ({ key }) => {
			const onOpenChange = vi.fn();
			await render(ComboboxTree, {
				withTrigger: true,
				inputInside: true,
				rendered: [{ value: "a", text: "a" }],
				rootProps: { readOnly: true, onOpenChange },
			});

			const trigger = page.getByTestId("trigger").element();
			trigger.focus();
			await userEvent.keyboard(key);

			expect(onOpenChange).toHaveBeenCalledTimes(1);
			expect(await vi.waitFor(() => page.getByRole("listbox").element())).not.toBe(null);
		});

		it("does not commit a value with typeahead on a closed trigger", async () => {
			const onValueChange = vi.fn();
			await render(ComboboxTree, {
				withInput: false,
				withTrigger: true,
				withValue: true,
				rendered: [
					{ value: "apple", text: "apple" },
					{ value: "banana", text: "banana" },
				],
				rootProps: { readOnly: true, onValueChange },
			});

			const trigger = page.getByTestId("trigger").element();
			trigger.focus();
			await userEvent.keyboard("b");

			expect(onValueChange).not.toHaveBeenCalled();
			expect(trigger).toHaveAttribute("data-placeholder");
		});

		it("should not toggle when readOnly=false (control)", async () => {
			await render(ComboboxTree, {
				withInput: false,
				withTrigger: true,
				rendered: [{ value: "a", text: "a" }],
				rootProps: { readOnly: false },
			});

			const trigger = page.getByTestId("trigger").element();
			await userEvent.click(trigger);
			expect(await vi.waitFor(() => page.getByRole("listbox").element())).not.toBe(null);
		});
	});

	describe("interaction behavior", () => {
		it("should toggle popup when enabled", async () => {
			await render(ComboboxTree, { withTrigger: true, rendered: ab });

			const trigger = page.getByTestId("trigger").element();

			await userEvent.click(trigger);
			expect(await vi.waitFor(() => page.getByRole("listbox").element())).not.toBe(null);

			await userEvent.click(trigger);
			await vi.waitFor(() => {
				expect(page.getByRole("listbox").query()).toBe(null);
			});
		});

		it("should call onOpenChange when toggling", async () => {
			const handleOpenChange = vi.fn();
			await render(ComboboxTree, {
				withInput: false,
				withTrigger: true,
				rendered: ab,
				rootProps: { onOpenChange: handleOpenChange },
			});

			const trigger = page.getByTestId("trigger").element();
			await userEvent.click(trigger);

			await vi.waitFor(() => {
				expect(handleOpenChange.mock.calls.length).toBe(1);
			});
			expect(handleOpenChange.mock.calls[0]![0]).toBe(true);
		});

		// The original renders the Trigger before the Input; combobox-tree.svelte renders it after.
		it("opens popup when pressing ArrowDown or ArrowUp", async () => {
			await render(ComboboxTree, { withTrigger: true, rendered: [] });

			const trigger = page.getByTestId("trigger").element();
			trigger.focus();
			await settle();

			await userEvent.keyboard("{ArrowDown}");
			expect(page.getByRole("listbox").element()).not.toBe(null);
			expect(page.getByRole("combobox").element()).toHaveFocus();

			await userEvent.keyboard("{Escape}");
			expect(page.getByRole("listbox").query()).toBe(null);

			trigger.focus();
			await settle();

			await userEvent.keyboard("{ArrowUp}");
			expect(page.getByRole("listbox").query()).not.toBe(null);
			expect(page.getByRole("combobox").element()).toHaveFocus();
		});

		it("does not open on ArrowDown/ArrowUp when reference is a textarea", async () => {
			await render(ComboboxTriggerWithTextarea);

			const trigger = page.getByRole("combobox").element();
			await userEvent.click(trigger);
			await userEvent.keyboard("{ArrowDown}");
			expect(page.getByRole("listbox").query()).toBe(null);
			await userEvent.keyboard("{ArrowUp}");
			expect(page.getByRole("listbox").query()).toBe(null);
		});

		it("fires with reason trigger-press when Trigger is clicked", async () => {
			const onOpenChange = vi.fn();
			await render(ComboboxTree, {
				withInput: false,
				withTrigger: true,
				rendered: [
					{ value: "alpha", text: "Alpha" },
					{ value: "beta", text: "Beta" },
				],
				rootProps: { onOpenChange },
			});

			const trigger = page.getByTestId("trigger").element();
			await userEvent.click(trigger);

			await vi.waitFor(() => {
				expect(onOpenChange.mock.calls.length).toBe(1);
			});
			expect(onOpenChange.mock.lastCall?.[0]).toBe(true);
			expect(onOpenChange.mock.lastCall?.[1].reason).toBe(REASONS.triggerPress);
		});

		it("closes a popup opened with an arrow key", async () => {
			await render(ComboboxTree, {
				rendered: [
					{ value: "a", text: "a" },
					{ value: "b", text: "b" },
				],
				withTrigger: true,
			});
			(page.getByRole("combobox").element() as HTMLElement).focus();
			await userEvent.keyboard("{ArrowDown}");
			await expect.element(page.getByRole("listbox")).toBeInTheDocument();

			await userEvent.click(page.getByTestId("trigger"));

			await expect.element(page.getByRole("listbox")).not.toBeInTheDocument();
		});

		it("keeps focus on the input after a screen reader press", async () => {
			await render(ComboboxTree, { items: ["Apple", "Banana"], withTrigger: true });

			screenReaderPress(page.getByTestId("trigger"));

			await expect.element(page.getByRole("listbox")).toBeInTheDocument();
			await expect.element(page.getByRole("combobox")).toHaveFocus();
		});
	});

	describe("data state attributes", () => {
		it("sets data-popup-side to the current popup side", async () => {
			await render(ComboboxTree, {
				withInput: false,
				withTrigger: true,
				items: ["apple"],
				positionerProps: { side: "right" },
			});

			const trigger = page.getByTestId("trigger").element();
			expect(trigger).not.toHaveAttribute("data-popup-side");

			await userEvent.click(trigger);

			await vi.waitFor(() => expect(page.getByRole("listbox").query()).not.toBe(null));
			expect(trigger).toHaveAttribute("data-popup-side", "right");

			await userEvent.click(document.body);

			await vi.waitFor(() => expect(page.getByRole("listbox").query()).toBe(null));
			expect(trigger).not.toHaveAttribute("data-popup-side");
		});

		it("toggles data-list-empty when the filtered list is empty", async () => {
			await render(ComboboxTree, {
				withTrigger: true,
				items: ["apple", "banana"],
			});

			const input = page.getByTestId("input").element();
			const trigger = page.getByTestId("trigger").element();

			await userEvent.click(trigger);

			await vi.waitFor(() => expect(page.getByRole("listbox").element()).not.toBe(null));
			expect(trigger).not.toHaveAttribute("data-list-empty");

			await userEvent.type(input, "zzz");

			expect(trigger).toHaveAttribute("data-list-empty");

			await userEvent.clear(input);

			expect(trigger).not.toHaveAttribute("data-list-empty");
		});

		it("has data-placeholder when no value is selected", async () => {
			await render(ComboboxTree, placeholderTree);

			const trigger = page.getByTestId("trigger").element();
			expect(trigger).toHaveAttribute("data-placeholder");
		});

		it("does not have data-placeholder when value is selected", async () => {
			await render(ComboboxTree, { ...placeholderTree, rootProps: { defaultValue: "a" } });

			const trigger = page.getByTestId("trigger").element();
			expect(trigger).not.toHaveAttribute("data-placeholder");
		});

		it("has data-placeholder when multiple mode has empty array", async () => {
			await render(ComboboxTree, {
				...placeholderTree,
				rootProps: { multiple: true, defaultValue: [] },
			});

			const trigger = page.getByTestId("trigger").element();
			expect(trigger).toHaveAttribute("data-placeholder");
		});

		it("does not have data-placeholder when multiple mode has a default value", async () => {
			await render(ComboboxTree, {
				...placeholderTree,
				rootProps: { multiple: true, defaultValue: ["a"] },
			});

			const trigger = page.getByTestId("trigger").element();
			expect(trigger).not.toHaveAttribute("data-placeholder");
		});
	});
});

describe("<Combobox.Trigger /> with the input outside the popup", () => {
	it("keeps the input exposed after a trigger press opens the popup", async () => {
		await render(ComboboxTree, {
			items: ["Apple", "Banana"],
			withTrigger: true,
		});
		await userEvent.click(page.getByTestId("trigger").element());
		await vi.waitFor(() => page.getByRole("listbox").element());
		await vi.waitFor(() => expect(page.getByTestId("input").element()).toHaveFocus());
		expect(page.getByTestId("input").element()).not.toHaveAttribute("aria-hidden");
		expect(document.querySelectorAll("[data-sohedra-focus-guard]")).toHaveLength(0);
	});

	// The list navigation opens with the key's element as the trigger
	// (floating-ui-react/hooks/useListNavigation.ts:818). Found by the differential harness.
	it("reports the input as the trigger of an ArrowDown opening", async () => {
		const onOpenChange = vi.fn();
		await render(ComboboxTree, {
			items: ["Apple", "Banana"],
			rootProps: { onOpenChange },
		});
		const input = page.getByTestId("input").element();
		input.focus();
		await userEvent.keyboard("{ArrowDown}");
		await vi.waitFor(() => page.getByRole("listbox").element());
		expect(onOpenChange).toHaveBeenCalledTimes(1);
		expect(onOpenChange.mock.calls[0]![1].reason).toBe("list-navigation");
		expect(onOpenChange.mock.calls[0]![1].trigger).toBe(input);
	});
});
