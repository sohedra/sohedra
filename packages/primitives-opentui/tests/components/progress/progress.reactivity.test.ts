// Progress in the terminal: the indicator's width in cells and the text follow the value.
import type { TestRendererSetup } from "@opentui/core/testing";
import { flushSync } from "svelte";
import { SvelteMap } from "svelte/reactivity";
import { describe, expect, it } from "vitest";

import type { ProgressRootProps } from "../../../src/index.js";
import { drawn } from "../../kit/kit-app.js";
import ProgressDemo from "./fixtures/progress-demo.svelte";

async function draw(props: ProgressRootProps) {
	return read(await drawn(ProgressDemo, { ...props }));
}

/** What is drawn now, and how wide the indicator is. */
async function read(setup: TestRendererSetup) {
	await setup.renderOnce();
	const rows = setup
		.captureCharFrame()
		.split("\n")
		.map((line) => line.trimEnd());
	const indicator = setup.renderer.root.findDescendantById("indicator")!;
	return { rows, width: indicator.visible ? indicator.width : 0 };
}

describe("Progress", () => {
	it("follows its value as it changes", async () => {
		const values = new SvelteMap([["value", 40]]);
		const setup = await drawn(ProgressDemo, {
			get value() {
				return values.get("value")!;
			},
		});
		values.set("value", 80);
		flushSync();
		const { rows, width } = await read(setup);
		expect([width, rows[2]]).toEqual([16, "80%"]);
	});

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
