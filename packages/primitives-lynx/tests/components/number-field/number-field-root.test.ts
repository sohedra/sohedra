import { describe, expect, it } from "vitest";

import {
	byId,
	classesOf,
	drawPhone,
	edit,
	leave,
	shown,
	tap,
	value,
} from "../../kit/kit-number-field.js";
import { holdTimers } from "../../kit/kit-time.js";

holdTimers();

describe("A number field's value", () => {
	it("starts with the default, which the app's binding takes", async () => {
		await drawPhone({ defaultValue: 1234 });
		expect(shown()).toBe("1,234");
		expect(value()).toBe("1234");
	});

	it("follows the app, which clears it with null and undefined", async () => {
		const { log, api, rerender } = await drawPhone({ value: 5 });
		await rerender({ value: 12 });
		expect(shown()).toBe("12");
		await rerender({ value: undefined });
		expect(shown()).toBe("");
		await rerender({ value: 7 });
		api.set(null);
		await rerender({ title: "Price" });
		expect(shown()).toBe("");
		expect(log).toEqual([]);
	});

	it("is only told of where the app doesn't store it", async () => {
		const { log } = await drawPhone({ value: 5, isRefused: true });
		await tap("more");
		await tap("more");
		expect(shown()).toBe("5");
		expect(log.filter((entry) => !entry.startsWith("done"))).toEqual([
			"6 increment-press",
			"6 increment-press",
		]);
		await edit("9");
		await leave();
		expect(value()).toBe("5");
	});

	it("gives way to a new one while the user types nothing", async () => {
		const { rerender } = await drawPhone({ value: 5 });
		await tap("more");
		await rerender({ value: 20 });
		expect(shown()).toBe("20");
		await tap("more");
		expect(shown()).toBe("21");
	});

	it("follows its format at the same number", async () => {
		const { rerender } = await drawPhone({ value: 0.25 });
		await rerender({ format: { style: "percent" } });
		expect(shown()).toBe("25%");
		await tap("more");
		expect(value()).toBe("1.25");
	});
});

describe("A number field that is off", () => {
	it.each([
		{ props: { disabled: true }, name: "ui-disabled", attribute: "disabled" },
		{ props: { readOnly: true }, name: "ui-readonly", attribute: "readonly" },
	])("says so on each of its parts: $attribute", async ({ props, name, attribute }) => {
		await drawPhone({ value: 5, ...props });
		const parts = ["root", "area", "group", "less", "input", "more"];
		expect(parts.filter((id) => classesOf(id).includes(name))).toEqual(parts);
		expect(byId("input").attribute(attribute)).toBe(true);
	});

	it("says on its parts that it needs a number", async () => {
		await drawPhone({ required: true });
		expect(classesOf("group")).toContain("ui-required");
	});
});

describe("A number field for a screen reader", () => {
	const traits = (id: string) => byId(id).attribute("accessibility-traits");

	it("is an input between two buttons with names", async () => {
		await drawPhone({ value: 9, max: 10 });
		expect(byId("input").attribute("accessibility-role-description")).toBe("Number field");
		expect(byId("less").attribute("accessibility-label")).toBe("Decrease");
		expect(byId("more").attribute("accessibility-label")).toBe("Increase");
		expect([traits("less"), traits("more")]).toEqual(["button", "button"]);
		await tap("more");
		expect([traits("less"), traits("more")]).toEqual(["button", "button,disabled"]);
	});

	it("has steppers that can't be pressed while it is read-only", async () => {
		await drawPhone({ value: 5, readOnly: true });
		expect([traits("less"), traits("more")]).toEqual(["button,disabled", "button,disabled"]);
	});

	it("takes the app's words in its own language", async () => {
		await drawPhone({ more: { "accessibility-label": "Mehr" } });
		expect(byId("more").attribute("accessibility-label")).toBe("Mehr");
	});
});

describe("A number field without an input", () => {
	it("still steps", async () => {
		await drawPhone({ value: 5, hasInput: false });
		await tap("more");
		expect(value()).toBe("6");
	});
});
