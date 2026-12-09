// Combobox (bindings): useComboboxRootContext throws when its provider is missing;
// useComboboxFloatingContext throws when its provider is missing; useComboboxDerivedItemsContext
// throws when its provider is missing; throws a descriptive error when used outside…

import { describe, expect, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";

import { Combobox } from "#lib/components/combobox/index.js";

import ComboboxMissingContext from "./fixtures/combobox-missing-context.svelte";

async function expectRenderToThrow(rendering: () => Promise<unknown>, message: string) {
	const errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});
	try {
		await expect(rendering()).rejects.toThrow(message);
	} finally {
		errorSpy.mockRestore();
	}
}

describe("ComboboxRootContext", () => {
	it("useComboboxRootContext throws when its provider is missing", async () => {
		await expectRenderToThrow(
			() => render(Combobox.Input as never),
			"Sohedra: <Combobox.Input> must be placed within <Combobox.Root>.",
		);
	});

	// One root context: the floating root is the root store itself, so no separate context can be
	// missing.
	// oxlint-disable-next-line vitest/no-disabled-tests -- the skipped case records a deliberate difference
	it.skip("useComboboxFloatingContext throws when its provider is missing", () => {});

	// One root context: the derived items are the root store's, so no separate context can be
	// missing.
	// oxlint-disable-next-line vitest/no-disabled-tests -- the skipped case records a deliberate difference
	it.skip("useComboboxDerivedItemsContext throws when its provider is missing", () => {});
});

describe("ComboboxGroupContext", () => {
	it("throws a descriptive error when used outside <Combobox.Group>", async () => {
		await expectRenderToThrow(
			() => render(ComboboxMissingContext, { part: "group-label" }),
			"Sohedra: <Combobox.GroupLabel> must be placed within <Combobox.Group>.",
		);
	});
});

describe("ComboboxItemContext", () => {
	it("throws a descriptive error when used outside <Combobox.Item>", async () => {
		await expectRenderToThrow(
			() => render(ComboboxMissingContext, { part: "item-indicator" }),
			"Sohedra: <Combobox.ItemIndicator> must be placed within <Combobox.Item>.",
		);
	});
});

describe("ComboboxPositionerContext", () => {
	it("throws a descriptive error when a required consumer is outside the positioner", async () => {
		await expectRenderToThrow(
			() => render(ComboboxMissingContext, { part: "arrow" }),
			"Sohedra: <Combobox.Arrow> must be placed within <Combobox.Positioner>.",
		);
	});
});

describe("ComboboxPortalContext", () => {
	it("throws a descriptive error when used outside <Combobox.Portal>", async () => {
		await expectRenderToThrow(
			() => render(ComboboxMissingContext, { part: "positioner" }),
			"Sohedra: <Combobox.Positioner> must be placed within <Combobox.Portal>.",
		);
	});
});
