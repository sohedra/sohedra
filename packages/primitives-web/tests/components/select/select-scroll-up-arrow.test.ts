// Select.ScrollUpArrow's part contract and what it shows; scrolling with it is tested in
// select-scroll-arrow.test.ts.

import { type Component, createRawSnippet } from "svelte";
import { describe, expect, it } from "vitest";
import { render } from "vitest-browser-svelte";

import { Select } from "#lib/components/select/index.js";
import type { SelectScrollUpArrowState } from "#lib/components/select/select-types.js";

import { describeConformance } from "../../conformance/conformance-part.js";
import type {
	ConformanceSetup,
	ConformanceWrapperProps,
} from "../../conformance/conformance-setup.js";
import SelectArrowWrapper from "./fixtures/select-arrow-wrapper.svelte";
import SelectDemo from "./fixtures/select-demo.svelte";

/** The select entry, where the server finds the part. */
const SELECT = new URL("../../../src/components/select/index.ts", import.meta.url).href;

/**
 * Select.ScrollUpArrow as the conformance suite sees it: in an open Root > Positioner, kept
 * mounted, since nothing above the items is hidden.
 */
const setup: ConformanceSetup<SelectScrollUpArrowState> = {
	part: Select.ScrollUpArrow as Component<Record<string, unknown>>,
	wrapper: SelectArrowWrapper as Component<ConformanceWrapperProps>,
	defaultTag: "div",
	server: {
		part: { url: SELECT, name: "Select.ScrollUpArrow" },
		wrapper: {
			url: new URL("./fixtures/select-arrow-wrapper.svelte", import.meta.url).href,
			name: "default",
		},
	},
	props: { keepMounted: true },
};

describeConformance("Select.ScrollUpArrow", () => setup);

describe("Select.ScrollUpArrow", () => {
	it("shows its children in place of the arrow", async () => {
		const children = createRawSnippet(() => ({ render: () => "<span>Scroll up</span>" }));
		const screen = await render(SelectDemo, {
			open: true,
			scrollUpArrowProps: { keepMounted: true, "data-testid": "scroll-up", children },
		});

		await expect.element(screen.getByTestId("scroll-up")).toHaveTextContent("Scroll up");
		await expect.element(screen.getByTestId("scroll-up")).not.toHaveTextContent("▲");
	});
});
