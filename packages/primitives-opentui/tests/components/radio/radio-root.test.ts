import { describe, expect, it } from "vitest";

import { Radio } from "../../../src/index.js";
import { drawRadios } from "../../kit/kit-radio-group.js";
import { drawScreen } from "../../kit/kit-screen.svelte.js";
import FieldMisplaced from "../field/fixtures/field-misplaced.svelte";
import RadioAlone from "./fixtures/radio-alone.svelte";

describe("Radio.Root outside a group", () => {
	it("can be focused and not chosen, since nothing holds its value", async () => {
		const { click, press, focused, linesOf } = await drawScreen(RadioAlone, {});
		await click("radio");
		await press("Space");
		expect(focused()).toBe("radio");
		expect(linesOf("radio")).toEqual(["off"]);
		expect(linesOf("field says")).toEqual(["focused"]);
		await press("Tab");
		expect(linesOf("field says")).toEqual(["-"]);
	});

	it("takes no focus while it is disabled, and gives its field none", async () => {
		const { focus, focused, linesOf } = await drawScreen(RadioAlone, { disabled: true });
		await focus("radio");
		expect(focused()).toBeNull();
		expect(linesOf("field says")).toEqual(["-"]);
	});
});

describe("Radio.Indicator", () => {
	it("is there while its radio is chosen", async () => {
		const { click, find, linesOf } = await drawRadios({ value: "small" });
		expect(linesOf("small mark")).toEqual(["●"]);
		expect(find("large mark")).toBeUndefined();
		await click("large");
		expect(find("small mark")).toBeUndefined();
		expect(linesOf("large mark")).toEqual(["●"]);
	});

	it("stays with keepMounted, and knows the state", async () => {
		const { click, linesOf } = await drawRadios({ keepMounted: true });
		expect(linesOf("large mark")).toEqual(["○"]);
		await click("large");
		expect(linesOf("large mark")).toEqual(["●"]);
	});

	it("throws outside a Root", async () => {
		await expect(drawScreen(FieldMisplaced, { part: Radio.Indicator })).rejects.toThrow(
			"Sohedra: <Radio.Indicator> must be placed within <Radio.Root>.",
		);
	});
});
