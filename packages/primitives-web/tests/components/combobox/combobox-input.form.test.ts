// Combobox.Input (form): keeps showing the default value; shows the default value

import { describe, expect, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import { page, userEvent } from "vitest/browser";

import ComboboxFrame from "./fixtures/combobox-frame.svelte";

const FRUITS = ["Apple", "Banana", "Cherry"];

describe("<Combobox.Input /> in a form reset", () => {
	it("keeps showing the default value's label after a reset with nothing changed", async () => {
		await render(ComboboxFrame, {
			form: {},
			tree: { items: FRUITS, rootProps: { defaultValue: "Apple", name: "fruit" } },
		});
		const input = page.getByTestId("input").element() as HTMLInputElement;
		expect(input).toHaveValue("Apple");
		(page.getByTestId("form").element() as HTMLFormElement).reset();
		await vi.waitFor(() => expect(input).toHaveValue("Apple"));
		await new Promise((resolve) => requestAnimationFrame(resolve));
		expect(input).toHaveValue("Apple");
	});

	it("shows the default value's label after a reset that restores it", async () => {
		const onValueChange = vi.fn();
		await render(ComboboxFrame, {
			form: {},
			tree: { items: FRUITS, rootProps: { defaultValue: "Apple", name: "fruit", onValueChange } },
		});
		const input = page.getByTestId("input").element() as HTMLInputElement;
		await userEvent.click(input);
		await userEvent.click(
			await vi.waitFor(() => page.getByRole("option", { name: "Banana" }).element()),
		);
		await vi.waitFor(() => expect(input).toHaveValue("Banana"));
		onValueChange.mockClear();
		(page.getByTestId("form").element() as HTMLFormElement).reset();
		await vi.waitFor(() => expect(input).toHaveValue("Apple"));
		await new Promise((resolve) => requestAnimationFrame(resolve));
		expect(input).toHaveValue("Apple");
		expect(onValueChange).not.toHaveBeenCalled();
	});
});
