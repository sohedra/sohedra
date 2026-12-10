// RadioGroup's value: its element and attributes, a press and a script's click choosing a radio,
// onValueChange and its cancel, the disabled and read-only refusals, the state attributes of the
// group, its radios and their indicators, native labels, and radios whose values are objects.
import { describe, expect, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import { page, userEvent } from "vitest/browser";

import type { RadioGroupChangeEventDetails } from "#lib/components/radio-group/radio-group-types.js";
import RadioGroup from "#lib/components/radio-group/radio-group.svelte";

import RadioGroupDemo, { type RadioSpec } from "./fixtures/radio-group-demo.svelte";
import RadioGroupInField from "./fixtures/radio-group-in-field.svelte";
import RadioGroupObjectValues, { OPTIONS } from "./fixtures/radio-group-object-values.svelte";

/** A radio with `value`, test id `testid` and these props. */
function radio(value: unknown, testid?: string, props: Record<string, unknown> = {}): RadioSpec {
	return { props: { value, "data-testid": testid, ...props } };
}

/** The hidden radio inputs, in document order. */
const inputs = () => document.querySelectorAll<HTMLInputElement>('input[type="radio"]');

/** The hidden input beside the radio with test id `testid`. */
const inputOf = (testid: string) =>
	page.getByTestId(testid).element().nextElementSibling as HTMLInputElement;

const cancel = (_value: unknown, eventDetails: RadioGroupChangeEventDetails) =>
	eventDetails.cancel();

describe("RadioGroup", () => {
	it("lets the user's attributes override its own", async () => {
		const screen = await render(RadioGroup, { role: "switch" });
		expect(screen.container.firstElementChild as HTMLElement).toHaveAttribute("role", "switch");
	});

	it("puts its id on its element", async () => {
		const screen = await render(RadioGroup, { id: "group-id" });

		await expect.element(screen.getByRole("radiogroup")).toHaveAttribute("id", "group-id");
	});

	it("keeps its value off its element", async () => {
		const screen = await render(RadioGroupDemo, {
			group: { value: "test", "data-testid": "radio-group" },
			radios: [radio("")],
		});

		await expect.element(screen.getByTestId("radio-group")).not.toHaveAttribute("value");
	});

	it("gives each radio's hidden input the group's name and the radio's value", async () => {
		await render(RadioGroupDemo, {
			group: { name: "radio-group" },
			radios: [radio("a", "radio")],
		});

		const input = inputOf("radio");
		expect(input).toHaveAttribute("name", "radio-group");
		expect(input).toHaveAttribute("value", "a");
	});

	describe("onValueChange", () => {
		it("is called with the value of the radio pressed", async () => {
			const handleChange = vi.fn();
			const screen = await render(RadioGroupDemo, {
				group: { onValueChange: handleChange },
				radios: [radio("a", "item")],
			});

			await userEvent.click(screen.getByTestId("item"));

			expect(handleChange.mock.calls.length).toBe(1);
			expect(handleChange.mock.calls[0]![0]).toBe("a");
		});

		it("gets the press's event with the modifier keys held", async () => {
			const handleChange = vi.fn(
				(_value: unknown, eventDetails: RadioGroupChangeEventDetails) => eventDetails,
			);
			const screen = await render(RadioGroupDemo, {
				group: { onValueChange: handleChange },
				radios: [radio("a", "item")],
			});

			await userEvent.keyboard("{Shift>}");
			await userEvent.click(screen.getByTestId("item"));
			await userEvent.keyboard("{/Shift}");

			expect(handleChange.mock.calls.length).toBe(1);
			expect((handleChange.mock.results[0]!.value.event as MouseEvent).shiftKey).toBe(true);
		});

		describe("when it cancels", () => {
			it("leaves the radio and the field as they were after a press", async () => {
				const screen = await render(RadioGroupInField, {
					group: { onValueChange: cancel },
					radios: [radio("a", "item")],
				});
				const group = screen.getByRole("radiogroup");
				const item = screen.getByTestId("item");

				await userEvent.click(item);

				await expect.element(item).toHaveAttribute("aria-checked", "false");
				expect(inputs()[0]!.checked).toBe(false);
				await expect.element(group).not.toHaveAttribute("data-touched");
				await expect.element(group).not.toHaveAttribute("data-dirty");
				await expect.element(group).not.toHaveAttribute("data-filled");
			});

			it("leaves the radio and the field as they were after a click on the hidden input", async () => {
				const screen = await render(RadioGroupInField, {
					group: { onValueChange: cancel },
					radios: [radio("a", "item")],
				});
				const group = screen.getByRole("radiogroup");
				const item = screen.getByTestId("item");
				const input = inputs()[0]!;

				// A real pointer can't reach the visually hidden input: a label or a script clicks it.
				input.click();

				await expect.element(item).toHaveAttribute("aria-checked", "false");
				expect(input.checked).toBe(false);
				await expect.element(group).not.toHaveAttribute("data-touched");
				await expect.element(group).not.toHaveAttribute("data-dirty");
				await expect.element(group).not.toHaveAttribute("data-filled");
			});

			it("leaves the radios and the field as they were after an arrow key moves focus", async () => {
				const screen = await render(RadioGroupInField, {
					group: { onValueChange: cancel },
					radios: [radio("a", "a"), radio("b", "b")],
				});
				const group = screen.getByRole("radiogroup");
				const a = screen.getByTestId("a");
				const b = screen.getByTestId("b");

				(a.element() as HTMLElement).focus();
				await userEvent.keyboard("{ArrowDown}");

				await expect.element(b).toHaveFocus();
				await expect.element(a).toHaveAttribute("aria-checked", "false");
				await expect.element(b).toHaveAttribute("aria-checked", "false");
				expect(inputs()[0]!.checked).toBe(false);
				expect(inputs()[1]!.checked).toBe(false);
				await expect.element(group).not.toHaveAttribute("data-touched");
				await expect.element(group).not.toHaveAttribute("data-dirty");
				await expect.element(group).not.toHaveAttribute("data-filled");
			});
		});
	});

	it("checks a radio whose hidden input a script clicks", async () => {
		const screen = await render(RadioGroupDemo, {
			group: { "data-testid": "root" },
			radios: [radio("", "item")],
		});

		// A real pointer can't reach the visually hidden input: a label or a script clicks it.
		screen.getByTestId("root").element().querySelector<HTMLInputElement>("input")!.click();

		await expect.element(screen.getByTestId("item")).toHaveAttribute("aria-checked", "true");
	});

	describe("disabled", () => {
		it("sets aria-disabled on the group and its radios, and disables their inputs", async () => {
			const screen = await render(RadioGroupDemo, {
				group: { disabled: true },
				radios: [radio("a")],
			});

			await expect.element(screen.getByRole("radiogroup")).toHaveAttribute("aria-disabled", "true");
			await expect.element(screen.getByRole("radio")).toHaveAttribute("aria-disabled", "true");
			await expect.element(screen.getByRole("radio")).toHaveAttribute("data-disabled");
			expect(inputs()[0]).toHaveAttribute("disabled");
		});

		it("has no aria-disabled when disabled is not set", async () => {
			const screen = await render(RadioGroup, {});
			await expect.element(screen.getByRole("radiogroup")).not.toHaveAttribute("aria-disabled");
		});

		it("leaves a radio unchecked when it is pressed", async () => {
			const screen = await render(RadioGroupDemo, {
				group: { disabled: true },
				radios: [radio("", "item")],
			});
			const item = screen.getByTestId("item");
			await expect.element(item).toHaveAttribute("aria-checked", "false");

			// `force`: the pointer presses an aria-disabled element, which it otherwise waits on.
			await userEvent.click(item, { force: true });

			await expect.element(item).toHaveAttribute("aria-checked", "false");
		});
	});

	describe("readOnly", () => {
		it("sets aria-readonly", async () => {
			const screen = await render(RadioGroup, { readOnly: true });
			await expect.element(screen.getByRole("radiogroup")).toHaveAttribute("aria-readonly", "true");
		});

		it("has no aria-readonly when readOnly is not set", async () => {
			const screen = await render(RadioGroup, {});
			await expect.element(screen.getByRole("radiogroup")).not.toHaveAttribute("aria-readonly");
		});

		it("leaves a radio unchecked when it is pressed", async () => {
			const screen = await render(RadioGroupDemo, {
				group: { readOnly: true },
				radios: [radio("", "item")],
			});
			const item = screen.getByTestId("item");
			await expect.element(item).toHaveAttribute("aria-checked", "false");

			await userEvent.click(item);

			await expect.element(item).toHaveAttribute("aria-checked", "false");
		});
	});

	it("puts its state attributes on the group, its radios and their indicators", async () => {
		const screen = await render(RadioGroupDemo, {
			group: { defaultValue: "1", disabled: true, readOnly: true, required: true },
			radios: [{ ...radio("1", "item"), indicator: { "data-testid": "indicator" } }],
		});
		const root = screen.getByRole("radiogroup");
		const item = screen.getByTestId("item");
		const indicator = screen.getByTestId("indicator");

		await expect.element(root).toHaveAttribute("data-disabled", "");
		await expect.element(root).toHaveAttribute("data-readonly", "");
		await expect.element(root).toHaveAttribute("data-required", "");

		await expect.element(item).toHaveAttribute("data-checked", "");
		await expect.element(item).toHaveAttribute("data-disabled", "");
		await expect.element(item).toHaveAttribute("data-readonly", "");
		await expect.element(item).toHaveAttribute("data-required", "");

		await expect.element(indicator).toHaveAttribute("data-checked", "");
		await expect.element(indicator).toHaveAttribute("data-disabled", "");
		await expect.element(indicator).toHaveAttribute("data-readonly", "");
		await expect.element(indicator).toHaveAttribute("data-required", "");
	});

	it("moves data-checked and data-unchecked between the radios and indicators it presses", async () => {
		const screen = await render(RadioGroupDemo, {
			radios: [
				{ ...radio("a", "a"), indicator: { keepMounted: true, "data-testid": "indicator-a" } },
				{ ...radio("b", "b"), indicator: { keepMounted: true, "data-testid": "indicator-b" } },
			],
		});
		const a = screen.getByTestId("a");
		const b = screen.getByTestId("b");
		const indicatorA = screen.getByTestId("indicator-a");
		const indicatorB = screen.getByTestId("indicator-b");

		await expect.element(a).toHaveAttribute("data-unchecked", "");
		await expect.element(indicatorA).toHaveAttribute("data-unchecked", "");
		await expect.element(b).toHaveAttribute("data-unchecked", "");
		await expect.element(indicatorB).toHaveAttribute("data-unchecked", "");

		await userEvent.click(a);

		await expect.element(a).toHaveAttribute("data-checked", "");
		await expect.element(indicatorA).toHaveAttribute("data-checked", "");
		await expect.element(b).toHaveAttribute("data-unchecked", "");
		await expect.element(indicatorB).toHaveAttribute("data-unchecked", "");

		await userEvent.click(b);

		await expect.element(a).toHaveAttribute("data-unchecked", "");
		await expect.element(indicatorA).toHaveAttribute("data-unchecked", "");
		await expect.element(b).toHaveAttribute("data-checked", "");
		await expect.element(indicatorB).toHaveAttribute("data-checked", "");

		await userEvent.click(a);

		await expect.element(a).toHaveAttribute("data-checked", "");
		await expect.element(indicatorA).toHaveAttribute("data-checked", "");
		await expect.element(b).toHaveAttribute("data-unchecked", "");
		await expect.element(indicatorB).toHaveAttribute("data-unchecked", "");
	});

	describe("with native labels", () => {
		it("chooses the radio a wrapping label holds when the label is pressed", async () => {
			const changeSpy = vi.fn((newValue: unknown) => newValue);
			const screen = await render(RadioGroupDemo, {
				group: { onValueChange: changeSpy },
				radios: [
					{ ...radio("apple"), label: "native-wrapping", labelText: "Apple" },
					{ ...radio("banana"), label: "native-wrapping", labelText: "Banana" },
				],
			});
			const labels = screen.getByTestId("label");

			await userEvent.click(labels.nth(0));
			expect(changeSpy.mock.calls.length).toBe(1);
			expect(changeSpy.mock.results.at(-1)?.value).toBe("apple");

			await userEvent.click(labels.nth(1));
			expect(changeSpy.mock.calls.length).toBe(2);
			expect(changeSpy.mock.results.at(-1)?.value).toBe("banana");
		});

		it("chooses the radio a label points at with for when the label is pressed", async () => {
			const changeSpy = vi.fn((newValue: unknown) => newValue);
			const screen = await render(RadioGroupDemo, {
				group: { onValueChange: changeSpy },
				radios: [
					{
						...radio("apple", undefined, { id: "RadioA" }),
						label: "native-for",
						labelFor: "RadioA",
						labelText: "Apple",
					},
					{
						...radio("banana", undefined, { id: "RadioB" }),
						label: "native-for",
						labelFor: "RadioB",
						labelText: "Banana",
					},
				],
			});
			const labels = screen.getByTestId("label");

			await userEvent.click(labels.nth(0));
			expect(changeSpy.mock.calls.length).toBe(1);
			expect(changeSpy.mock.results.at(-1)?.value).toBe("apple");

			await userEvent.click(labels.nth(1));
			expect(changeSpy.mock.calls.length).toBe(2);
			expect(changeSpy.mock.results.at(-1)?.value).toBe("banana");
		});
	});

	describe("with object values", () => {
		it("checks the radio of an uncontrolled object default", async () => {
			const screen = await render(RadioGroupObjectValues, { initial: 0 });

			await expect.element(screen.getByTestId("a")).toHaveAttribute("aria-checked", "true");
			await expect.element(screen.getByTestId("b")).toHaveAttribute("aria-checked", "false");
		});

		it("checks the pressed radio and hands onValueChange its very object", async () => {
			const onValueChange = vi.fn();
			const screen = await render(RadioGroupObjectValues, { onValueChange });

			await userEvent.click(screen.getByTestId("b"));

			await expect.element(screen.getByTestId("b")).toHaveAttribute("aria-checked", "true");
			expect(onValueChange).toHaveBeenCalledTimes(1);
			expect(onValueChange.mock.calls[0]![0]).toBe(OPTIONS[1]);
			await expect.element(screen.getByTestId("a")).toHaveAttribute("aria-checked", "false");
		});

		it("checks the pressed radio when the value is bound to a user $state", async () => {
			const screen = await render(RadioGroupObjectValues, { bound: true });

			await userEvent.click(screen.getByTestId("b"));

			await expect.element(screen.getByTestId("b")).toHaveAttribute("aria-checked", "true");
			expect(screen.component.getValue()).toEqual(OPTIONS[1]);

			await userEvent.click(screen.getByTestId("a"));

			await expect.element(screen.getByTestId("a")).toHaveAttribute("aria-checked", "true");
			await expect.element(screen.getByTestId("b")).toHaveAttribute("aria-checked", "false");
		});
	});
});
