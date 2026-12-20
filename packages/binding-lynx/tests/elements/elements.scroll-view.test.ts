// A scroll view draws every element in it in the first frame, so holding many is a mistake `<list>`
// avoids.

import { afterEach, describe, expect, it } from "@rstest/core";

import { endPages, mountPage } from "../kit/kit-page.ts";
import ScrollView from "./fixtures/elements-scroll-view.svelte";

afterEach(endPages);

const CROWDED = "A <scroll-view> draws all its elements at once and has over 200: use a <list>.";

describe("A scroll view's development warning", () => {
	it("comes when it holds more than 200 elements", () => {
		expect(mountPage(ScrollView, { rows: 199 }).warnings).toEqual([]);
		endPages();
		// With the view that holds the nested rows, 201.
		expect(mountPage(ScrollView, { rows: 200 }).warnings).toEqual([CROWDED]);
	});

	it("comes once for a scroll view, however many it gains", () => {
		const page = mountPage(ScrollView, { rows: 150 });

		page.update({ rows: 250 });
		page.update({ rows: 300 });

		expect(page.warnings).toEqual([CROWDED]);
	});

	it("doesn't count elements deeper in it", () => {
		const page = mountPage(ScrollView, { nested: 300 });

		expect(page.warnings).toEqual([]);
	});
});
