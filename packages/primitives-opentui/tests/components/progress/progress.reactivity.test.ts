// Progress in the terminal: the indicator's width in cells and the text follow the value.
import { describe, expect, it } from "vitest";

import type { ProgressRootProps } from "../../../src/index.js";
import { drawn } from "../../kit/kit-app.js";
import ProgressDemo from "./fixtures/progress-demo.svelte";

async function draw(props: ProgressRootProps) {
	const setup = await drawn(ProgressDemo, { ...props });
	await setup.renderOnce();
	const rows = setup
		.captureCharFrame()
		.split("\n")
		.map((line) => line.trimEnd());
	const indicator = setup.renderer.root.findDescendantById("indicator")!;
	return { rows, width: indicator.visible ? indicator.width : 0 };
}

describe("Progress", () => {
	it.each([
		[0, 0, "0%"],
		[40, 8, "40%"],
		[250, 20, "100%"],
	])("fills its track at %i", async (value, cells, text) => {
		const { rows, width } = await draw({ value });
		expect([rows[0], width, rows[2]]).toEqual(["Upload", cells, text]);
	});

	it("shows the value in its range, as `format` says", async () => {
		const format = { style: "currency", currency: "EUR" } as const;
		const { rows, width } = await draw({ value: 5, max: 20, format, locale: "en" });
		expect([width, rows[2]]).toEqual([5, "€5.00"]);
	});

	it("shows no text while it is indeterminate", async () => {
		expect((await draw({ value: null })).rows[2]).toBe("");
	});
});
