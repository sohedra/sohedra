import { describe, expect, it } from "vitest";

import { all, drawDesktop, drawPhone, ticked } from "../../kit/kit-checkbox-group.js";
import { errorText, fieldState } from "../../kit/kit-field.js";
import { byId, tap } from "../../kit/kit-screen.js";

const NONE = ["none", "button"];
const SOME = ["some", "button"];
const ALL = ["all", "button,selected"];

describe("A checkbox for all of a group", () => {
	it("shows whether all, some or none are ticked", async () => {
		const { rerender } = await drawPhone({ all: {}, value: ["ham"] });
		expect(all()).toEqual(SOME);
		await tap("olives");
		await tap("corn");
		expect(all()).toEqual(ALL);
		await rerender({ value: [] });
		expect(all()).toEqual(NONE);
	});

	it("ticks all and then none, once for the group and never for a single one", async () => {
		const heard: boolean[] = [];
		const { log } = await drawPhone({
			all: {},
			child: { onCheckedChange: (next) => void heard.push(next) },
		});
		await tap("all");
		expect([ticked(), all()]).toEqual([["ham", "olives", "corn"], ALL]);
		await tap("all-label");
		expect([ticked(), all()]).toEqual([[], NONE]);
		expect([log, heard]).toEqual([["ham+olives+corn none", "nothing none"], []]);
	});

	it("brings back the user's own choice after all and none", async () => {
		await drawPhone({ all: {}, value: [] });
		await tap("corn");
		const seen: string[][] = [];
		for (let press = 0; press < 4; press++) {
			await tap("all");
			seen.push(ticked());
		}
		expect(seen).toEqual([["ham", "olives", "corn"], [], ["corn"], ["ham", "olives", "corn"]]);
	});

	it("leaves those that are off as they are", async () => {
		await drawPhone({ all: {}, value: ["ham"], off: ["ham", "olives"] });
		await tap("all");
		expect([ticked(), all()]).toEqual([["ham", "corn"], SOME]);
		await tap("all");
		expect(ticked()).toEqual(["ham"]);
	});

	it.each([
		{ who: "itself", props: { all: { onCheckedChange: cancel } } },
		{ who: "the group", props: { all: {}, onValueChange: cancel } },
	])("changes nothing when the app cancels it on $who", async ({ props }) => {
		await drawPhone({ ...props, value: ["ham"] });
		await tap("all");
		expect([ticked(), all()]).toEqual([["ham"], SOME]);
	});

	it("changes nothing while it is off or read-only", async () => {
		const { rerender } = await drawPhone({ all: { disabled: true } });
		await tap("all");
		await rerender({ all: { readOnly: true } });
		await tap("all");
		expect(ticked()).toEqual([]);
	});

	it("is ticked with Space on a desktop", async () => {
		const { desktop } = await drawDesktop({ all: {} });
		await desktop.focus(byId("all"));
		await desktop.press(" ");
		expect(all()).toEqual(ALL);
	});

	it("is no value of its field: none to submit, to miss or to lead the user to", async () => {
		const { log, phone } = await drawPhone({
			all: { required: true },
			value: ["ham"],
			field: { validate: (value) => ((value as string[]).length > 2 ? null : "Take all") },
		});
		await tap("submit");
		expect([errorText("missing"), errorText(), phone.moves]).toEqual([
			null,
			"Take all",
			["reader:ham"],
		]);
		await tap("all");
		expect(fieldState()).toBe("touched dirty filled valid");
		await tap("submit");
		expect(log.at(-1)).toBe('submit {"toppings":["ham","olives","corn"]}');
	});
});

function cancel(_next: unknown, details: { cancel(): void }) {
	details.cancel();
}
