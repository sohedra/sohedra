// Select.Separator: a presentational, horizontal divider a listbox may hold, its orientation, and
// its part contract.

import type { Component } from "svelte";
import { describe, expect, it } from "vitest";
import { render } from "vitest-browser-svelte";
import { page } from "vitest/browser";

import { Select, SelectSeparatorDataAttributes } from "#lib/components/select/index.js";
import type { SelectSeparatorState } from "#lib/components/select/select-types.js";

import { describeConformance } from "../../conformance/conformance-part.js";
import type {
	ConformanceSetup,
	ConformanceWrapperProps,
} from "../../conformance/conformance-setup.js";
import SelectDemo from "./fixtures/select-demo.svelte";
import SelectRootWrapper from "./fixtures/select-root-wrapper.svelte";

/** The select entry, where the server finds the part. */
const SELECT = new URL("../../../src/components/select/index.ts", import.meta.url).href;

describe("Select.Separator", () => {
	it("has the presentation role and a horizontal orientation, but no aria-orientation", async () => {
		const screen = await render(Select.Separator, { "data-testid": "separator" });

		const separator = screen.getByTestId("separator");
		await expect.element(separator).toHaveAttribute("role", "presentation");
		await expect.element(separator).toHaveAttribute("data-orientation", "horizontal");
		await expect.element(separator).not.toHaveAttribute("aria-orientation");
	});

	it("shows its orientation in a data attribute", async () => {
		await render(SelectDemo, {
			rootProps: { defaultOpen: true },
			separator: true,
			separatorProps: { orientation: "vertical" },
			groups: [{ items: [{ value: "a", label: "a" }] }, { items: [{ value: "b", label: "b" }] }],
		});

		await expect
			.element(page.getByTestId("separator"))
			.toHaveAttribute(SelectSeparatorDataAttributes.orientation, "vertical");
	});
});

/** Select.Separator as the conformance suite sees it: in an open Root. */
const setup: ConformanceSetup<SelectSeparatorState> = {
	part: Select.Separator as Component<Record<string, unknown>>,
	wrapper: SelectRootWrapper as Component<ConformanceWrapperProps>,
	defaultTag: "div",
	server: {
		part: { url: SELECT, name: "Select.Separator" },
		wrapper: {
			url: new URL("./fixtures/select-root-wrapper.svelte", import.meta.url).href,
			name: "default",
		},
	},
};

describeConformance("Select.Separator", () => setup);
