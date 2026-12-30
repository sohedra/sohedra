import { describe, expect, it, vi } from "vitest";

import { drawDesktop, drawPhone, ticked, value } from "../../kit/kit-checkbox-group.js";
import { errorText, fieldState, having } from "../../kit/kit-field.js";
import { byId, tap } from "../../kit/kit-screen.js";
import { holdTimers, later } from "../../kit/kit-time.js";

holdTimers();

const atMostOne = () =>
	vi.fn((chosen: unknown) => ((chosen as string[]).length > 1 ? "Only one" : null));

describe("The field of a group of checkboxes", () => {
	it("is touched, dirty and filled by the ticked ones, and says so on each part", async () => {
		await drawPhone({ value: ["ham"] });
		expect(fieldState()).toBe("filled");
		await tap("ham");
		expect(fieldState()).toBe("touched dirty");
		await tap("corn");
		const parts = ["group", "ham", "olives", "corn", "ham-label", "group-label"];
		expect(having("ui-filled", parts)).toEqual(parts);
		await tap("corn");
		await tap("ham");
		expect(fieldState()).toBe("touched filled");
	});

	it("is in use on a desktop while one of the checkboxes has the focus", async () => {
		const { desktop } = await drawDesktop();
		await desktop.focus(byId("ham"));
		await desktop.focus(byId("corn"));
		expect(fieldState()).toBe("touched focused");
		await desktop.focus(byId("submit"));
		expect(fieldState()).toBe("touched");
	});

	it("submits the ticked ones that are on the page and not off", async () => {
		const { log, rerender } = await drawPhone({ value: ["ham", "olives", "corn"], off: ["ham"] });
		await tap("submit");
		await rerender({ toppings: ["ham", "olives"], off: [] });
		await tap("submit");
		expect(log).toEqual([
			'submit {"toppings":["olives","corn"]}',
			'submit {"toppings":["ham","olives"]}',
		]);
		expect(value()).toBe("ham+olives+corn");
		await rerender({ toppings: ["ham", "olives", "corn"] });
		expect(ticked()).toEqual(["ham", "olives", "corn"]);
	});

	it("submits nothing without a name", async () => {
		const { log } = await drawPhone({ value: ["ham"], field: { name: undefined } });
		await tap("submit");
		expect(log).toEqual(["submit {}"]);
	});

	it("goes back to the default with its form, and tells of no change", async () => {
		const { log } = await drawPhone({ defaultValue: ["corn"] });
		await tap("ham");
		log.length = 0;
		await tap("reset");
		expect([ticked(), fieldState(), log]).toEqual([["corn"], "touched filled", []]);
	});
});

describe("The validation of a group of checkboxes", () => {
	it("gets the whole value once for each tap with onChange, and for the app's own change", async () => {
		const validate = atMostOne();
		const { rerender, api } = await drawPhone({
			value: ["ham"],
			field: { validate, validationMode: "onChange" },
		});
		await tap("corn");
		expect(errorText()).toBe("Only one");
		await rerender({ value: ["corn"] });
		api.push("ham");
		await vi.waitFor(() => expect(validate).toHaveBeenCalledTimes(3));
		expect(validate.mock.calls.map(([chosen]) => chosen)).toEqual([
			["ham", "corn"],
			["corn"],
			["corn", "ham"],
		]);
	});

	it("runs with onBlur for a tap on a phone and a desktop", async () => {
		for (const draw of [drawPhone, drawDesktop]) {
			const { unmount } = await draw({
				value: ["ham"],
				field: { validate: atMostOne(), validationMode: "onBlur" },
			});
			await tap("corn");
			expect(errorText()).toBe("Only one");
			unmount();
		}
	});

	it("misses each one that is required until all of them are ticked, but none that is off", async () => {
		const { log, phone, rerender } = await drawPhone({ required: ["olives", "corn"] });
		await tap("submit");
		expect([errorText("missing"), phone.moves]).toEqual(["Tick them", ["reader:olives"]]);
		await tap("olives");
		await later();
		expect(errorText("missing")).toBe("Tick them");
		await rerender({ off: ["corn"] });
		await tap("submit");
		expect(log.at(-1)).toBe('submit {"toppings":["olives"]}');
	});

	it("leads the user to the first checkbox that isn't off", async () => {
		const { phone, rerender } = await drawPhone({
			off: ["ham"],
			field: { validate: () => "Choose" },
		});
		await tap("submit");
		await rerender({ off: ["ham", "olives"] });
		await tap("submit");
		expect(phone.moves).toEqual(["reader:olives", "reader:corn"]);
	});
});
