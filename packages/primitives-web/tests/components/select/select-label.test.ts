// Select.Label's part contract and the id of its render element; the rest of how it names the
// trigger is tested in select.a11y.test.ts and select.ssr.test.ts.

import type { Component } from "svelte";
import { describe, expect, it } from "vitest";
import { render } from "vitest-browser-svelte";
import { page } from "vitest/browser";

import { Select } from "#lib/components/select/index.js";
import type { SelectLabelState } from "#lib/components/select/select-types.js";

import { describeConformance } from "../../conformance/conformance-part.js";
import type {
	ConformanceSetup,
	ConformanceWrapperProps,
} from "../../conformance/conformance-setup.js";
import SelectLabelRender from "./fixtures/select-label-render.svelte";
import SelectLabelWrapper from "./fixtures/select-label-wrapper.svelte";

/** The select entry, where the server finds the part. */
const SELECT = new URL("../../../src/components/select/index.ts", import.meta.url).href;

/** Select.Label as the conformance suite sees it: before the Trigger of a closed Root. */
const setup: ConformanceSetup<SelectLabelState> = {
	part: Select.Label as Component<Record<string, unknown>>,
	wrapper: SelectLabelWrapper as Component<ConformanceWrapperProps>,
	defaultTag: "div",
	server: {
		part: { url: SELECT, name: "Select.Label" },
		wrapper: {
			url: new URL("./fixtures/select-label-wrapper.svelte", import.meta.url).href,
			name: "default",
		},
	},
};

describeConformance("Select.Label", () => setup);

describe("Select.Label", () => {
	describe("prop: render", () => {
		it("labels the trigger with the id of its render element", async () => {
			await render(SelectLabelRender, { part: "label", id: "custom" });

			await expect.element(page.getByText("Fruit")).toHaveAttribute("id", "custom");
			await expect.element(page.getByRole("combobox")).toHaveAttribute("aria-labelledby", "custom");
		});

		it("doesn't reference a missing id when the render element removes it", async () => {
			await render(SelectLabelRender, { part: "label", removeId: true });

			await expect.element(page.getByText("Fruit")).not.toHaveAttribute("id");
			await expect.element(page.getByRole("combobox")).not.toHaveAttribute("aria-labelledby");
		});
	});
});
