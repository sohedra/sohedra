// Combobox.Empty: renders when there are no filtered items; does not render when there are items;
// renders when the search query matches no items; does not render when the search query matches an
// item; removes the initial text mutation after the reset delay; updates the live region…

import { beforeEach, describe, expect, it } from "vitest";
import { render } from "vitest-browser-svelte";
import { page } from "vitest/browser";

import { rest, useFakeTime } from "../../kit/kit-time.js";
import ComboboxLiveRegion from "./fixtures/combobox-live-region.svelte";
import ComboboxTree from "./fixtures/combobox-tree.svelte";

const INITIAL_LIVE_REGION_TEXT_MUTATION_RESET_DELAY = 200;

describe("Combobox.Empty", () => {
	beforeEach(() => {
		globalThis.SOHEDRA_ANIMATIONS_DISABLED = true;
	});

	it("renders when there are no filtered items", async () => {
		await render(ComboboxTree, { items: [], withEmpty: true, rootProps: { defaultOpen: true } });

		expect(page.getByTestId("empty").element()).toMatchTextContent("No results");
		expect(page.getByTestId("empty").element()).toHaveAttribute("role", "status");
	});

	it("does not render when there are items", async () => {
		await render(ComboboxTree, { items: ["a"], withEmpty: true, rootProps: { defaultOpen: true } });

		expect(page.getByText(/No results/).query()).toBe(null);
	});

	it("renders when the search query matches no items", async () => {
		await render(ComboboxTree, {
			items: ["a", "b", "c"],
			withEmpty: true,
			rootProps: { defaultInputValue: "d", defaultOpen: true },
		});

		expect(page.getByTestId("empty").element()).toMatchTextContent("No results");
	});

	it("does not render when the search query matches an item", async () => {
		await render(ComboboxTree, {
			items: ["a", "b", "c"],
			withEmpty: true,
			rootProps: { defaultInputValue: "c", defaultOpen: true },
		});

		expect(page.getByText(/No results/).query()).toBe(null);
	});

	describe("a11y", () => {
		useFakeTime();

		const empty = { part: "empty", text: "No results", rootProps: { defaultOpen: true } } as const;

		it("removes the initial text mutation after the reset delay", async () => {
			await render(ComboboxLiveRegion, { ...empty, items: [] });

			expect(page.getByRole("status").element()).toBe(page.getByTestId("empty").element());
			expect(page.getByTestId("empty").element().textContent).toBe("No results⁠");

			await rest(INITIAL_LIVE_REGION_TEXT_MUTATION_RESET_DELAY);

			expect(page.getByTestId("empty").element().textContent).toBe("No results");
		});

		it("updates the live region immediately when the empty content appears after mount", async () => {
			const view = await render(ComboboxLiveRegion, { ...empty, items: ["a"] });

			expect(page.getByTestId("empty").element()).toHaveTextContent("");
			expect(page.getByRole("status").element()).toBe(page.getByTestId("empty").element());

			await view.rerender({ items: [] });

			expect(page.getByTestId("empty").element()).toHaveTextContent("No results");
		});

		it("preserves a custom render prop on the visible element", async () => {
			await render(ComboboxLiveRegion, { ...empty, items: [], custom: true });

			expect(page.getByTestId("custom-empty").element().tagName).toBe("P");
			expect(page.getByRole("status").element()).toBe(page.getByTestId("custom-empty").element());
			expect(page.getByTestId("custom-empty").element().textContent).toBe("No results⁠");

			await rest(INITIAL_LIVE_REGION_TEXT_MUTATION_RESET_DELAY);

			expect(page.getByTestId("custom-empty").element().textContent).toBe("No results");
		});
	});
});
