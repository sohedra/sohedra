import type { ComponentProps } from "svelte";
import { describe, expect, it } from "vitest";

import { Checkbox } from "../../../src/index.js";
import { drawScreen } from "../../kit/kit-screen.svelte.js";
import FieldMisplaced from "../field/fixtures/field-misplaced.svelte";
import CheckboxApp from "./fixtures/checkbox-app.svelte";

const draw = (props: ComponentProps<typeof CheckboxApp>) => drawScreen(CheckboxApp, props);

describe("Checkbox.Indicator", () => {
	it("is there while its checkbox is ticked or mixed", async () => {
		const { props, act, find } = await draw({});
		expect(find("indicator")).toBeUndefined();
		props.root = { indeterminate: true };
		await act();
		expect(find("indicator")).toBeDefined();
		props.root = {};
		props.checked = true;
		await act();
		expect(find("indicator")).toBeDefined();
		props.checked = false;
		await act();
		expect(find("indicator")).toBeUndefined();
	});

	it("stays with keepMounted, and knows the state", async () => {
		const { click, find, linesOf } = await draw({ indicator: { keepMounted: true } });
		expect(find("indicator")).toBeDefined();
		expect(linesOf("indicator")).toEqual([]);
		await click("checkbox");
		expect(linesOf("indicator")).toEqual(["x"]);
	});

	it("throws outside a Root", async () => {
		await expect(drawScreen(FieldMisplaced, { part: Checkbox.Indicator })).rejects.toThrow(
			"Sohedra: <Checkbox.Indicator> must be placed within <Checkbox.Root>.",
		);
	});
});
