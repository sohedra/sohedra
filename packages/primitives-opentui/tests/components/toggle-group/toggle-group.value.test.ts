import { resetLogs } from "@sohedra/primitives-core/foundation/kernel";
import { afterEach, describe, expect, it, vi } from "vitest";

import type { ToggleGroupState } from "../../../src/index.js";
import { drawToggles } from "../../kit/kit-toggle-group.js";

afterEach(() => {
	vi.restoreAllMocks();
	resetLogs();
});

describe("ToggleGroup", () => {
	it("has one toggle on at a time, or none", async () => {
		const { click, on, app, told } = await drawToggles();
		expect(on()).toEqual([]);
		await click("Left");
		await click("Right");
		expect(on()).toEqual(["Right"]);
		await click("Right");
		expect(on()).toEqual([]);
		expect(app.valueNow()).toEqual([]);
		expect(told()).toEqual(["Left:none", "Right:none", "none:none"]);
	});

	it("has several on with `multiple`, which the app can change", async () => {
		const { props, act, click, on, told } = await drawToggles({
			group: { multiple: true, defaultValue: ["Right"] },
		});
		await click("Left");
		expect(on()).toEqual(["Left", "Right"]);
		await click("Right");
		await click("Center");
		expect(told()).toEqual(["Right+Left:none", "Left:none", "Left+Center:none"]);
		props.group = { multiple: false };
		await act();
		await click("Right");
		expect(on()).toEqual(["Right"]);
	});

	it("shows what the app sets, and stays when the app drops a change", async () => {
		const { act, app, click, on, told } = await drawToggles({ value: ["Left"], keepsValue: true });
		await act(() => app.setValue(["Center"]));
		expect(on()).toEqual(["Center"]);
		await click("Left");
		expect(on()).toEqual(["Center"]);
		expect(told()).toEqual(["Left:none"]);
	});

	it("stays as it was when the app cancels a change, on the group or on the toggle", async () => {
		const { props, act, click, on, told } = await drawToggles({
			group: { defaultValue: ["Left"], onValueChange: (_value, details) => details.cancel() },
		});
		await click("Center");
		expect(on()).toEqual(["Left"]);
		expect(told()).toEqual(["Center:none"]);
		props.group = {};
		props.toggles = [
			{ name: "Left" },
			{ name: "Center", props: { onPressedChange: (_pressed, details) => details.cancel() } },
		];
		await act();
		await click("Center");
		expect(on()).toEqual(["Left"]);
		expect(told()).toEqual([]);
	});

	it("works for toggles without a `value`, and tells of one in a group that has values", async () => {
		const errors = vi.spyOn(console, "error").mockImplementation(() => {});
		const toggles = ["Bold", "Italic"].map((name) => ({ name, props: { value: undefined } }));
		const { click, on } = await drawToggles({ toggles });
		await click("Bold");
		await click("Italic");
		expect(on()).toEqual(["Italic"]);
		expect(errors).not.toHaveBeenCalled();
		await drawToggles({ toggles, group: { defaultValue: ["Bold"] } });
		expect(errors).toHaveBeenCalledWith(expect.stringContaining("no explicit `value` prop"));
	});

	it("tells of a `defaultValue` that changes, which does nothing", async () => {
		const errors = vi.spyOn(console, "error").mockImplementation(() => {});
		const { props, act, on } = await drawToggles({ group: { defaultValue: ["Left"] } });
		props.group = { defaultValue: ["Right"] };
		await act();
		expect(errors).toHaveBeenCalledWith(expect.stringContaining("default value state"));
		expect(on()).toEqual(["Left"]);
	});

	it("turns off all its toggles with `disabled`, or one with its own", async () => {
		const { props, act, click, on, told } = await drawToggles({ group: { disabled: true } });
		await click("Left");
		props.group = {};
		props.toggles = [{ name: "Left" }, { name: "Center", props: { disabled: true } }];
		await act();
		await click("Center");
		expect(told()).toEqual([]);
		await click("Left");
		expect(on()).toEqual(["Left"]);
	});

	it("is told what its state is", async () => {
		const states: ToggleGroupState[] = [];
		const { props, act } = await drawToggles({ states });
		expect(states.at(-1)).toEqual({
			disabled: false,
			multiple: false,
			orientation: "horizontal",
		});
		props.group = { disabled: true, multiple: true, orientation: "vertical" };
		await act();
		expect(states.at(-1)).toEqual({ disabled: true, multiple: true, orientation: "vertical" });
	});
});
