// Select.Empty: the error outside a filterable select, and the polite live region it renders only
// while no option matches, its message kept in step with the query.

import { describe, expect, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import { page, userEvent } from "vitest/browser";

import { Select } from "#lib/components/select/index.js";

import SelectFilterPartUnwrapped from "./fixtures/select-filter-part-unwrapped.svelte";
import SelectFilterable from "./fixtures/select-filterable.svelte";

const input = () => page.getByRole("searchbox", { name: "Filter countries" });
const status = () => page.getByRole("status");

describe("Select.Empty", () => {
	it.each([
		{ where: "outside a FilterProvider", renderPart: () => render(Select.Empty) },
		{
			where: "in a select without a FilterProvider",
			renderPart: () => render(SelectFilterPartUnwrapped, { part: "Empty" }),
		},
	])("throws a descriptive error $where", async ({ renderPart }) => {
		const errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});

		try {
			await expect(renderPart()).rejects.toThrow(
				"Sohedra: <Select.Empty> must be placed in a select wrapped in <Select.FilterProvider>.",
			);
		} finally {
			errorSpy.mockRestore();
		}
	});

	it("is a polite, atomic live region that renders its message only while nothing matches", async () => {
		await render(SelectFilterable, { rootProps: { defaultOpen: true } });
		await expect.element(input()).toHaveFocus();
		await expect.element(page.getByRole("option", { name: "France" })).toBeInTheDocument();

		expect(status().query()).toBe(null);

		await userEvent.keyboard("zz");

		await expect.element(status()).toHaveTextContent("No matches");
		await expect.element(status()).toHaveAttribute("aria-live", "polite");
		await expect.element(status()).toHaveAttribute("aria-atomic", "true");
	});

	it("keeps the live region in step with a message that follows the query", async () => {
		const screen = await render(SelectFilterable, {
			rootProps: { defaultOpen: true },
			query: "zz",
			empty: "No matches for zz",
		});
		await expect.element(status()).toHaveTextContent("No matches for zz");

		await screen.rerender({
			rootProps: { defaultOpen: true },
			query: "zzq",
			empty: "No matches for zzq",
		});

		await expect.element(status()).toHaveTextContent("No matches for zzq");
	});
});
