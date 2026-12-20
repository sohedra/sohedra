// Svelte wraps a component given `--x` props in an element that holds them, which Lynx doesn't have.

import { afterEach, describe, expect, it } from "@rstest/core";

import { endPages, mountPage } from "../kit/kit-page.ts";
import CssProps from "./fixtures/elements-css-props.svelte";

afterEach(endPages);

describe("A component given CSS custom properties", () => {
	it("is wrapped in a view that holds them", () => {
		const page = mountPage(CssProps, { tone: "green" });

		expect(page.markup()).toBe(
			'<view class="markup"><view style="--tone: green;"><text>tone</text></view></view>' +
				'<svg><view style="--tone: green;"><text>tone</text></view></svg>',
		);
	});

	it("changes the properties in the wrapper's style", () => {
		const page = mountPage(CssProps, { tone: "green" });

		page.update({ tone: "red" });

		expect(page.markup()).toContain('<view style="--tone: red;">');
	});
});
