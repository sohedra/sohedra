import { describe, expect, it, vi } from "vitest";

import { errorText, fieldState } from "../../kit/kit-field.js";
import { byId, tap } from "../../kit/kit-screen.js";
import { drawDesktop, drawPhone, shown } from "../../kit/kit-switch.js";
import { holdTimers, later } from "../../kit/kit-time.js";

holdTimers();

const mustBeOn = () => vi.fn((value: unknown) => (value ? null : "It must be on"));

describe("A switch's field", () => {
	it("is touched and changed by a tap, and clean once the first state is back", async () => {
		await drawPhone();
		await tap("switch");
		expect(fieldState()).toBe("touched dirty filled");
		await tap("switch");
		expect(fieldState()).toBe("touched");
	});

	it("is touched by a desktop's click too, which gives the switch no focus", async () => {
		const { desktop } = await drawDesktop();
		await desktop.click(byId("switch"));
		expect([desktop.focused, fieldState()]).toEqual([null, "touched dirty filled"]);
	});

	it("is in use on a desktop until the focus leaves the switch, or that goes", async () => {
		const { desktop, rerender } = await drawDesktop();
		await desktop.focus(byId("switch"));
		expect(fieldState()).toBe("focused");
		await desktop.focus(byId("submit"));
		expect(fieldState()).toBe("touched");
		await desktop.focus(byId("switch"));
		await rerender({ hasSwitch: false });
		expect(fieldState()).toBe("touched");
	});

	it("tells its form whether the switch is on, under the field's name or its own", async () => {
		const { log, rerender } = await drawPhone({ name: "own" });
		await tap("submit");
		await rerender({ field: { name: undefined } });
		await tap("switch");
		await tap("submit");
		expect(log).toEqual(['submit {"wifi":false}', "true none", 'submit {"own":true}']);
	});

	it("goes back to the default with its form, and tells of no change", async () => {
		const { log } = await drawPhone({ defaultChecked: true });
		await tap("switch");
		log.length = 0;
		await tap("reset");
		expect([shown(), fieldState(), log]).toEqual(["on", "touched filled", []]);
	});
});

describe("A switch's validation", () => {
	it("finds a required one that is off as its form is submitted, until it is on", async () => {
		const { log } = await drawPhone({ required: true });
		await tap("submit");
		expect([errorText("missing"), log]).toEqual(["Turn it on", []]);
		await tap("switch");
		await later();
		expect(errorText("missing")).toBeNull();
	});

	it("runs once for a tap with onChange, and for the app's own change", async () => {
		const validate = mustBeOn();
		const { rerender } = await drawPhone({
			checked: true,
			field: { validate, validationMode: "onChange" },
		});
		await tap("switch");
		expect(errorText()).toBe("It must be on");
		await rerender({ checked: true });
		expect(validate.mock.calls.map(([value]) => value)).toEqual([false, true]);
	});

	it.each(["phone", "desktop"])(
		"runs with onBlur for a tap on a %s, with the new state",
		async (device) => {
			const validate = mustBeOn();
			const props = {
				defaultChecked: true,
				field: { validate, validationMode: "onBlur" },
			} as const;
			await (device === "phone" ? drawPhone(props) : drawDesktop(props));
			await tap("switch");
			expect(validate.mock.calls.map(([value]) => value)).toEqual([false]);
			expect(errorText()).toBe("It must be on");
		},
	);

	it("keeps the mistake that an async validator finds after a tap with onBlur", async () => {
		await drawPhone({ field: { validate: async () => "Not now", validationMode: "onBlur" } });
		await tap("switch");
		await later();
		expect(errorText()).toBe("Not now");
	});

	it("finds a required one that a tap turned off with onBlur", async () => {
		await drawPhone({ defaultChecked: true, required: true, field: { validationMode: "onBlur" } });
		await tap("switch");
		expect(errorText("missing")).toBe("Turn it on");
	});
});
