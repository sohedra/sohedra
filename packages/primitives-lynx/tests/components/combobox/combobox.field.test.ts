import { fireEvent } from "@sohedra/svelte-lynx/testing";
import { describe, expect, it, vi } from "vitest";

import { startTransitions } from "../../kit/kit-animations.js";
import {
	byId,
	classesOf,
	type ComboboxFieldProps,
	drawField,
	fieldState,
	isShown,
	tap,
	typed,
} from "../../kit/kit-combobox.js";
import { startDesktop, startPhone } from "../../kit/kit-focus.js";
import { holdTimers, later } from "../../kit/kit-time.js";

holdTimers();

/** The field on a desktop, with the focus on its control. */
async function drawDesktopField(props: ComboboxFieldProps = {}) {
	const page = await drawField(props, "macOS");
	const desktop = startDesktop();
	await desktop.focus(byId(props.isInside ? "trigger" : "input"));
	await later();
	return { ...page, desktop };
}
/** A letter as the keyboard adds it, which leaves the user in the input. */
const input = (value: string) => fireEvent(byId("input"), "input", { value });

describe("A combobox's field on a phone", () => {
	it("is in use while the input has the keyboard, and touched after that", async () => {
		await drawField();
		const phone = startPhone();
		await phone.tap(byId("input"));
		expect(fieldState()).toBe("focused");
		await phone.tap(byId("Berlin"));
		expect(fieldState()).toBe("dirty filled focused");
		await phone.tap(byId("page"));
		expect(fieldState()).toBe("touched dirty filled");
	});

	it("stays in use on taps beside the input, which its keyboard doesn't notice", async () => {
		await drawField({ multiple: true, defaultValue: ["Berlin"] });
		const phone = startPhone();
		await phone.tap(byId("input"));
		for (const part of ["group", "chips", "chip Berlin"]) {
			await phone.tap(byId(part));
			expect([part, fieldState()]).toEqual([part, "filled focused"]);
		}
	});

	it("is in use while the popup with the input in it is open", async () => {
		await drawField({ isInside: true });
		await tap("trigger");
		expect(fieldState()).toBe("focused");
		await tap("Berlin");
		await later();
		expect(fieldState()).toBe("touched dirty filled");
	});

	it("says its state on all its controls, but not on an input in the popup", async () => {
		const { unmount } = await drawField({ defaultValue: "Berlin" });
		for (const part of ["input", "group", "label", "trigger"]) {
			expect(classesOf(part)).toContain("ui-filled");
		}
		unmount();
		await drawField({ defaultValue: "Berlin", isInside: true });
		await tap("trigger");
		expect(classesOf("input")).not.toContain("ui-filled");
		expect(classesOf("trigger")).toContain("ui-filled");
	});

	it("is dirty until the first value is back, whatever is typed meanwhile", async () => {
		await drawField({ defaultValue: "Berlin" });
		await tap("input");
		await input("Berl");
		expect(fieldState()).not.toContain("dirty");
		await tap("Berlin");
		await later();
		expect(fieldState()).not.toContain("dirty");
		await tap("input");
		await tap("Athens");
		await later();
		expect(fieldState()).toContain("dirty");
	});

	it("is dirty until the first values are back, in their order", async () => {
		await drawField({ multiple: true, defaultValue: ["Athens", "Berlin"], defaultOpen: true });
		await tap("Bologna");
		expect(fieldState()).toContain("dirty");
		await tap("Bologna");
		expect(fieldState()).not.toContain("dirty");
		await tap("Athens");
		await tap("Athens");
		expect(fieldState()).toContain("dirty");
	});

	it("opens the keyboard with a tap on Field.Label, for an input beside the popup", async () => {
		await drawField();
		const phone = startPhone();
		await phone.tap(byId("field-label"));
		expect([phone.keyboard, isShown("popup")]).toEqual(["input", false]);
	});

	it("opens with a tap on Field.Label, for an input in the popup", async () => {
		await drawField({ isInside: true });
		await startPhone().tap(byId("field-label"));
		expect([fieldState(), isShown("popup")]).toEqual(["focused", true]);
	});

	it.each([{ field: { disabled: true } }, { isGroupOff: true }])(
		"is off with %o",
		async (props) => {
			const { log } = await drawField(props);
			await tap("input");
			await tap("trigger");
			expect([log, classesOf("input").includes("ui-disabled")]).toEqual([[], true]);
		},
	);
});

describe("A combobox's field on a desktop", () => {
	it("is in use from the trigger's focus on, also once the popup has closed again", async () => {
		const states: string[] = [];
		const { desktop } = await drawDesktopField({ isInside: true });
		expect(fieldState()).toBe("focused");
		await desktop.press("Enter");
		states.push(fieldState());
		await later();
		states.push(fieldState());
		await desktop.press("ArrowDown");
		await desktop.press("Enter");
		await later();
		states.push(fieldState());
		expect(states).toEqual(["focused", "focused", "touched dirty filled focused"]);
		await desktop.focus(byId("submit"));
		await later();
		expect(fieldState()).toBe("touched dirty filled");
	});

	it("is touched as soon as the popup starts to close, though that takes a while to go", async () => {
		const { desktop } = await drawDesktopField({ isInside: true });
		await desktop.press("Enter");
		await later();
		startTransitions();
		await desktop.press("Escape");
		expect(fieldState()).toBe("touched");
		await fireEvent(byId("popup"), "transitionend");
		await later();
		expect([fieldState(), desktop.focused]).toEqual(["touched focused", "trigger"]);
	});

	it("stays in use as the focus goes from the input to a control in the popup", async () => {
		const { desktop } = await drawDesktopField({ isInside: true, remove: () => ({}) });
		await desktop.press("Enter");
		await later();
		await desktop.focus(byId("remove Berlin"));
		await later();
		expect(fieldState()).toBe("focused");
	});

	it("is touched once the focus has left the input", async () => {
		const { desktop } = await drawDesktopField();
		expect(fieldState()).toBe("focused");
		await desktop.focus(byId("submit"));
		await later();
		expect(fieldState()).toBe("touched");
	});

	it("is no more in use once the app takes the focused control away", async () => {
		const { rerender } = await drawDesktopField();
		await rerender({ hasInput: false });
		await later();
		expect(fieldState()).not.toContain("focused");
	});

	it("is no more in use once the focused combobox is turned off", async () => {
		for (const isInside of [false, true]) {
			const { rerender, unmount } = await drawDesktopField({ isInside });
			await rerender({ disabled: true });
			await later();
			expect(fieldState()).not.toContain("focused");
			unmount();
		}
	});

	it("gives the control the focus with a click on Field.Label", async () => {
		for (const isInside of [false, true]) {
			const { desktop, unmount } = await drawDesktopField({ isInside });
			await desktop.focus(byId("submit"));
			await desktop.click(byId("field-label"));
			await later();
			expect(desktop.focused).toBe(isInside ? "trigger" : "input");
			unmount();
		}
	});
});

describe("A combobox's validation", () => {
	const noBerlin = (value: unknown) => (value === "Berlin" ? "Not Berlin" : null);

	it("runs as a value is taken with `onChange`, and gets the value", async () => {
		const validate = vi.fn(noBerlin);
		await drawField({ field: { validationMode: "onChange", validate } });
		await tap("input");
		await tap("Berlin");
		await later();
		expect([byId("error").text, fieldState()]).toEqual(["Not Berlin", "dirty filled invalid"]);
		expect(classesOf("input")).toContain("ui-invalid");
		expect(validate).toHaveBeenLastCalledWith("Berlin", expect.anything());
		await tap("input");
		await tap("Athens");
		await later();
		expect(isShown("error")).toBe(false);
	});

	it.each([false, true])(
		"runs once as the user leaves with `onBlur`, the input in the popup: %s",
		async (isInside) => {
			const validate = vi.fn(noBerlin);
			await drawField({
				isInside,
				defaultValue: "Berlin",
				field: { validationMode: "onBlur", validate },
			});
			const phone = startPhone();
			await phone.tap(byId(isInside ? "trigger" : "input"));
			expect(validate).not.toHaveBeenCalled();
			await phone.tap(byId("page"));
			await later();
			expect([validate.mock.calls.length, byId("error").text]).toEqual([1, "Not Berlin"]);
		},
	);

	it("runs once as a desktop's popup closes, and not as the focus goes in it", async () => {
		const validate = vi.fn(noBerlin);
		const { desktop } = await drawDesktopField({
			isInside: true,
			defaultValue: "Berlin",
			field: { validationMode: "onBlur", validate },
		});
		await desktop.press("Enter");
		await later();
		expect(validate).not.toHaveBeenCalled();
		await desktop.press("Escape");
		await later();
		expect(validate).toHaveBeenCalledTimes(1);
	});
});

describe("A combobox in a form", () => {
	/** What the form gives the app for the combobox. */
	async function submitted(props: ComboboxFieldProps) {
		const { log } = await drawField(props);
		await tap("submit");
		return log.find((entry) => entry.startsWith("submit"))?.slice("submit ".length);
	}

	it.each([
		{ what: "its value", props: { defaultValue: "Berlin" }, gives: '{"city":"Berlin"}' },
		{
			what: "its values",
			props: { multiple: true, defaultValue: ["Berlin", "Athens"] },
			gives: '{"city":["Berlin","Athens"]}',
		},
		{
			what: "what itemToStringValue makes of each",
			props: {
				multiple: true,
				defaultValue: ["Berlin", "Athens"],
				itemToStringValue: (city: unknown) => String(city).slice(0, 2),
			},
			gives: '{"city":["Be","At"]}',
		},
		{
			what: "the value of an object that has a label",
			props: { defaultValue: { value: "BER", label: "Berlin" } },
			gives: '{"city":"BER"}',
		},
		{
			what: "nothing while it is off",
			props: { disabled: true, defaultValue: "Berlin" },
			gives: "{}",
		},
		{ what: "no text without a value", props: { defaultInputValue: "Ber" }, gives: '{"city":""}' },
	])("gives $what", async ({ props, gives }) => {
		expect(await submitted(props as ComboboxFieldProps)).toBe(gives);
	});

	it("goes by its own name without a field's", async () => {
		expect(
			await submitted({ name: "home", field: { name: undefined }, defaultValue: "Berlin" }),
		).toBe('{"home":"Berlin"}');
	});

	it("holds the form back while a value is required, and leads there", async () => {
		const { log } = await drawField({ required: true });
		const phone = startPhone();
		await phone.tap(byId("submit"));
		expect([log, phone.keyboard]).toEqual([[], "input"]);
		expect(fieldState()).toContain("invalid");
		await phone.tap(byId("input"));
		await phone.tap(byId("Berlin"));
		await later();
		await phone.tap(byId("submit"));
		expect(log).toContain('submit {"city":"Berlin"}');
	});

	it("leads to the trigger while the input is in the popup, on a desktop", async () => {
		const { log, desktop } = await drawDesktopField({ isInside: true, required: true });
		await desktop.focus(byId("submit"));
		await desktop.press("Enter");
		await later();
		expect([log, desktop.focused]).toEqual([[], "trigger"]);
	});

	it("doesn't hold the form back while it is read-only", async () => {
		expect(await submitted({ required: true, readOnly: true })).toBeDefined();
	});

	it("goes back to its default with the form, text and all, without telling of a change", async () => {
		const { log } = await drawField({ defaultValue: "Berlin" });
		await tap("input");
		await tap("Athens");
		await later();
		log.length = 0;
		await tap("reset");
		await later();
		expect([typed(), log]).toEqual(["Berlin", []]);
		expect(fieldState()).not.toContain("dirty");
	});

	it("shows the server's error until the user takes another value", async () => {
		await drawField({ defaultValue: "Berlin", form: { errors: { city: "Unknown city" } } });
		expect(byId("error").text).toBe("Unknown city");
		await tap("input");
		await tap("Athens");
		await later();
		expect(isShown("error")).toBe(false);
	});
});

describe("Enter in the input of a form", () => {
	const submits = (log: readonly string[]) => log.filter((entry) => entry.startsWith("submit"));

	it("submits nothing while it is still held after it took an item", async () => {
		const { log, desktop } = await drawDesktopField();
		await desktop.press("ArrowDown");
		await desktop.press("Enter");
		await later();
		await desktop.press("Enter", { repeat: true });
		expect([typed(), submits(log)]).toEqual(["Ankara", []]);
	});

	it("submits once with a closed list, on a phone and on a desktop", async () => {
		const { log, unmount } = await drawField({ defaultValue: "Berlin" });
		expect(byId("input").attribute("confirm-type")).toBe("go");
		await fireEvent(byId("input"), "confirm", { value: "Berlin" });
		expect(submits(log)).toEqual(['submit {"city":"Berlin"}']);
		unmount();
		const { log: other, desktop } = await drawDesktopField({ defaultValue: "Berlin" });
		await desktop.press("Enter");
		expect(submits(other)).toEqual(['submit {"city":"Berlin"}']);
	});

	it("submits with an open list without a highlight, which it closes", async () => {
		const { log, desktop } = await drawDesktopField({ defaultValue: "Berlin" });
		await desktop.type("x");
		await desktop.press("Enter");
		await later();
		expect([submits(log), isShown("popup")]).toEqual([['submit {"city":"Berlin"}'], false]);
	});

	it.each([false, true])("submits nothing as it takes an item, read-only: %s", async (readOnly) => {
		const { log, desktop } = await drawDesktopField({ readOnly });
		await desktop.press("ArrowDown");
		await later();
		await desktop.press("Enter");
		await later();
		expect([submits(log), typed()]).toEqual([[], readOnly ? "" : "Ankara"]);
	});

	it("submits nothing as it ends a text that an input method composes", async () => {
		const { log, desktop } = await drawDesktopField();
		await fireEvent(byId("input"), "input", { value: "bo", isComposing: true });
		await desktop.press("Enter");
		expect(submits(log)).toEqual([]);
	});

	it("submits nothing from a phone's read-only list, on a highlighted item", async () => {
		const { log } = await drawField({ readOnly: true, defaultValue: "Berlin" });
		await tap("input");
		await fireEvent(byId("input"), "confirm", { value: "Berlin" });
		expect([submits(log), isShown("popup")]).toEqual([[], true]);
	});

	it("submits nothing from an input in the popup, which only searches", async () => {
		const { log } = await drawField({ isInside: true, defaultValue: "Berlin" });
		await tap("trigger");
		expect(byId("input").attribute("confirm-type")).toBe("done");
		await input("zz");
		await fireEvent(byId("input"), "confirm", { value: "zz" });
		await later();
		expect([submits(log), isShown("popup")]).toEqual([[], false]);
	});
});
