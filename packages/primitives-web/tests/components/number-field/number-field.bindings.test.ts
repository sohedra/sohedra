// NumberField's `bind:value`: what it writes back (defaultValue, typing, steps, clearing, a native
// form reset), and what it takes from the app, whose empty values follow a native `bind:value`,
// also right after a step.
import { describe, expect, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import { userEvent } from "vitest/browser";

import NumberFieldDemo from "./fixtures/number-field-demo.svelte";

/** Renders the demo and returns its input. */
async function setup(props: Record<string, unknown> = {}) {
	const screen = await render(NumberFieldDemo, props);
	return { screen, input: screen.getByRole("textbox") };
}

describe("NumberField.Root", () => {
	describe("bind:value", () => {
		it("writes defaultValue into an unset binding, and nothing without one", async () => {
			const first = await render(NumberFieldDemo, { defaultValue: 4 });
			expect(first.component.getValue()).toBe(4);
			await first.unmount();

			const second = await render(NumberFieldDemo, {});
			expect(second.component.getValue()).toBe(undefined);
			await expect.element(second.getByRole("textbox")).toHaveValue("");
		});

		it("writes typed values, steps and clearing back", async () => {
			const screen = await render(NumberFieldDemo, { value: 1 });
			const input = screen.getByRole("textbox");

			await userEvent.fill(input, "12");
			expect(screen.component.getValue()).toBe(12);

			await userEvent.click(screen.getByRole("button", { name: "Increase" }));
			expect(screen.component.getValue()).toBe(13);

			await userEvent.fill(input, "");
			expect(screen.component.getValue()).toBe(null);
		});

		it("clears when the app sets null or undefined after giving a value", async () => {
			const screen = await render(NumberFieldDemo, { value: 1 });
			const input = screen.getByRole("textbox");

			await screen.rerender({ value: 42 });
			await expect.element(input).toHaveValue("42");

			await screen.rerender({ value: null });
			await expect.element(input).toHaveValue("");
			expect(screen.component.getValue()).toBe(null);

			await screen.rerender({ value: 42 });
			await expect.element(input).toHaveValue("42");

			await screen.rerender({ value: undefined });
			await expect.element(input).toHaveValue("");
		});

		it("follows a value changed from outside while the user isn't typing", async () => {
			const screen = await render(NumberFieldDemo, { value: 1 });
			const input = screen.getByRole("textbox");

			await screen.rerender({ value: 3 });
			await expect.element(input).toHaveValue("3");
		});

		it("writes the value a native form reset restores", async () => {
			const screen = await render(NumberFieldDemo, { defaultValue: 2 });
			const input = screen.getByRole("textbox");
			const form = document.createElement("form");
			screen.container.appendChild(form);
			form.appendChild(screen.container.querySelector<HTMLInputElement>('input[type="number"]')!);
			expect(screen.component.getValue()).toBe(2);

			await userEvent.click(screen.getByRole("button", { name: "Increase" }));
			expect(screen.component.getValue()).toBe(3);

			form.reset();

			await expect.poll(() => screen.component.getValue()).toBe(2);
			await expect.element(input).toHaveValue("2");
		});

		it("shows a value set from outside after an increment", async () => {
			const onValueChange = vi.fn();
			const { screen, input } = await setup({ value: 0, onValueChange, external: 1.23456 });

			await expect.element(input).toHaveValue("0");

			await userEvent.click(screen.getByRole("button", { name: "Increase" }));

			await expect.element(input).toHaveValue("1");
			expect(onValueChange.mock.calls.length).toBe(1);

			await userEvent.click(screen.getByRole("button", { name: "external" }));

			await expect.element(input).toHaveValue((1.23456).toLocaleString());
		});

		it("shows a value set from outside after a decrement", async () => {
			const onValueChange = vi.fn();
			const { screen, input } = await setup({ value: 5, onValueChange, external: 2.98765 });

			await expect.element(input).toHaveValue("5");

			await userEvent.click(screen.getByRole("button", { name: "Decrease" }));

			await expect.element(input).toHaveValue("4");
			expect(onValueChange.mock.calls.length).toBe(1);

			await userEvent.click(screen.getByRole("button", { name: "external" }));

			await expect.element(input).toHaveValue((2.98765).toLocaleString());
		});
	});
});
