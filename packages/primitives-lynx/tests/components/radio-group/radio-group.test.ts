import type { LynxEvent } from "@sohedra/svelte-lynx";
import { describe, expect, it } from "vitest";

import { chosen, drawPhone, value } from "../../kit/kit-radio-group.js";
import { byId, classesOf, tap } from "../../kit/kit-screen.js";
import { holdTimers } from "../../kit/kit-time.js";

holdTimers();

describe("A group of radios", () => {
	it("chooses the one that is tapped, or whose label is, and tells the app before its binding", async () => {
		const seen: unknown[] = [];
		const { log } = await drawPhone({
			onValueChange: (next, { event }) =>
				void seen.push([next, value(), (event as LynxEvent).type]),
		});
		expect(chosen()).toEqual([]);
		await tap("medium");
		await tap("medium");
		expect([chosen(), value()]).toEqual([["medium"], '"medium"']);
		await tap("large-label");
		await tap("group-label");
		expect([chosen(), value()]).toEqual([["large"], '"large"']);
		expect(log).toEqual(['"medium" none', '"large" none']);
		expect(seen).toEqual([
			["medium", "undefined", "tap"],
			["large", '"medium"', "tap"],
		]);
	});

	it("chooses none from its own label, items around the radios or not", async () => {
		await drawPhone({ isBare: true });
		await tap("group-label");
		expect(chosen()).toEqual([]);
		await tap("small");
		expect(chosen()).toEqual(["small"]);
	});

	it("starts from its default, and follows the app, which hears of no change of its own", async () => {
		const { log, rerender, unmount } = await drawPhone({ defaultValue: "small" });
		expect([chosen(), value()]).toEqual([["small"], '"small"']);
		await rerender({ value: "large" });
		expect(chosen()).toEqual(["large"]);
		await rerender({ value: undefined });
		expect([chosen(), log]).toEqual([[], []]);
		unmount();
		await drawPhone({ value: "none of them" });
		expect(chosen()).toEqual([]);
	});

	it("stays as it is when the app cancels the change, or its binding doesn't take it", async () => {
		const { rerender } = await drawPhone({
			value: "small",
			onValueChange: (_next, details) => details.cancel(),
		});
		await tap("large");
		expect([chosen(), value()]).toEqual([["small"], '"small"']);
		await rerender({ onValueChange: undefined, declines: true });
		await tap("large");
		expect([chosen(), value()]).toEqual([["small"], '"small"']);
	});

	it("takes null and objects as values, and gives the app the very same", async () => {
		const values = { small: null, medium: { cm: 40 }, large: { cm: 60 } };
		const given: unknown[] = [];
		await drawPhone({
			value: values.large,
			values,
			onValueChange: (next) => void given.push(next),
		});
		expect(chosen()).toEqual(["large"]);
		await tap("medium");
		await tap("small");
		expect(chosen()).toEqual(["small"]);
		expect(given[0]).toBe(values.medium);
		expect(given[1]).toBeNull();
	});

	it.each([
		{ what: "its disabled group", props: { disabled: true }, others: [] },
		{ what: "its disabled field", props: { field: { disabled: true } }, others: [] },
		{ what: "itself", props: { off: ["small"] }, others: ["large"] },
		{ what: "its item", props: { itemOff: ["small"] }, others: ["large"] },
	])("chooses no radio that $what turns off", async ({ props, others }) => {
		await drawPhone(props);
		await tap("small");
		await tap("small-label");
		expect(chosen()).toEqual([]);
		expect(classesOf("small")).toContain("ui-disabled");
		expect(byId("small").attribute("accessibility-traits")).toBe("button,disabled");
		await tap("large");
		expect(chosen()).toEqual(others);
	});

	it.each([{ readOnly: true }, { radio: { readOnly: true } }])(
		"chooses nothing with %o",
		async (props) => {
			const { log } = await drawPhone({ ...props, value: "small" });
			await tap("large");
			await tap("large-label");
			expect([chosen(), log]).toEqual([["small"], []]);
			expect(classesOf("large")).toContain("ui-readonly");
		},
	);

	it("tells a screen reader which one is chosen", async () => {
		await drawPhone({ value: "small" });
		const says = () => byId("small").attribute("accessibility-traits");
		expect(says()).toBe("button,selected");
		await tap("large");
		expect(says()).toBe("button");
	});

	it("says that it is required and read-only on itself and its radios", async () => {
		await drawPhone({ required: true, readOnly: true });
		for (const id of ["group", "small"]) {
			expect(classesOf(id)).toEqual(expect.arrayContaining(["ui-required", "ui-readonly"]));
		}
	});
});
