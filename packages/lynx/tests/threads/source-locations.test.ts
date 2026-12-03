// Where in a component Svelte made each element, in a development build: a dataset entry that Lynx's
// DevTool shows with the element. The first frame has none; hydration writes it over each element
// it adopts and stays sure of them. A test run leaves it off unless the test turns it on.

import { afterEach, describe, expect, it } from "@rstest/core";

import { installGlobals } from "../../src/testing/globals.ts";
import FrameSources from "../fixtures/threads/FrameSources.svelte";
import drawFrameSources from "../fixtures/threads/FrameSources.svelte?first-frame";
import { startSveltePage } from "./svelte-page.ts";

const FILE = "tests/fixtures/threads/FrameSources.svelte";

let restore: (() => void) | undefined;
afterEach(() => {
	restore?.();
	restore = undefined;
});

/** The page with its first frame drawn, before the background's first patch reaches it. */
function drawnPage({ sources = true } = {}) {
	if (sources) restore = installGlobals({ __SOURCE_LOCATIONS__: true });
	const page = startSveltePage(FrameSources, { firstFrame: { draw: drawFrameSources } });
	const source = (token: string): unknown =>
		page.engine.state(page.byClass(token)).dataset["svelte-source"];
	return { page, source };
}

describe("an element's source", () => {
	it("is not in the first frame, and hydration writes it over each element it adopts", async () => {
		const { page, source } = drawnPage();
		const drawn = page.engine.all();
		expect(source("root")).toBeUndefined();
		await page.settle();
		expect(page.errors).toEqual([]);
		expect(page.engine.all()).toEqual(drawn);
		expect([source("root"), source("title"), source("toggle"), source("dynamic")]).toEqual([
			`${FILE}:5:0`,
			`${FILE}:6:1`,
			`${FILE}:7:1`,
			`${FILE}:8:1`,
		]);
	});

	it("leaves hydration sure of the elements: a tap the first frame heard is replayed", async () => {
		const { page } = drawnPage();
		page.engine.dispatch(page.byClass("toggle"), { type: "tap" });
		await page.settle();
		expect(page.errors).toEqual([]);
		expect(page.engine.state(page.byClass("added")).tag).toBe("view");
	});

	it("is on an element a block adds later", async () => {
		const { page, source } = drawnPage();
		await page.settle();
		page.engine.dispatch(page.byClass("toggle"), { type: "tap" });
		await page.settle();
		expect(source("added")).toBe(`${FILE}:10:2`);
	});

	it("is on no element of a test run that leaves it off", async () => {
		const { page } = drawnPage({ sources: false });
		await page.settle();
		page.engine.dispatch(page.byClass("toggle"), { type: "tap" });
		await page.settle();
		const datasets = page.engine.all().map((element) => page.engine.state(element).dataset);
		expect(datasets.filter((dataset) => Object.keys(dataset).length > 0)).toEqual([]);
	});
});
