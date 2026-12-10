// Select.Clear: the error outside a filterable select, the button that shows only while the query
// has text and stays out of the tab order and the accessibility tree, its press that empties the
// query and refocuses the input, and the disabled button, native or not.

import { REASONS } from "@sohedra/primitives-core/foundation/kernel";
import { describe, expect, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import { page, userEvent } from "vitest/browser";

import { Select } from "#lib/components/select/index.js";

import SelectFilterPartUnwrapped from "./fixtures/select-filter-part-unwrapped.svelte";
import SelectFilterable from "./fixtures/select-filterable.svelte";

const input = () => page.getByRole("searchbox", { name: "Filter countries" });
/** Select.Clear, found by its label: it's hidden from the accessibility tree. */
const clear = () => page.getByLabelText("Clear filter");

/** Renders the select open with the query `query`, and waits for the input. */
async function renderOpen(query: string, props: Record<string, unknown> = {}) {
	const onValueChange = vi.fn();
	await render(SelectFilterable, {
		rootProps: { defaultOpen: true },
		providerProps: { defaultValue: query, onValueChange },
		...props,
	});
	await expect.element(input()).toHaveFocus();
	return onValueChange;
}

describe("Select.Clear", () => {
	it.each([
		{ where: "outside a FilterProvider", renderPart: () => render(Select.Clear) },
		{
			where: "in a select without a FilterProvider",
			renderPart: () => render(SelectFilterPartUnwrapped, { part: "Clear" }),
		},
	])("throws a descriptive error $where", async ({ renderPart }) => {
		const errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});

		try {
			await expect(renderPart()).rejects.toThrow(
				"Sohedra: <Select.Clear> must be placed in a select wrapped in <Select.FilterProvider>.",
			);
		} finally {
			errorSpy.mockRestore();
		}
	});

	it("doesn't render while the query is empty", async () => {
		await renderOpen("");

		expect(clear().query()).toBe(null);
	});

	it("stays out of the tab order and the accessibility tree", async () => {
		await renderOpen("can");

		await expect.element(clear()).toHaveAttribute("tabindex", "-1");
		await expect.element(clear()).toHaveAttribute("aria-hidden", "true");
		await expect.element(clear()).toHaveAttribute("type", "button");
	});

	it("empties the query with clear-press and focuses the input when pressed", async () => {
		const onValueChange = await renderOpen("can");

		await userEvent.click(clear());

		await expect.element(input()).toHaveValue("");
		await expect.element(input()).toHaveFocus();
		await expect.element(clear()).not.toBeInTheDocument();
		expect(onValueChange).toHaveBeenLastCalledWith(
			"",
			expect.objectContaining({ reason: REASONS.clearPress }),
		);
	});

	it("does nothing while disabled", async () => {
		const onValueChange = await renderOpen("can", { clearProps: { disabled: true } });
		await expect.element(clear()).toBeDisabled();
		await expect.element(clear()).toHaveAttribute("data-disabled");

		await userEvent.click(clear(), { force: true });

		await expect.element(input()).toHaveValue("can");
		expect(onValueChange).not.toHaveBeenCalled();
	});

	it("ignores a press while disabled when it renders no native button", async () => {
		const onValueChange = await renderOpen("can", { clear: "div", clearProps: { disabled: true } });
		expect(clear().element().tagName).toBe("DIV");

		// The empty `<div>` has no size for a pointer to press, so the click is dispatched.
		(clear().element() as HTMLElement).click();

		await expect.element(input()).toHaveValue("can");
		expect(onValueChange).not.toHaveBeenCalled();
	});
});
