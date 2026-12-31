// Select.Root: its value (default, controlled, object values, labels, onValueChange), defaultOpen,
// disabled and readOnly, its id and Select.Label, and the backdrop a modal select puts behind its
// popup.

import { describe, expect, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import { page, userEvent } from "vitest/browser";

import SelectDemo from "./fixtures/select-demo.svelte";
import SelectEnabledInEffect from "./fixtures/select-enabled-in-effect.svelte";

const AB = [
	{ value: "a", label: "a" },
	{ value: "b", label: "b" },
];
const named = (...values: string[]) => values.map((value) => ({ value, label: value }));
const USERS = [
	{ id: 1, name: "Alice" },
	{ id: 2, name: "Bob" },
];
const byId = (item: { id: number }, value: { id: number }) => item.id === value.id;
const COUNTRIES = [
	{ country: "United States", code: "US" },
	{ country: "Canada", code: "CA" },
	{ country: "Australia", code: "AU" },
];
const byCountry = (item: { country: string }) => item.country;
const byCode = (item: { code: string }) => item.code;

const trigger = () => page.getByRole("combobox");
const listbox = () => page.getByRole("listbox");
const option = (name: string) => page.getByRole("option", { name, exact: true });
const outside = () => page.getByRole("button", { name: "Outside" });
const shown = () => page.getByTestId("value").element().textContent;

/** Moves focus to `target` from a script: a click on the trigger would open it. */
async function focus(target = trigger()) {
	(target.element() as HTMLElement).focus();
	await expect.element(target).toHaveFocus();
}

/** Closes the select with Escape and waits for its popup to go. */
async function close() {
	await expect.element(listbox()).toBeVisible();
	await userEvent.keyboard("{Escape}");
	await expect.poll(() => listbox().query()).toBe(null);
}

describe("Select.Root", () => {
	describe("its value", () => {
		it("selects the item of defaultValue", async () => {
			await render(SelectDemo, { rootProps: { defaultValue: "b" }, items: AB });

			await userEvent.click(trigger());

			await expect.element(option("b")).toHaveAttribute("data-selected", "");
		});

		it("selects the item of the value the app gives", async () => {
			await render(SelectDemo, { value: "b", items: AB });

			await userEvent.click(trigger());

			await expect.element(option("b")).toHaveAttribute("data-selected", "");
		});

		it("selects the item of the value the app gives in a popup open from the start", async () => {
			await render(SelectDemo, { rootProps: { defaultOpen: true }, value: "b", items: AB });

			await expect.element(option("b")).toHaveAttribute("data-selected", "");
			await expect.element(option("a")).not.toHaveAttribute("data-selected");
		});

		it("selects the item of a value the app changes while open", async () => {
			const screen = await render(SelectDemo, { value: "a", items: AB });
			await userEvent.click(trigger());
			await expect.element(option("a")).toHaveAttribute("data-selected", "");

			await screen.rerender({ value: "b" });

			await expect.element(option("b")).toHaveAttribute("data-selected", "");
			await expect.element(option("a")).not.toHaveAttribute("data-selected");
		});

		it("keeps showing the value the app holds when the app drops the user's change", async () => {
			const onValueChange = vi.fn();
			await render(SelectDemo, {
				value: "a",
				valueFixed: true,
				rootProps: { onValueChange },
				items: AB,
			});
			await expect.element(trigger()).toHaveTextContent("a");

			await userEvent.click(trigger());
			await userEvent.click(option("b"));

			await expect.poll(() => listbox().query()).toBe(null);
			expect(onValueChange).toHaveBeenCalledOnce();
			expect(onValueChange.mock.calls[0]![0]).toBe("b");
			await expect.element(trigger()).toHaveTextContent("a");
			await userEvent.click(trigger());
			await expect.element(option("a")).toHaveAttribute("data-selected");
			await expect.element(option("b")).not.toHaveAttribute("data-selected");
		});

		it("shows a value the app changes before the popup ever opened", async () => {
			const screen = await render(SelectDemo, { value: "b", items: AB });
			await expect.element(trigger()).toHaveTextContent("b");

			await screen.rerender({ value: "a" });

			await expect.element(trigger()).toHaveTextContent("a");
		});

		it("shows the label itemToStringLabel gives an object value", async () => {
			await render(SelectDemo, {
				rootProps: {
					defaultValue: COUNTRIES[1],
					itemToStringLabel: byCountry,
					itemToStringValue: byCode,
				},
				items: COUNTRIES.map((item) => ({ value: item, label: item.country })),
			});

			await expect.element(trigger()).toHaveTextContent("Canada");
		});

		it("shows the label itemToStringLabel gives an object item once it is chosen", async () => {
			await render(SelectDemo, {
				rootProps: { defaultOpen: true, itemToStringLabel: byCountry, itemToStringValue: byCode },
				items: COUNTRIES.map((item) => ({ value: item, label: item.country })),
			});

			await userEvent.click(option("Canada"));

			await expect.element(trigger()).toHaveTextContent("Canada");
		});

		it("matches an object value to its item with isItemEqualToValue", async () => {
			await render(SelectDemo, {
				rootProps: {
					itemToStringLabel: (item: { name: string }) => item.name,
					itemToStringValue: (item: { id: number }) => String(item.id),
					isItemEqualToValue: byId,
				},
				value: { id: 2, name: "Bob" },
				items: USERS.map((user) => ({ value: user, label: user.name })),
			});
			await expect.element(trigger()).toHaveTextContent("Bob");

			await userEvent.click(trigger());

			await expect.element(option("Bob")).toHaveAttribute("data-selected", "");
		});

		it("matches an object value with isItemEqualToValue in a popup open from the start", async () => {
			await render(SelectDemo, {
				rootProps: {
					defaultOpen: true,
					itemToStringLabel: (item: { name: string }) => item.name,
					itemToStringValue: (item: { id: number }) => String(item.id),
					isItemEqualToValue: byId,
				},
				value: { id: 2, name: "Bob" },
				items: USERS.map((user) => ({ value: user, label: user.name })),
			});

			await expect.element(option("Bob")).toHaveAttribute("data-selected", "");
			await expect.element(option("Alice")).not.toHaveAttribute("data-selected");
		});

		it("calls onValueChange with the item chosen", async () => {
			const handleValueChange = vi.fn();
			await render(SelectDemo, {
				value: "",
				rootProps: { onValueChange: handleValueChange },
				items: AB,
			});
			await userEvent.click(trigger());

			await userEvent.click(option("b"));

			await expect.poll(() => handleValueChange.mock.calls[0]?.[0]).toBe("b");
		});

		it("calls onValueChange once for one choice", async () => {
			const handleValueChange = vi.fn();
			await render(SelectDemo, { rootProps: { onValueChange: handleValueChange }, items: AB });
			await userEvent.click(trigger());

			await userEvent.click(option("b"));
			await expect.poll(() => listbox().query()).toBe(null);

			expect(handleValueChange.mock.calls.length).toBe(1);
		});

		it("shows no selected item again once the app sets a value no item has", async () => {
			const screen = await render(SelectDemo, {
				value: null,
				format: (value: unknown) => (value as string | null) ?? "initial",
				valueProps: { "data-testid": "value" },
				items: named("1", "2"),
			});
			// The list mounts on the first open and stays mounted.
			await userEvent.click(trigger());
			await close();

			await screen.rerender({ value: "1" });
			await expect.element(page.getByTestId("value")).toHaveTextContent("1");
			await screen.rerender({ value: "2" });
			await expect.element(page.getByTestId("value")).toHaveTextContent("2");
			await screen.rerender({ value: null });
			await expect.element(page.getByTestId("value")).toHaveTextContent("initial");
			await userEvent.click(trigger());

			await expect.element(option("2")).not.toHaveAttribute("data-selected", "");
		});

		it("mounts no popup for a value the app sets", async () => {
			const withItems = await render(SelectDemo, {
				rootProps: { items: { a: "Apple", b: "Banana" } },
				value: null,
				valueProps: { "data-testid": "items-value" },
				items: [
					{ value: "a", label: "Apple" },
					{ value: "b", label: "Banana" },
				],
			});
			const plain = await render(SelectDemo, {
				value: null,
				valueProps: { "data-testid": "plain-value" },
				items: AB,
			});
			const popups = () => document.querySelectorAll('[role="listbox"]');
			expect(popups()).toHaveLength(0);

			await withItems.rerender({ value: "b" });
			await plain.rerender({ value: "b" });

			// The label resolves without the list.
			await expect.element(page.getByTestId("items-value")).toHaveTextContent("Banana");
			await expect.element(page.getByTestId("plain-value")).toHaveTextContent("b");
			expect(popups()).toHaveLength(0);
		});

		it.each(["disabled", "readOnly"] as const)(
			"commits nothing from a popup the app holds open while %s",
			async (lockState) => {
				const onValueChange = vi.fn();
				await render(SelectDemo, {
					open: true,
					openFixed: true,
					rootProps: {
						onValueChange,
						disabled: lockState === "disabled",
						readOnly: lockState === "readOnly",
					},
					items: AB,
				});

				// Playwright waits for a disabled item to be enabled: the click is forced.
				await userEvent.click(option("b"), { force: true });

				expect(onValueChange).not.toHaveBeenCalled();
				await expect.element(option("b")).not.toHaveAttribute("data-selected");
			},
		);
	});

	describe("defaultOpen", () => {
		it("renders the popup open, as an implicitly vertical listbox", async () => {
			await render(SelectDemo, { rootProps: { defaultOpen: true }, items: AB });

			await expect.element(listbox()).toBeVisible();
			// `listbox` is implicitly vertical.
			await expect.element(listbox()).not.toHaveAttribute("aria-orientation");
		});

		it("chooses an item clicked in the popup open from the start, and closes", async () => {
			const handleValueChange = vi.fn();
			await render(SelectDemo, {
				rootProps: { defaultOpen: true, onValueChange: handleValueChange },
				items: AB,
			});
			await expect.element(listbox()).toBeVisible();

			await userEvent.hover(option("b"));
			await userEvent.click(option("b"));

			await expect.poll(() => listbox().query()).toBe(null);
			expect(handleValueChange.mock.calls.length).toBe(1);
			expect(handleValueChange.mock.calls[0]![0]).toBe("b");
		});
	});

	describe("when disabled", () => {
		it("disables the trigger, which Tab skips and a click doesn't open", async () => {
			const handleOpenChange = vi.fn();
			await render(SelectDemo, {
				rootProps: { defaultValue: "b", onOpenChange: handleOpenChange, disabled: true },
				items: AB,
			});
			await expect.element(trigger()).toHaveAttribute("disabled");
			await expect.element(trigger()).toHaveAttribute("data-disabled");

			await userEvent.tab();
			expect(document.activeElement).not.toBe(trigger().element());
			// Playwright waits for a disabled element to be enabled: the click is forced.
			await userEvent.click(trigger(), { force: true });

			expect(handleOpenChange.mock.calls.length).toBe(0);
		});

		it("lets the trigger be focused and opened again once enabled", async () => {
			const handleOpenChange = vi.fn();
			const rootProps = { defaultValue: "b", onOpenChange: handleOpenChange };
			const screen = await render(SelectDemo, {
				rootProps: { ...rootProps, disabled: true },
				items: AB,
			});
			await expect.element(trigger()).toHaveAttribute("disabled");
			await expect.element(trigger()).toHaveAttribute("data-disabled");
			await userEvent.tab();
			expect(document.activeElement).not.toBe(trigger().element());
			// Playwright waits for a disabled element to be enabled: the click is forced.
			await userEvent.click(trigger(), { force: true });
			expect(handleOpenChange.mock.calls.length).toBe(0);

			await screen.rerender({ rootProps: { ...rootProps, disabled: false } });
			await expect.element(trigger()).not.toHaveAttribute("disabled");
			await expect.element(trigger()).not.toHaveAttribute("data-disabled");
			// Shift+Tab from the button after the select, focused from a script: a Tab would start
			// from wherever the earlier Tab left the focus starting point.
			await focus(outside());
			await userEvent.tab({ shift: true });
			await expect.element(trigger()).toHaveFocus();
			await userEvent.click(trigger());

			await expect.poll(() => handleOpenChange.mock.calls.length).toBe(1);
		});

		it("enables the trigger before an effect of the app's in the same update runs", async () => {
			const onEnabled = vi.fn();
			await render(SelectEnabledInEffect, { onEnabled });
			await expect.element(trigger()).toBeDisabled();

			await userEvent.click(page.getByRole("button", { name: "enable" }));

			await expect.element(trigger()).toHaveFocus();
			expect(onEnabled.mock.calls).toEqual([[{ disabled: false, tabIndex: 0 }]]);
		});
	});

	it("marks the trigger required, and not once it no longer is", async () => {
		const screen = await render(SelectDemo, { rootProps: { required: true } });
		await expect.element(trigger()).toHaveAttribute("data-required", "");
		await expect.element(trigger()).toHaveAttribute("aria-required", "true");

		await screen.rerender({ rootProps: { required: false } });
		await expect.element(trigger()).not.toHaveAttribute("data-required");
	});

	describe("when readOnly", () => {
		it("marks the trigger read-only and leaves it in the tab order", async () => {
			await render(SelectDemo, { rootProps: { defaultValue: "b", readOnly: true } });
			await expect.element(trigger()).toHaveAttribute("aria-readonly", "true");
			await expect.element(trigger()).toHaveAttribute("data-readonly");

			// Shift+Tab from the button after the select, focused from a script: a Tab would start
			// from wherever an earlier test left the focus starting point.
			await focus(outside());
			await userEvent.tab({ shift: true });

			await expect.element(trigger()).toHaveFocus();
		});

		it("opens on a click, into a read-only listbox", async () => {
			const handleOpenChange = vi.fn();
			await render(SelectDemo, {
				rootProps: { onOpenChange: handleOpenChange, readOnly: true },
				items: AB,
			});

			await userEvent.click(trigger());

			await expect.element(listbox()).toHaveAttribute("aria-readonly", "true");
			expect(handleOpenChange.mock.calls.length).toBe(1);
		});

		it("marks a Select.List read-only", async () => {
			await render(SelectDemo, { rootProps: { readOnly: true }, listProps: {}, items: [AB[0]!] });

			await userEvent.click(trigger());

			await expect.element(listbox()).toHaveAttribute("aria-readonly", "true");
		});

		it.each([
			{ name: "ArrowDown", key: "{ArrowDown}" },
			{ name: "Enter", key: "{Enter}" },
			{ name: "Space", key: "[Space]" },
		])("opens with $name", async ({ key }) => {
			const handleOpenChange = vi.fn();
			await render(SelectDemo, {
				rootProps: { onOpenChange: handleOpenChange, readOnly: true },
				items: AB,
			});
			await focus();

			await userEvent.keyboard(key);

			await expect.poll(() => listbox().query()).not.toBe(null);
			expect(handleOpenChange.mock.calls.length).toBe(1);
		});

		it("commits nothing when an item is clicked", async () => {
			const handleValueChange = vi.fn();
			await render(SelectDemo, {
				rootProps: { onValueChange: handleValueChange, readOnly: true },
				valueProps: { "data-testid": "value" },
				placeholder: "",
				items: AB,
			});
			await userEvent.click(trigger());

			await userEvent.click(option("b"));

			await expect.element(option("b")).not.toHaveAttribute("data-selected");
			expect(handleValueChange.mock.calls.length).toBe(0);
			expect(shown()).toBe("");
		});

		it("commits nothing on Enter over the highlighted item", async () => {
			const handleValueChange = vi.fn();
			await render(SelectDemo, {
				rootProps: { onValueChange: handleValueChange, readOnly: true },
				valueProps: { "data-testid": "value" },
				placeholder: "",
				items: AB,
			});
			await focus();
			await userEvent.keyboard("{ArrowDown}");
			await expect.element(listbox()).toBeVisible();

			await userEvent.keyboard("{Enter}");

			expect(handleValueChange.mock.calls.length).toBe(0);
			expect(shown()).toBe("");
		});
	});

	it("gives the trigger its id", async () => {
		await render(SelectDemo, { rootProps: { id: "test-id" }, items: AB });

		await expect.element(trigger()).toHaveAttribute("id", "test-id");
	});

	describe("with a Select.Label", () => {
		it("is named by the label through aria-labelledby", async () => {
			await render(SelectDemo, { label: "Font", labelProps: { "data-testid": "label" } });

			await expect
				.element(trigger())
				.toHaveAttribute("aria-labelledby", page.getByTestId("label").element().id);
		});

		it("sets no aria-labelledby without a label", async () => {
			await render(SelectDemo, { triggerProps: { "aria-label": "Font" } });

			await expect.element(trigger()).not.toHaveAttribute("aria-labelledby");
		});

		it("follows a change of the root's id in the label's link", async () => {
			const screen = await render(SelectDemo, {
				rootProps: { id: "first" },
				label: "Font",
				labelProps: { "data-testid": "label" },
			});

			await screen.rerender({ rootProps: { id: "second" } });

			await expect.element(trigger()).toHaveAttribute("aria-labelledby", "second-label");
			await expect.element(trigger()).toHaveAttribute("id", "second");
			await expect.element(page.getByTestId("label")).toHaveAttribute("id", "second-label");
		});

		it("focuses the trigger on a click on the label, without opening", async () => {
			await render(SelectDemo, {
				label: "Font",
				labelProps: { "data-testid": "label" },
				items: [
					{ value: "sans", label: "Sans-serif" },
					{ value: "serif", label: "Serif" },
				],
			});

			await userEvent.click(page.getByTestId("label"));

			await expect.element(trigger()).toHaveFocus();
			expect(listbox().query()).toBe(null);
		});
	});

	describe("modal", () => {
		it("puts a backdrop behind the popup when modal", async () => {
			await render(SelectDemo, {
				rootProps: { modal: true },
				items: [{ value: null, label: "1" }],
			});
			await userEvent.click(trigger());
			await expect.poll(() => listbox().query()).not.toBe(null);

			const previous = page.getByTestId("positioner").element().previousElementSibling;

			expect(previous).toHaveAttribute("role", "presentation");
		});

		it("puts no backdrop behind the popup when not modal", async () => {
			await render(SelectDemo, {
				rootProps: { modal: false },
				items: [{ value: null, label: "1" }],
			});
			await userEvent.click(trigger());
			await expect.poll(() => listbox().query()).not.toBe(null);

			const previous = page.getByTestId("positioner").element().previousElementSibling;

			expect(previous).toBe(null);
		});
	});
});
