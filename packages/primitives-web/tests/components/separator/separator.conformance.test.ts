// The part contract for Separator, and the orientation it always renders as `data-orientation`
// (the suite can't toggle a state attribute that is always there).
import type { Component } from "svelte";
import { describe, expect, it } from "vitest";
import { render } from "vitest-browser-svelte";

import { SeparatorDataAttributes, type SeparatorState } from "#lib/components/separator/index.js";
import Separator from "#lib/components/separator/separator.svelte";

import { describeConformance } from "../../conformance/conformance-part.js";
import type { ConformanceSetup } from "../../conformance/conformance-setup.js";
import SeparatorDemo from "./fixtures/separator-demo.svelte";

/** Separator as the conformance suite sees it: its one state always renders, so it is stateless. */
const separatorConformance: ConformanceSetup<SeparatorState> = {
	part: Separator as Component<Record<string, unknown>>,
	defaultTag: "div",
	server: {
		part: {
			url: new URL("../../../src/components/separator/separator.svelte", import.meta.url).href,
			name: "default",
		},
	},
};

describeConformance("Separator", () => separatorConformance);

describe("Separator", () => {
	describe("prop: orientation", () => {
		it("renders the orientation as data-orientation, horizontal by default", async () => {
			const screen = await render(SeparatorDemo);
			const separator = screen.getByRole("separator");
			await expect
				.element(separator)
				.toHaveAttribute(SeparatorDataAttributes.orientation, "horizontal");

			await screen.rerender({ orientation: "vertical" });
			await expect
				.element(separator)
				.toHaveAttribute(SeparatorDataAttributes.orientation, "vertical");
		});
	});
});
