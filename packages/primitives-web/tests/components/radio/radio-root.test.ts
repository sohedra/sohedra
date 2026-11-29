// Radio.Root behaviour only a radio has: its state attributes, its value (null too), its id on a
// native button, aria-label over a label, an arrow key's selection, and a Field's focus outside a
// group. What every checked control shares runs in radio.conformance.test.ts.
import { describe, expect, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import { userEvent } from "vitest/browser";

import RadioGroupDemo, { type RadioSpec } from "../radio-group/fixtures/radio-group-demo.svelte";
import RadioInField from "./fixtures/radio-in-field.svelte";

/** A radio with `value`, test id `testid` and these props. */
function radio(value: unknown, testid?: string, props: Record<string, unknown> = {}): RadioSpec {
	return { props: { value, "data-testid": testid, ...props } };
}

describe("Radio.Root", () => {
	it("sets data-checked on the checked radio and data-unchecked on the others", async () => {
		const screen = await render(RadioGroupDemo, {
			group: { defaultValue: "checked" },
			radios: [radio("checked", "checked"), radio("unchecked", "unchecked")],
		});

		await expect.element(screen.getByTestId("checked")).toHaveAttribute("data-checked");
		await expect.element(screen.getByTestId("checked")).not.toHaveAttribute("data-unchecked");
		await expect.element(screen.getByTestId("unchecked")).toHaveAttribute("data-unchecked");
		await expect.element(screen.getByTestId("unchecked")).not.toHaveAttribute("data-checked");
	});

	it("keeps its value off its element", async () => {
		const screen = await render(RadioGroupDemo, { radios: [radio("test", "radio-root")] });

		await expect.element(screen.getByTestId("radio-root")).not.toHaveAttribute("value");
	});

	it("can have null as its value", async () => {
		const screen = await render(RadioGroupDemo, {
			radios: [radio(null, "radio-null"), radio("a", "radio-a")],
		});
		const radioNull = screen.getByTestId("radio-null");
		const radioA = screen.getByTestId("radio-a");

		await userEvent.click(radioNull);
		await expect.element(radioNull).toHaveAttribute("aria-checked", "true");
		await userEvent.click(radioA);
		await expect.element(radioNull).toHaveAttribute("aria-checked", "false");
	});

	// The checked-control suite asserts it with Switch's id.
	it("puts its id on the native button, not the hidden input, which a linked label presses", async () => {
		const screen = await render(RadioGroupDemo, {
			group: { defaultValue: "b" },
			radios: [
				{
					render: "button",
					label: "native-for",
					labelFor: "myRadio",
					labelText: "A",
					props: { value: "a", id: "myRadio", "data-testid": "a" },
				},
				radio("b", "b"),
			],
		});
		const radioA = screen.getByTestId("a");
		await expect.element(radioA).toHaveAttribute("id", "myRadio");

		const hiddenInput = radioA.element().nextElementSibling as HTMLInputElement | null;
		expect(hiddenInput?.tagName).toBe("INPUT");
		expect(hiddenInput).not.toHaveAttribute("id", "myRadio");

		await expect.element(radioA).toHaveAttribute("aria-checked", "false");
		await userEvent.click(screen.getByTestId("label"));
		await expect.element(radioA).toHaveAttribute("aria-checked", "true");
	});

	it("is named by aria-label over a wrapping label", async () => {
		const screen = await render(RadioGroupDemo, {
			radios: [
				{
					...radio("a", undefined, { "aria-label": "Apple" }),
					label: "native-wrapping",
					labelText: "Apple",
				},
			],
		});
		const element = screen.getByRole("radio");

		await expect.element(element).not.toHaveAttribute("aria-labelledby");
		await expect.element(element).toHaveAccessibleName("Apple");
	});

	it("sends its ancestors no click when an arrow key selects it", async () => {
		const handleParentClick = vi.fn();
		const screen = await render(RadioGroupDemo, {
			onParentClick: handleParentClick,
			group: { defaultValue: "a" },
			radios: [radio("a", "radio-a"), radio("b", "radio-b")],
		});

		await userEvent.click(screen.getByTestId("radio-a"));
		handleParentClick.mockClear();

		await userEvent.keyboard("{ArrowDown}");

		await expect.element(screen.getByTestId("radio-b")).toHaveAttribute("aria-checked", "true");
		expect(handleParentClick).toHaveBeenCalledTimes(0);
	});

	describe("outside a group, in a Field", () => {
		it("gives the field no focused state when focused while disabled", async () => {
			const screen = await render(RadioInField, { radio: { disabled: true } });
			const element = screen.getByTestId("radio");

			(element.element() as HTMLElement).focus();

			await expect.element(element).toHaveFocus();
			await expect.element(screen.getByTestId("field")).not.toHaveAttribute("data-focused");
		});

		it("gives the field its focused state when focused while read-only", async () => {
			const screen = await render(RadioInField, { radio: { readOnly: true } });

			(screen.getByTestId("radio").element() as HTMLElement).focus();

			await expect.element(screen.getByTestId("field")).toHaveAttribute("data-focused", "");
		});
	});
});
