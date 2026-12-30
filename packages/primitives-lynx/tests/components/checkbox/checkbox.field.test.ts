import { describe, expect, it, vi } from "vitest";

import { drawDesktop, drawPhone, isOn } from "../../kit/kit-checkbox.js";
import { errorText, fieldState } from "../../kit/kit-field.js";
import { byId, tap } from "../../kit/kit-screen.js";
import { holdTimers, later } from "../../kit/kit-time.js";

holdTimers();

const mustAccept = () => vi.fn((value: unknown) => (value ? null : "Not without them"));

describe("A checkbox's field", () => {
	it("is touched and changed by a tap, and clean once the first state is back", async () => {
		await drawPhone();
		expect(fieldState()).toBe("");
		await tap("checkbox");
		expect(fieldState()).toBe("touched dirty filled");
		await tap("checkbox");
		expect(fieldState()).toBe("touched");
	});

	it("isn't touched by the app's own change", async () => {
		const { rerender } = await drawPhone({ checked: true });
		expect(fieldState()).toBe("filled");
		await rerender({ checked: false });
		expect(fieldState()).toBe("dirty");
	});

	it("isn't touched by a tap on a checkbox that is off, or on its label", async () => {
		await drawPhone({ disabled: true });
		await tap("checkbox");
		await tap("words");
		expect(fieldState()).toBe("");
	});

	it("is touched by a desktop's click too, which gives the checkbox no focus", async () => {
		const { desktop } = await drawDesktop();
		await desktop.click(byId("checkbox"));
		expect([desktop.focused, fieldState()]).toEqual([null, "touched dirty filled"]);
		await desktop.click(byId("words"));
		expect(fieldState()).toBe("touched");
	});

	it("is in use on a desktop while the checkbox has the focus, and touched after", async () => {
		const { desktop } = await drawDesktop();
		await desktop.focus(byId("checkbox"));
		await desktop.press(" ");
		expect(fieldState()).toBe("dirty filled focused");
		await desktop.focus(byId("submit"));
		expect(fieldState()).toBe("touched dirty filled");
	});

	it("isn't in use any more once the checkbox is turned off or goes", async () => {
		const { desktop, rerender } = await drawDesktop();
		await desktop.focus(byId("checkbox"));
		await rerender({ disabled: true });
		expect(fieldState()).toBe("");
		await rerender({ disabled: false });
		await desktop.focus(byId("submit"));
		await desktop.focus(byId("checkbox"));
		await rerender({ hasCheckbox: false });
		expect(fieldState()).not.toContain("focused");
	});

	it("tells its form whether the checkbox is ticked, under the field's name or its own", async () => {
		const { log, rerender } = await drawPhone({ name: "own", value: "yes" });
		await tap("submit");
		await rerender({ field: { name: undefined } });
		await tap("checkbox");
		await tap("submit");
		expect(log).toEqual(['submit {"terms":false}', "true none", 'submit {"own":true}']);
	});

	it("goes back to the default with its form, and tells of no change", async () => {
		const { log } = await drawPhone({ defaultChecked: true });
		await tap("checkbox");
		log.length = 0;
		await tap("reset");
		expect([isOn(), fieldState(), log]).toEqual([true, "touched filled", []]);
	});
});

describe("A checkbox's validation", () => {
	it("finds a required one that isn't ticked as its form is submitted, until it is", async () => {
		const { log } = await drawPhone({ required: true });
		await tap("submit");
		expect([errorText("missing"), log]).toEqual(["Accept them", []]);
		await tap("checkbox");
		await later();
		expect(errorText("missing")).toBeNull();
		await tap("submit");
		expect(log.at(-1)).toBe('submit {"terms":true}');
	});

	it("runs once for a tap with onChange, and for the app's own change", async () => {
		const validate = mustAccept();
		const { rerender } = await drawPhone({
			checked: true,
			field: { validate, validationMode: "onChange" },
		});
		await tap("checkbox");
		expect(errorText()).toBe("Not without them");
		await rerender({ checked: true });
		expect(validate.mock.calls.map(([value]) => value)).toEqual([false, true]);
	});

	it.each(["phone", "desktop"])(
		"runs with onBlur for a tap on a %s, with the new state",
		async (device) => {
			const validate = mustAccept();
			const props = {
				defaultChecked: true,
				field: { validate, validationMode: "onBlur" },
			} as const;
			await (device === "phone" ? drawPhone(props) : drawDesktop(props));
			await tap("checkbox");
			expect(validate.mock.calls.map(([value]) => value)).toEqual([false]);
			expect(errorText()).toBe("Not without them");
		},
	);

	it("waits with onBlur for a desktop's focus to leave", async () => {
		const validate = mustAccept();
		const { desktop } = await drawDesktop({ field: { validate, validationMode: "onBlur" } });
		await desktop.focus(byId("checkbox"));
		await desktop.press(" ");
		await desktop.press(" ");
		expect(validate).not.toHaveBeenCalled();
		await desktop.focus(byId("submit"));
		expect(errorText()).toBe("Not without them");
	});

	it("doesn't run for a change that the app cancels", async () => {
		const validate = mustAccept();
		await drawPhone({
			field: { validate, validationMode: "onChange" },
			onCheckedChange: (_next, details) => details.cancel(),
		});
		await tap("checkbox");
		expect(validate).not.toHaveBeenCalled();
	});
});
