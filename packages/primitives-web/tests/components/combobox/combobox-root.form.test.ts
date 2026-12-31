// Combobox.Root (form): should handle browser autofill; ignores hidden-input autofill when; shows
// all items when opening after browser autofill; does not open or filter the popup on browser
// autofill with insertReplacementText; should handle browser autofill with object values; should…

import { REASONS } from "@sohedra/primitives-core/foundation/kernel";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import { page, userEvent } from "vitest/browser";

import { dispatch } from "../../kit/kit-events.js";
import { changeValue, enterValue, namedInput } from "../../kit/kit-form.js";
import { settle } from "../../kit/kit-frames.js";
import ComboboxFrame from "./fixtures/combobox-frame.svelte";
import ComboboxTree from "./fixtures/combobox-tree.svelte";

type Country = { country: string; code: string };

const spec = (value: string, text = value) => ({ value, text });

const countries = [spec("US", "United States"), spec("CA", "Canada")];

const countryItems: Country[] = [
	{ country: "United States", code: "US" },
	{ country: "Canada", code: "CA" },
];

/** A field around a combobox whose value changes it cancels, its input inside the popup. */
function cancelingTree(name?: string) {
	return {
		rendered: countries,
		inputInside: true,
		withTrigger: true,
		rootProps: {
			name,
			onValueChange: (_value: unknown, eventDetails: { cancel(): void }) => {
				eventDetails.cancel();
			},
		},
	};
}

describe("Combobox.Root", () => {
	beforeEach(() => {
		globalThis.SOHEDRA_ANIMATIONS_DISABLED = true;
	});

	it("should handle browser autofill", async () => {
		const onInputValueChange = vi.fn();
		await render(ComboboxTree, {
			rendered: [spec("a"), spec("b")],
			rootProps: { name: "test", onInputValueChange },
		});

		const input = page.getByRole("combobox").element();

		changeValue(namedInput("test"), "b");
		await settle();
		expect(onInputValueChange.mock.lastCall?.[0]).toBe("b");
		expect(onInputValueChange.mock.lastCall?.[1].reason).toBe(REASONS.none);

		await userEvent.click(input);

		await vi.waitFor(() => {
			expect(page.getByRole("option", { name: "b" }).element()).toHaveAttribute(
				"aria-selected",
				"true",
			);
		});
	});

	it.each([
		{ lockState: "readOnly", label: "inside Field", withField: true, expectedError: "test" },
		{ lockState: "disabled", label: "inside Field", withField: true, expectedError: "test" },
		{ lockState: "readOnly", label: "outside Field", withField: false, expectedError: null },
		{ lockState: "disabled", label: "outside Field", withField: false, expectedError: null },
	] as const)(
		"ignores hidden-input autofill when $lockState $label",
		async ({ lockState, withField, expectedError }) => {
			const onValueChange = vi.fn();
			const onInputValueChange = vi.fn();
			const tree = {
				rendered: [spec("a"), spec("b")],
				rootProps: {
					name: withField ? undefined : "test",
					readOnly: lockState === "readOnly",
					disabled: lockState === "disabled",
					onValueChange,
					onInputValueChange,
				},
			};

			await render(
				ComboboxFrame,
				withField
					? {
							tree,
							sohedraForm: { errors: { test: "test" } },
							field: { name: "test" },
							fieldError: true,
						}
					: { tree },
			);

			const visibleInput = page.getByTestId("input").element() as HTMLInputElement;
			const hiddenInput = namedInput("test");
			expect(hiddenInput).not.toBeUndefined();
			expect(page.getByTestId("error").query()?.textContent ?? null).toBe(expectedError);

			changeValue(hiddenInput, "b");
			await settle();

			expect(onValueChange).not.toHaveBeenCalled();
			expect(onInputValueChange).not.toHaveBeenCalled();
			expect(visibleInput.value).toBe("");
			expect(hiddenInput.value).toBe("");
			expect(page.getByTestId("error").query()?.textContent ?? null).toBe(expectedError);
		},
	);

	it("shows all items when opening after browser autofill", async () => {
		const items = ["a", "b", "c"];
		await render(ComboboxTree, {
			items,
			keyed: true,
			rootProps: { name: "test" },
		});

		const input = page.getByRole("combobox").element();

		changeValue(namedInput("test"), "b");
		await settle();

		await userEvent.click(input);

		await vi.waitFor(() => {
			expect(page.getByRole("listbox").element()).not.toBe(null);
		});
		expect(page.getByRole("option", { name: "a" }).element()).not.toBe(null);
		expect(page.getByRole("option", { name: "b" }).element()).not.toBe(null);
		expect(page.getByRole("option", { name: "c" }).element()).not.toBe(null);
	});

	it("does not open or filter the popup on browser autofill with insertReplacementText", async () => {
		const items = ["a", "b", "c"];
		await render(ComboboxTree, {
			items,
			keyed: true,
			rootProps: { name: "test", defaultValue: "b" },
		});

		const input = page.getByRole("combobox").element();

		// Firefox reports autofill on the visible input as `insertReplacementText`. The
		// autofilled text matches the selected label, so it must not count as a typed query
		// that filters the list once the popup opens.
		enterValue(input, "B", { inputType: "insertReplacementText" });
		await settle();

		expect(input).toHaveValue("B");
		expect(page.getByRole("listbox").query()).toBe(null);

		await userEvent.click(input);

		await vi.waitFor(() => {
			expect(page.getByRole("listbox").element()).not.toBe(null);
		});
		expect(page.getByRole("option", { name: "a" }).element()).not.toBe(null);
		expect(page.getByRole("option", { name: "b" }).element()).not.toBe(null);
		expect(page.getByRole("option", { name: "c" }).element()).not.toBe(null);
	});

	it("should handle browser autofill with object values", async () => {
		await render(ComboboxTree, {
			items: countryItems,
			keyed: true,
			label: (item: unknown) => (item as Country).country,
			rootProps: {
				name: "country",
				itemToStringLabel: (item: Country) => item.country,
				itemToStringValue: (item: Country) => item.code,
				defaultOpen: true,
			},
		});

		const input = page.getByRole("combobox").element();

		changeValue(namedInput("country"), "CA");
		await settle();

		dispatch(input, "click");

		await vi.waitFor(() => {
			expect(page.getByRole("option", { name: "Canada" }).element()).toHaveAttribute(
				"aria-selected",
				"true",
			);
		});
	});

	it("should handle browser autofill with object values when autofill uses the label", async () => {
		// Browsers autofill with the displayed text (label), not the underlying value.
		// For example, Chrome will autofill "United States" (the label), not "US" (the value).
		const onValueChange = vi.fn();

		await render(ComboboxTree, {
			items: countryItems,
			keyed: true,
			label: (item: unknown) => (item as Country).country,
			rootProps: {
				name: "country",
				itemToStringLabel: (item: Country) => item.country,
				itemToStringValue: (item: Country) => item.code,
				onValueChange,
				defaultOpen: true,
			},
		});

		const input = page.getByRole("combobox").element();

		// Simulate browser autofill with the LABEL (displayed text), not the value
		changeValue(namedInput("country"), "Canada");
		await settle();

		// onValueChange should be called with the matching object
		expect(onValueChange).toHaveBeenCalledWith(
			{ country: "Canada", code: "CA" },
			expect.objectContaining({ reason: REASONS.none }),
		);

		dispatch(input, "click");

		await vi.waitFor(() => {
			expect(page.getByRole("option", { name: "Canada" }).element()).toHaveAttribute(
				"aria-selected",
				"true",
			);
		});
	});

	it("matches browser autofill against an item rendered label for primitive values regardless of case", async () => {
		await render(ComboboxTree, {
			rendered: countries,
			rootProps: { name: "country" },
		});

		const input = page.getByRole("combobox").element();
		const hiddenInput = namedInput("country");

		// The browser autofills the rendered text ("Canada"), not the value ("CA").
		changeValue(hiddenInput, "canada");
		await settle();

		await userEvent.click(input);

		await vi.waitFor(() => {
			expect(page.getByRole("option", { name: "Canada" }).element()).toHaveAttribute(
				"aria-selected",
				"true",
			);
		});
	});

	it("matches browser autofill by serialized value before an earlier rendered label", async () => {
		await render(ComboboxTree, {
			rendered: [spec("CA", "US"), spec("US", "United States")],
			rootProps: { name: "country" },
		});

		const input = page.getByRole("combobox").element();
		const hiddenInput = namedInput("country");

		changeValue(hiddenInput, "US");
		await settle();

		await userEvent.click(input);

		await vi.waitFor(() => {
			expect(page.getByRole("option", { name: "United States" }).element()).toHaveAttribute(
				"aria-selected",
				"true",
			);
		});
		expect(page.getByRole("option", { name: "US" }).element()).toHaveAttribute(
			"aria-selected",
			"false",
		);
	});

	it("matches browser autofill when an earlier item has no rendered label", async () => {
		await render(ComboboxTree, {
			rendered: [spec("US", ""), spec("CA", "Canada")],
			rootProps: { name: "country" },
		});

		const input = page.getByRole("combobox").element();
		const hiddenInput = namedInput("country");

		changeValue(hiddenInput, "Canada");
		await settle();

		await userEvent.click(input);

		await vi.waitFor(() => {
			expect(page.getByRole("option", { name: "Canada" }).element()).toHaveAttribute(
				"aria-selected",
				"true",
			);
		});
	});

	it("matches browser autofill against an item rendered label when using the items prop", async () => {
		const countryNames: Record<string, string> = {
			US: "United States",
			CA: "Canada",
		};

		await render(ComboboxTree, {
			items: ["US", "CA"],
			keyed: true,
			label: (code: unknown) => countryNames[code as string]!,
			rootProps: { name: "country" },
		});

		const input = page.getByRole("combobox").element();
		const hiddenInput = namedInput("country");

		changeValue(hiddenInput, "Canada");
		await settle();

		await userEvent.click(input);

		await vi.waitFor(() => {
			expect(page.getByRole("option", { name: "Canada" }).element()).toHaveAttribute(
				"aria-selected",
				"true",
			);
		});
	});

	it("does not force-mount the list when autofill matches a serialized value with the items prop", async () => {
		await render(ComboboxTree, {
			items: ["US", "CA"],
			keyed: true,
			rootProps: { name: "country" },
		});

		const input = page.getByRole("combobox").element();
		const hiddenInput = namedInput("country");

		changeValue(hiddenInput, "CA");
		await settle();

		// The serialized value matched directly, so the popup must not be force-mounted.
		expect(document.querySelector('[role="listbox"]')).toBe(null);

		await userEvent.click(input);

		await vi.waitFor(() => {
			expect(page.getByRole("option", { name: "CA" }).element()).toHaveAttribute(
				"aria-selected",
				"true",
			);
		});
	});

	it("marks the field dirty and validates after successful autofill", async () => {
		const validateSpy = vi.fn((value: unknown) => {
			return value === "CA" ? null : "error";
		});

		await render(ComboboxFrame, {
			field: { validationMode: "onChange", validate: validateSpy },
			tree: { rendered: countries, rootProps: { name: "country" } },
		});

		const input = page.getByTestId("input").element();
		const hiddenInput = namedInput("country");

		expect(input).not.toHaveAttribute("data-dirty");

		changeValue(hiddenInput, "CA");
		await settle();

		await vi.waitFor(() => {
			expect(validateSpy).toHaveBeenCalled();
		});

		expect(validateSpy.mock.calls[validateSpy.mock.calls.length - 1]![0]).toBe("CA");
		expect(input).toHaveAttribute("data-dirty", "");
	});

	it("does not update field state when autofill is canceled", async () => {
		await render(ComboboxFrame, {
			sohedraForm: { errors: { country: "server error" } },
			field: { name: "country" },
			fieldError: true,
			tree: cancelingTree(),
		});

		const trigger = page.getByTestId("trigger").element();
		const hiddenInput = namedInput("country");

		expect(trigger).not.toHaveAttribute("data-dirty");
		expect(page.getByTestId("error").element()).toHaveTextContent("server error");

		changeValue(hiddenInput, "CA");
		await settle();

		// The change was canceled, so the value never changed and the field keeps its state.
		expect(trigger).not.toHaveAttribute("data-dirty");
		expect(page.getByTestId("error").element()).toHaveTextContent("server error");
	});

	it("does not mark the field dirty when input autofill is canceled", async () => {
		await render(ComboboxFrame, { field: {}, tree: cancelingTree("country") });

		const trigger = page.getByTestId("trigger").element();
		const hiddenInput = namedInput("country");

		expect(trigger).not.toHaveAttribute("data-dirty");

		changeValue(hiddenInput, "CA");
		await settle();

		// The change was canceled, so the value never changed and the field stays pristine.
		expect(trigger).not.toHaveAttribute("data-dirty");
	});

	it("should pass autoComplete to the hidden input", async () => {
		await render(ComboboxTree, {
			rendered: countries,
			rootProps: { name: "country", autoComplete: "country" },
		});

		const input = page.getByRole("combobox").element();
		const hiddenInput = page.getByRole("textbox", { includeHidden: true }).element();

		expect(input).toHaveAttribute("autocomplete", "off");
		expect(input).not.toHaveAttribute("name");
		expect(hiddenInput).toHaveAttribute("name", "country");
		expect(hiddenInput).not.toHaveAttribute("id");
		expect(hiddenInput).toHaveAttribute("autocomplete", "country");
	});

	it("does not open on programmatic input events", async () => {
		await render(ComboboxTree, {
			rendered: [spec("Darlinghurst"), spec("Sydney")],
		});

		const input = page.getByRole("combobox").element();
		changeValue(input, "Darlinghurst");
		await settle();

		expect(page.getByRole("listbox").query()).toBe(null);
	});

	it("opens on paste input events", async () => {
		await render(ComboboxTree, {
			rendered: [spec("Darlinghurst"), spec("Sydney")],
		});

		const input = page.getByRole("combobox").element();
		enterValue(input, "Darlinghurst", { inputType: "insertFromPaste" });

		await vi.waitFor(() => {
			expect(page.getByRole("listbox").element()).not.toBe(null);
		});
	});
});
