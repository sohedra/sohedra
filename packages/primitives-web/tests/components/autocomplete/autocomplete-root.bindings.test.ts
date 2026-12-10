// Autocomplete.Root (bindings): writes the typed text and an item press, and shows the owner; drops
// a keyboard completion when the owner sets the value; completes the input when the root keeps the
// value; doesn; replaces a keyboard completion when the owner sets the value (the test); drops an…

import { describe, expect, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import { page, userEvent } from "vitest/browser";

import { dispatch } from "../../kit/kit-events.js";
import AutocompleteBoundAutocomplete from "./fixtures/autocomplete-bound-autocomplete.svelte";

describe("<Autocomplete.Root /> (Sohedra)", () => {
	describe("bind:value", () => {
		it("writes the typed text and an item press, and shows the owner's value", async () => {
			await render(AutocompleteBoundAutocomplete, {});
			const input = page.getByTestId("input").element() as HTMLInputElement;

			await userEvent.type(input, "an");
			expect(page.getByTestId("value").element()).toHaveTextContent("an");

			await userEvent.click(
				await vi.waitFor(() => page.getByRole("option", { name: "Ankara" }).element()),
			);
			expect(input).toHaveValue("Ankara");
			expect(page.getByTestId("value").element()).toHaveTextContent("Ankara");

			dispatch(page.getByTestId("set").element(), "click");
			expect(input).toHaveValue("Be");
		});

		it("drops a keyboard completion when the owner sets the value", async () => {
			await render(AutocompleteBoundAutocomplete, { rootProps: { mode: "both" } });
			const input = page.getByTestId("input").element() as HTMLInputElement;

			await userEvent.type(input, "b");
			await userEvent.keyboard("{ArrowDown}");
			expect(input).toHaveValue("Berlin");
			expect(page.getByTestId("value").element()).toHaveTextContent("b");

			dispatch(page.getByTestId("set").element(), "click");
			expect(input).toHaveValue("Be");
		});
	});

	describe("an automatic highlight while typing in both mode", () => {
		it("completes the input when the root keeps the value", async () => {
			await render(AutocompleteBoundAutocomplete, {
				bound: false,
				rootProps: { mode: "both", autoHighlight: true },
			});
			const input = page.getByTestId("input").element() as HTMLInputElement;

			await userEvent.type(input, "a");
			await vi.waitFor(() => expect(input).toHaveValue("Amsterdam"));
		});

		it("doesn't complete the input when the value is bound", async () => {
			await render(AutocompleteBoundAutocomplete, {
				rootProps: { mode: "both", autoHighlight: true },
			});
			const input = page.getByTestId("input").element() as HTMLInputElement;

			await userEvent.type(input, "a");
			expect(page.getByRole("option", { name: "Amsterdam" }).element()).toHaveAttribute(
				"data-highlighted",
			);
			expect(input).toHaveValue("a");

			// A keyboard highlight in a later update still completes it.
			await userEvent.keyboard("{ArrowDown}");
			expect(input).toHaveValue("Ankara");
		});
	});

	// The `isControlled` is `value !== undefined` on every render:
	// an owner whose state starts `undefined` holds the value from its first write on.
	describe("an owner's value that starts undefined", () => {
		it("replaces a keyboard completion when the owner sets the value (the test)", async () => {
			await render(AutocompleteBoundAutocomplete, {
				callback: true,
				unset: true,
				rootProps: { mode: "both" },
			});
			const input = page.getByTestId("input").element() as HTMLInputElement;

			await userEvent.type(input, "a");
			await userEvent.keyboard("{ArrowDown}");
			expect(input).toHaveValue("Amsterdam");

			dispatch(page.getByTestId("set").element(), "click");
			expect(input).toHaveValue("Be");
		});

		it("drops an automatic completion once the owner writes the value", async () => {
			await render(AutocompleteBoundAutocomplete, {
				callback: true,
				unset: true,
				rootProps: { mode: "both", autoHighlight: true },
			});
			const input = page.getByTestId("input").element() as HTMLInputElement;

			await userEvent.type(input, "a");
			expect(page.getByRole("option", { name: "Amsterdam" }).element()).toHaveAttribute(
				"data-highlighted",
			);
			expect(input).toHaveValue("a");
		});

		it("replaces a keyboard completion when a bound owner sets the value", async () => {
			await render(AutocompleteBoundAutocomplete, {
				unset: true,
				rootProps: { mode: "both" },
			});
			const input = page.getByTestId("input").element() as HTMLInputElement;

			await userEvent.type(input, "b");
			await userEvent.keyboard("{ArrowDown}");
			expect(input).toHaveValue("Berlin");
			expect(page.getByTestId("value").element()).toHaveTextContent("b");

			dispatch(page.getByTestId("set").element(), "click");
			expect(input).toHaveValue("Be");
		});

		it("keeps a bound value that only the root writes uncontrolled", async () => {
			// A binding the owner never writes can't be told from the root's own value: it completes as
			// an uncontrolled root does.
			await render(AutocompleteBoundAutocomplete, {
				unset: true,
				rootProps: { mode: "both", autoHighlight: true },
			});
			const input = page.getByTestId("input").element() as HTMLInputElement;

			await userEvent.type(input, "a");
			await vi.waitFor(() => expect(input).toHaveValue("Amsterdam"));
			expect(page.getByTestId("value").element()).toHaveTextContent("a");
		});
	});
});
