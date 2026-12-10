// What only Svelte gives RadioGroup: `bind:value` (writes, defaults, an unset binding) and the
// hidden input `bind:inputRef` holds as radios are chosen, cleared, enabled and unmounted.
import { describe, expect, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import { page, userEvent } from "vitest/browser";

import RadioGroupDemo, { type RadioSpec } from "./fixtures/radio-group-demo.svelte";
import RadioGroupInForm from "./fixtures/radio-group-in-form.svelte";

/** A radio with `value`, test id `testid` and these props. */
function radio(value: unknown, testid?: string, props: Record<string, unknown> = {}): RadioSpec {
	return { props: { value, "data-testid": testid, ...props } };
}

/** The hidden radio inputs, in document order. */
const inputs = () => document.querySelectorAll<HTMLInputElement>('input[type="radio"]');

/** The hidden input beside the radio with test id `testid`. */
const inputOf = (testid: string) =>
	page.getByTestId(testid).element().nextElementSibling as HTMLInputElement;

describe("RadioGroup", () => {
	describe("bind:value", () => {
		it("writes the value of the radio pressed", async () => {
			const screen = await render(RadioGroupDemo, {
				binding: true,
				initial: "a",
				radios: [radio("a"), radio("b", "b")],
			});

			await userEvent.click(screen.getByTestId("b"));

			await expect.poll(() => screen.component.getValue()).toBe("b");
		});

		it("writes defaultValue to a bound undefined value", async () => {
			const screen = await render(RadioGroupDemo, {
				binding: true,
				group: { defaultValue: "a" },
				radios: [radio("a", "a")],
			});

			expect(screen.component.getValue()).toBe("a");
			await expect.element(screen.getByTestId("a")).toHaveAttribute("aria-checked", "true");
		});

		it("clears the selection when the bound value is set to undefined", async () => {
			const screen = await render(RadioGroupDemo, {
				binding: true,
				initial: "a",
				setters: { Clear: undefined },
				radios: [radio("a", "a")],
			});

			await userEvent.click(screen.getByText("Clear"));

			await expect.element(screen.getByTestId("a")).toHaveAttribute("aria-checked", "false");
		});
	});

	describe("bind:inputRef", () => {
		it("holds the checked radio's input, and the next one once it is pressed", async () => {
			const screen = await render(RadioGroupDemo, {
				inputRef: true,
				group: { defaultValue: "a" },
				radios: [radio("a", "radio-a"), radio("b", "radio-b")],
			});

			expect(screen.component.getInputRef()).toBe(inputOf("radio-a"));

			await userEvent.click(screen.getByTestId("radio-b"));

			await expect.poll(() => screen.component.getInputRef()).toBe(inputOf("radio-b"));
		});

		it("holds the checked input once the group has mounted", async () => {
			const screen = await render(RadioGroupDemo, {
				inputRef: true,
				group: { defaultValue: "a" },
				radios: [radio("a"), radio("b")],
			});

			expect(screen.component.getInputRef()?.value).toBe("a");
		});

		it("writes each input it holds through a function binding", async () => {
			const inputRefSpy = vi.fn();
			const screen = await render(RadioGroupDemo, {
				inputRef: true,
				onInputRef: inputRefSpy,
				group: { defaultValue: "a" },
				radios: [radio("a", "radio-a"), radio("b", "radio-b")],
			});
			const inputA = inputOf("radio-a");
			const inputB = inputOf("radio-b");

			await userEvent.click(screen.getByTestId("radio-b"));

			await expect.poll(() => inputRefSpy.mock.lastCall?.[0]).toBe(inputB);
			expect(inputRefSpy.mock.calls.some((args) => args[0] === inputA)).toBe(true);
			expect(inputRefSpy.mock.calls.some((args) => args[0] === inputB)).toBe(true);
		});

		it("follows a press, a cleared value and the radios unmounting", async () => {
			const screen = await render(RadioGroupDemo, {
				inputRef: true,
				binding: true,
				initial: "a",
				setters: { Clear: null },
				radios: [radio("a", "radio-a"), radio("b", "radio-b")],
			});
			const inputA = inputOf("radio-a");
			const inputB = inputOf("radio-b");
			expect(screen.component.getInputRef()).toBe(inputA);

			await userEvent.click(screen.getByTestId("radio-b"));
			await expect.poll(() => screen.component.getInputRef()).toBe(inputB);

			await userEvent.click(screen.getByText("Clear"));
			await expect.poll(() => screen.component.getInputRef()).toBe(inputA);

			await screen.rerender({ radios: [] });
			expect(screen.component.getInputRef()).toBe(null);
		});

		it("lets go of a radio's input enabled after mount once it unmounts", async () => {
			const screen = await render(RadioGroupDemo, {
				inputRef: true,
				radios: [radio("a", "a", { disabled: true })],
			});
			expect(screen.component.getInputRef()).toBe(null);

			await screen.rerender({ radios: [radio("a", "a")] });
			expect(screen.component.getInputRef()).toHaveAttribute("value", "a");

			await screen.rerender({ radios: [] });
			expect(screen.component.getInputRef()).toBe(null);
		});

		it("skips the inputs of disabled radios", async () => {
			const screen = await render(RadioGroupDemo, {
				inputRef: true,
				radios: [radio("a", "radio-a", { disabled: true }), radio("b", "radio-b")],
			});

			expect(screen.component.getInputRef()).toBe(inputOf("radio-b"));
		});

		it("holds the first radio's input when each radio is a native button in a label", async () => {
			const screen = await render(RadioGroupDemo, {
				inputRef: true,
				radios: [
					{ render: "label-button", labelText: "Label A", props: { value: "a" } },
					{ render: "label-button", labelText: "Label B", props: { value: "b" } },
				],
			});

			expect(inputs().length).toBe(2);
			expect(screen.component.getInputRef()).toBe(inputs()[0]);
		});

		it("holds the first radio's input once the value is cleared", async () => {
			const screen = await render(RadioGroupDemo, {
				inputRef: true,
				binding: true,
				initial: "a",
				setters: { Clear: null },
				radios: [radio("a", "radio-a"), radio("b", "radio-b")],
			});
			const inputA = inputOf("radio-a");
			expect(screen.component.getInputRef()).toBe(inputA);

			await userEvent.click(screen.getByText("Clear"));

			expect(screen.component.getInputRef()).toBe(inputA);
		});

		it("lets go of its input once its radio unmounts", async () => {
			const screen = await render(RadioGroupDemo, {
				inputRef: true,
				radios: [
					{ key: "a", ...radio("a", "radio-a") },
					{ key: "b", ...radio("b", "radio-b") },
				],
			});

			expect(screen.component.getInputRef()).toBe(inputOf("radio-a"));

			await screen.rerender({ radios: [{ key: "b", ...radio("b", "radio-b") }] });

			expect(screen.component.getInputRef()).toBe(null);
		});

		it("lets go of the input of a radio pressed after mount once it unmounts", async () => {
			const screen = await render(RadioGroupDemo, {
				inputRef: true,
				radios: [
					{ key: "a", ...radio("a", "radio-a") },
					{ key: "b", ...radio("b", "radio-b") },
				],
			});

			expect(screen.component.getInputRef()).toBe(inputOf("radio-a"));

			await userEvent.click(screen.getByTestId("radio-b"));
			await expect.poll(() => screen.component.getInputRef()).toBe(inputOf("radio-b"));

			await screen.rerender({ radios: [{ key: "a", ...radio("a", "radio-a") }] });
			expect(screen.component.getInputRef()).toBe(null);
		});

		it("holds the input once a native fieldset around the group is enabled", async () => {
			const screen = await render(RadioGroupInForm, {
				inputRef: true,
				nativeFieldset: { disabled: true },
				radios: [radio("a", "radio-a")],
			});
			const input = inputOf("radio-a");

			await screen.rerender({ nativeFieldset: { disabled: false } });

			expect(screen.component.getInputRef()).toBe(input);
		});
	});
});
