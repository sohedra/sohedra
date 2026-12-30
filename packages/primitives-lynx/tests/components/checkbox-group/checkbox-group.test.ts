import { describe, expect, it } from "vitest";

import { drawPhone, ticked, value } from "../../kit/kit-checkbox-group.js";
import { byId, classesOf, tap } from "../../kit/kit-screen.js";

describe("A group of checkboxes", () => {
	it("ticks none of them from its own label, items around them or not", async () => {
		await drawPhone({ isBare: true });
		await tap("group-label");
		expect(ticked()).toEqual([]);
		await tap("ham");
		expect(ticked()).toEqual(["ham"]);
	});

	it("greys out the label of an item that is off", async () => {
		await drawPhone({ itemOff: ["ham"] });
		expect(classesOf("ham-label")).toContain("ui-disabled");
		expect(classesOf("corn-label")).not.toContain("ui-disabled");
	});

	it("holds the values that are ticked, by a tap on each or on its label", async () => {
		const { log } = await drawPhone({ value: ["ham"] });
		expect(ticked()).toEqual(["ham"]);
		await tap("corn-label");
		expect([ticked(), value()]).toEqual([["ham", "corn"], "ham+corn"]);
		await tap("ham");
		expect([ticked(), value()]).toEqual([["corn"], "corn"]);
		await tap("group-label");
		expect(log).toEqual(["ham+corn none", "corn none"]);
	});

	it("starts from its default, which the app's empty binding gets, or from nothing", async () => {
		const { unmount } = await drawPhone({ defaultValue: ["corn"] });
		expect([ticked(), value()]).toEqual([["corn"], "corn"]);
		unmount();
		const { log } = await drawPhone();
		await tap("ham");
		expect(log).toEqual(["ham none"]);
	});

	it("follows the app, to nothing too, and tells of no change of its own", async () => {
		const { log, rerender } = await drawPhone({ value: ["ham"] });
		await rerender({ value: ["olives", "corn"] });
		expect(ticked()).toEqual(["olives", "corn"]);
		await rerender({ value: undefined });
		expect([ticked(), log]).toEqual([[], []]);
	});

	it("follows a value that the app puts into its own array, before and after a tap", async () => {
		const { api } = await drawPhone({ value: ["ham"] });
		api.push("corn");
		await expect.poll(ticked).toEqual(["ham", "corn"]);
		await tap("ham");
		api.push("olives");
		await expect.poll(ticked).toEqual(["olives", "corn"]);
	});

	it("stays as it is when the app cancels the change on the group or on the checkbox", async () => {
		const { log, rerender } = await drawPhone({
			value: ["ham"],
			onValueChange: (_next, details) => details.cancel(),
		});
		await tap("corn");
		expect([ticked(), value(), log]).toEqual([["ham"], "ham", ["ham+corn none"]]);
		await rerender({
			onValueChange: undefined,
			child: { onCheckedChange: (_next, details) => details.cancel() },
		});
		await tap("corn");
		expect([ticked(), log.length]).toEqual([["ham"], 1]);
	});

	it("tells each checkbox of its own change alone", async () => {
		const heard: boolean[] = [];
		await drawPhone({ child: { onCheckedChange: (next) => void heard.push(next) } });
		await tap("ham");
		await tap("corn");
		await tap("ham");
		expect(heard).toEqual([true, true, false]);
	});

	it.each([
		{ what: "the group", props: { disabled: true }, on: [] },
		{ what: "the field", props: { field: { disabled: true } }, on: [] },
		{ what: "one checkbox", props: { off: ["ham"] }, on: ["olives"] },
		{ what: "one item", props: { itemOff: ["ham"] }, on: ["olives"] },
	])("ticks nothing that $what turns off", async ({ props, on }) => {
		await drawPhone(props);
		await tap("ham");
		await tap("ham-label");
		await tap("olives");
		expect(ticked()).toEqual(on);
		expect(classesOf("ham")).toContain("ui-disabled");
		expect(byId("ham").attribute("accessibility-traits")).toBe("button,disabled");
	});
});
