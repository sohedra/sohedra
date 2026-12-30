import { describe, expect, it, vi } from "vitest";

import { startDesktop, startPhone } from "../../kit/kit-focus.js";
import {
	at,
	byId,
	classesOf,
	drawForm,
	fieldState,
	finger,
	isShown,
	shown,
	swipe,
	tap,
	type SliderFormProps,
} from "../../kit/kit-slider.js";
import { holdTimers, later } from "../../kit/kit-time.js";

holdTimers();

const quiet = (value: unknown) => (Number([value].flat().at(-1)) > 50 ? "Too loud" : null);

async function drawDesktopForm(props: SliderFormProps = {}) {
	const page = await drawForm(props, "macOS");
	const desktop = startDesktop();
	await desktop.focus(byId("thumb-0"));
	return { ...page, desktop };
}

describe("A slider in a Field", () => {
	it("is in use on a phone while a finger holds it, and touched after that", async () => {
		await drawForm({ defaultValue: 20 });
		expect(fieldState()).toBe("");
		await finger("touchstart", 30);
		expect(fieldState()).toBe("dirty focused");
		await finger("touchend", 30);
		await later();
		expect(fieldState()).toBe("touched dirty");
		expect(classesOf("track")).toContain("ui-touched");
		await swipe([20]);
		await later();
		expect(fieldState()).toBe("touched");
	});

	it("is in use on a desktop while a thumb has the focus, from one to the next", async () => {
		const { desktop } = await drawDesktopForm({ defaultValue: [20, 40] });
		await later();
		expect(fieldState()).toBe("focused");
		await desktop.focus(byId("thumb-1"));
		await later();
		expect(fieldState()).toBe("focused");
		await desktop.focus(null);
		await later();
		expect(fieldState()).toBe("touched");
	});

	it.each([{ disabled: true }, { isShown: false }])(
		"isn't in use any more with %o under the finger or the focus",
		async (props) => {
			const { rerender } = await drawForm();
			await finger("touchstart", 30);
			await rerender(props);
			expect(fieldState()).not.toContain("focused");
		},
	);

	it("lets go of a focused thumb that is disabled, and not of another", async () => {
		const { rerender } = await drawDesktopForm({ defaultValue: [20, 40] });
		await rerender({ thumbsOwn: [{}, { disabled: true }] });
		expect(fieldState()).toBe("focused");
		await rerender({ thumbsOwn: [{ disabled: true }] });
		expect(fieldState()).toBe("");
	});

	it.each([
		{ what: "the field", props: { field: { disabled: true } } },
		{ what: "the fieldset", props: { isGroupOff: true } },
		{ what: "a fieldset without a field", props: { isGroupOff: true, hasField: false } },
	])("is off with $what", async ({ props }) => {
		const { log } = await drawForm({ defaultValue: 20, ...props });
		await swipe([50]);
		await tap("submit");
		expect(log).toEqual(["submit {}"]);
	});

	it("is checked once with each change in onChange mode", async () => {
		const validate = vi.fn(quiet);
		await drawForm({ field: { validationMode: "onChange", validate } });
		await swipe([40, 60]);
		await later();
		expect(validate.mock.calls.map(([value]) => value)).toEqual([40, 60]);
		expect(byId("error").text).toBe("Too loud");
	});

	it("is checked as the finger goes in onBlur mode, once", async () => {
		const validate = vi.fn(quiet);
		await drawForm({ defaultValue: [10], field: { validationMode: "onBlur", validate } });
		await finger("touchstart", 60);
		await finger("touchmove", 70);
		await later();
		expect(validate).not.toHaveBeenCalled();
		await finger("touchend", 70);
		await later();
		expect(validate.mock.calls.map(([value]) => value)).toEqual([[70]]);
		expect(byId("error").text).toBe("Too loud");
	});

	it("is checked once also when the finger was faster than Lynx measures", async () => {
		const validate = vi.fn(quiet);
		await drawForm({ field: { validationMode: "onBlur", validate } });
		const up = () => finger("touchend", 60);
		await Promise.all([finger("touchstart", 60), up(), up()]);
		await later();
		expect(validate.mock.calls.map(([value]) => value)).toEqual([60]);
	});

	it("is touched by a key", async () => {
		const { desktop } = await drawDesktopForm();
		await desktop.press("ArrowRight");
		expect(fieldState()).toBe("touched dirty focused");
	});

	it("isn't checked in onBlur mode while the mouse goes to the thumb that has the focus", async () => {
		const validate = vi.fn(quiet);
		const { desktop } = await drawDesktopForm({ field: { validationMode: "onBlur", validate } });
		await desktop.hold(byId("knob-0"), at(0));
		await desktop.drag(byId("page"), at(30));
		await desktop.release(byId("page"), at(30));
		await later();
		expect(validate).not.toHaveBeenCalled();
		await desktop.focus(null);
		await later();
		expect(validate).toHaveBeenCalledOnce();
	});

	it("takes the user to its thumb from a click on its label", async () => {
		const { desktop } = await drawDesktopForm();
		await desktop.focus(null);
		await desktop.click(byId("label"));
		expect(desktop.focused).toBe("thumb-0");
	});

	it("takes the user to none of a range's thumbs from a click on its label", async () => {
		const { desktop } = await drawDesktopForm({ value: [20, 40] });
		await desktop.focus(null);
		await desktop.click(byId("label"));
		expect(desktop.focused).toBeNull();
	});

	it("does nothing for a tap on its label on a phone, which focuses no view", async () => {
		const { log } = await drawForm();
		const phone = startPhone();
		await phone.tap(byId("label"));
		expect(phone.moves).toEqual([]);
		expect(log).toEqual([]);
	});
});

describe("A slider in a form", () => {
	it.each([
		{ defaultValue: 20, sent: "20" },
		{ defaultValue: [20, 140], sent: "[20,100]" },
	])("gives $sent", async ({ defaultValue, sent }) => {
		const { log } = await drawForm({ defaultValue });
		await tap("submit");
		expect(log).toEqual([`submit {"volume":${sent}}`]);
	});

	it("gives its value under its own name in a field without one", async () => {
		const { log } = await drawForm({ field: { name: undefined }, name: "loud" });
		await tap("submit");
		expect(log).toEqual(['submit {"loud":0}']);
	});

	it("goes back to its default with the form, without telling of a change", async () => {
		const { log } = await drawForm({ defaultValue: [20, 60] });
		await swipe([80]);
		expect(shown()).toBe("20 – 80");
		log.length = 0;
		await tap("reset");
		await later();
		expect(shown()).toBe("20 – 60");
		expect(fieldState()).not.toMatch(/dirty|valid/);
		expect(log).toEqual([]);
	});

	it("shows the server's error until its value changes", async () => {
		await drawForm({ defaultValue: 20, form: { errors: { volume: "Broken" } } });
		expect(byId("error").text).toBe("Broken");
		await swipe([30]);
		expect(isShown("error")).toBe(false);
	});

	it("takes the user of a desktop to its thumb when it holds the form back", async () => {
		const { log, desktop } = await drawDesktopForm({
			defaultValue: 80,
			field: { validate: quiet },
		});
		await desktop.focus(null);
		await desktop.click(byId("submit"));
		await later();
		expect(desktop.focused).toBe("thumb-0");
		expect(log).toEqual([]);
	});
});
