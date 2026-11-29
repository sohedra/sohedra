// Select's hidden input as a form sees it: a user's change reaches it as a native field's does
// (bubbling `input` then `change`, once), a value the app sets or a canceled change fires nothing,
// and a text set on it from outside selects the item it names, or is set back when refused.
import { describe, expect, it } from "vitest";
import { render } from "vitest-browser-svelte";
import { page, userEvent } from "vitest/browser";

import { dispatch } from "../../kit/kit-events.js";
import SelectDemo from "./fixtures/select-demo.svelte";

function hiddenInput(): HTMLInputElement {
	return page.getByTestId("form").element().querySelector("input[name=fruit]") as HTMLInputElement;
}

function recordEvents(input: HTMLInputElement): string[] {
	const events: string[] = [];
	const form = input.form as HTMLFormElement;
	form.addEventListener("input", (event) => event.target === input && events.push("input"));
	form.addEventListener("change", (event) => event.target === input && events.push("change"));
	return events;
}

describe("Select.Root", () => {
	describe("the hidden input", () => {
		it("fires a bubbling input then change, once, when the user chooses an item", async () => {
			await render(SelectDemo, { form: true, rootProps: { name: "fruit" } });
			const events = recordEvents(hiddenInput());

			await userEvent.click(page.getByRole("combobox"));
			await userEvent.click(page.getByRole("option", { name: "Banana" }));

			await expect.element(page.getByRole("combobox")).toHaveTextContent("banana");
			expect(hiddenInput().value).toBe("banana");
			expect(events).toEqual(["input", "change"]);
		});

		it("fires nothing for a value the app sets", async () => {
			const screen = await render(SelectDemo, { form: true, rootProps: { name: "fruit" } });
			const events = recordEvents(hiddenInput());

			await screen.rerender({ value: "cherry" });

			await expect.poll(() => hiddenInput().value).toBe("cherry");
			expect(events).toEqual([]);
		});

		it("fires nothing for a change the app cancels", async () => {
			await render(SelectDemo, {
				form: true,
				rootProps: { name: "fruit", onValueChange: (_value, details) => details.cancel() },
			});
			const events = recordEvents(hiddenInput());

			await userEvent.click(page.getByRole("combobox"));
			await userEvent.click(page.getByRole("option", { name: "Banana" }));

			await expect.element(page.getByRole("listbox")).not.toBeInTheDocument();
			expect(hiddenInput().value).toBe("");
			expect(events).toEqual([]);
		});

		it("selects the item a text set from outside names", async () => {
			await render(SelectDemo, { form: true, rootProps: { name: "fruit" } });
			const input = hiddenInput();

			// A script or an autofill sets the value and announces it: no user input reaches it.
			input.value = "cherry";
			dispatch(input, "change");

			await expect.element(page.getByRole("combobox")).toHaveTextContent("cherry");
			expect(input.value).toBe("cherry");
		});

		it("sets back a text set from outside on a disabled select", async () => {
			await render(SelectDemo, {
				form: true,
				value: "apple",
				rootProps: { name: "fruit", disabled: true },
			});
			const input = hiddenInput();

			// A script sets the value and announces it: no user input reaches a disabled select.
			input.value = "cherry";
			dispatch(input, "change");

			expect(input.value).toBe("apple");
			await expect.element(page.getByRole("combobox")).toHaveTextContent("apple");
		});
	});
});
