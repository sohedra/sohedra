import { describe, expect, it, vi } from "vitest";

import { errorText, fieldState, having } from "../../kit/kit-field.js";
import { chosen, drawDesktop, drawPhone } from "../../kit/kit-radio-group.js";
import { byId, tap } from "../../kit/kit-screen.js";
import { holdTimers, later } from "../../kit/kit-time.js";

holdTimers();

const notLarge = () => vi.fn((size: unknown) => (size === "large" ? "Too large" : null));

describe("The field of a group of radios", () => {
	it("is touched, dirty and filled by the chosen one, and says so on each part", async () => {
		await drawPhone({ value: "small" });
		expect(fieldState()).toBe("filled");
		await tap("large");
		await later();
		expect(fieldState()).toBe("touched dirty filled");
		const parts = ["group", "group-label", "small", "small-label", "large"];
		expect(having("ui-dirty", parts)).toEqual(parts);
		await tap("small");
		await later();
		expect(fieldState()).toBe("touched filled");
	});

	it("is in use on a desktop from radio to radio, and touched once the focus leaves them", async () => {
		const { desktop } = await drawDesktop({ readOnly: true });
		expect(fieldState()).toBe("focused");
		await desktop.press("ArrowDown");
		await later();
		expect(fieldState()).toBe("focused");
		await desktop.focus(byId("submit"));
		await later();
		expect(fieldState()).toBe("touched");
	});

	it("is touched by a desktop's click too, which gives the radio no focus", async () => {
		const { desktop } = await drawDesktop({}, "submit");
		await desktop.click(byId("small"));
		await later();
		expect([desktop.focused, fieldState()]).toEqual([null, "touched dirty filled"]);
	});

	it("isn't in use any more once the group is turned off or its radio goes", async () => {
		const { rerender, unmount } = await drawDesktop();
		await rerender({ disabled: true });
		await later();
		expect(fieldState()).toBe("");
		unmount();
		const { rerender: change } = await drawDesktop();
		await change({ sizes: ["medium", "large"] });
		await later();
		expect(fieldState()).toBe("");
	});

	it("submits the chosen value, or null without one or while its radio is off", async () => {
		const { log, rerender } = await drawPhone({ name: "own" });
		await tap("submit");
		await rerender({ value: "small", field: { name: undefined } });
		await tap("submit");
		await rerender({ off: ["small"] });
		await tap("submit");
		expect(log).toEqual(['submit {"size":null}', 'submit {"own":"small"}', 'submit {"own":null}']);
	});

	it("goes back to the default with its form, and tells of no change", async () => {
		const { log } = await drawPhone({ defaultValue: "small" });
		await tap("large");
		log.length = 0;
		await tap("reset");
		await later();
		expect([chosen(), fieldState(), log]).toEqual([["small"], "touched filled", []]);
	});
});

describe("The validation of a group of radios", () => {
	it("misses a required choice as its form is submitted, until there is one", async () => {
		const { log, phone } = await drawPhone({ required: true, off: ["small"] });
		await tap("submit");
		expect([errorText("missing"), log]).toEqual(["Choose one", []]);
		expect(phone.moves).toEqual(["reader:medium"]);
		await tap("medium");
		await later();
		expect(errorText("missing")).toBeNull();
		await tap("submit");
		expect(log.at(-1)).toBe('submit {"size":"medium"}');
	});

	it("misses it as well while the value is none of the radios", async () => {
		const { log } = await drawPhone({ required: true, value: "huge" });
		await tap("submit");
		expect([errorText("missing"), log]).toEqual(["Choose one", []]);
	});

	it("runs once for a tap or an arrow with onChange, and for the app's own change", async () => {
		const validate = notLarge();
		const { desktop, rerender } = await drawDesktop({
			value: "medium",
			field: { validate, validationMode: "onChange" },
		});
		await tap("small");
		await desktop.press("ArrowUp");
		await later();
		expect(errorText()).toBe("Too large");
		await rerender({ value: "small" });
		expect(validate.mock.calls.map(([size]) => size)).toEqual(["small", "large", "small"]);
	});

	it("runs once with onBlur for a tap on a phone, with the new value", async () => {
		const validate = notLarge();
		await drawPhone({ field: { validate, validationMode: "onBlur" } });
		await tap("large");
		await later();
		expect(validate.mock.calls.map(([size]) => size)).toEqual(["large"]);
		expect(errorText()).toBe("Too large");
	});

	it("runs with onBlur only once a desktop's focus leaves the group", async () => {
		const validate = notLarge();
		const { desktop } = await drawDesktop({ field: { validate, validationMode: "onBlur" } });
		await desktop.press("ArrowUp");
		await later();
		expect(validate).not.toHaveBeenCalled();
		await desktop.focus(byId("submit"));
		await later();
		expect(validate).toHaveBeenCalledTimes(1);
		expect(errorText()).toBe("Too large");
	});
});
