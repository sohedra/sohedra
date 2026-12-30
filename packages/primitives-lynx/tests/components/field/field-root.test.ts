import { userEvent } from "@sohedra/svelte-lynx/testing";
import { describe, expect, it, vi } from "vitest";

import {
	byId,
	classesOf,
	drawDesktop,
	drawPhone,
	enter,
	errorText,
	fieldState,
	having,
	leave,
	write,
} from "../../kit/kit-field.js";
import { holdTimers, later } from "../../kit/kit-time.js";

holdTimers();

const PARTS = ["field", "label", "input", "hint"];

describe("A field's state", () => {
	it("starts empty, and only filled with a default value", async () => {
		const { unmount } = await drawPhone();
		expect(fieldState()).toBe("");
		unmount();
		await drawPhone({ input: { defaultValue: "ada@b.c" } });
		expect(fieldState()).toBe("filled");
	});

	it("follows the user into the text field, through its text and out again", async () => {
		await drawPhone();
		await enter();
		expect(fieldState()).toBe("focused");
		await write("a");
		expect(fieldState()).toBe("dirty filled focused");
		await leave("a");
		expect(fieldState()).toBe("touched dirty filled");
		await enter();
		await write("");
		expect(fieldState()).toBe("touched focused");
	});

	it("is on each part as a class, and gone from it again", async () => {
		await drawPhone({ field: { validationMode: "onBlur" } });
		await enter();
		await write("a");
		for (const name of ["ui-focused", "ui-dirty", "ui-filled"]) {
			expect(having(name, PARTS)).toEqual(PARTS);
		}
		await leave("a");
		expect(having("ui-focused", PARTS)).toEqual([]);
		expect(having("ui-touched", PARTS)).toEqual(PARTS);
		expect(having("ui-valid", PARTS)).toEqual(PARTS);
	});

	it("reaches the app's own class function on the text field", async () => {
		await drawPhone({ input: { required: true }, field: { validationMode: "onBlur" } });
		await enter();
		expect(classesOf("input")).toContain("is-used");
		await write("a");
		await write("");
		await leave("");
		expect(classesOf("input")).toContain("is-wrong");
	});

	it("is what the app says with touched, dirty and invalid, whatever the user does", async () => {
		const { rerender } = await drawPhone({ field: { touched: false, dirty: false } });
		await userEvent.type(byId("input"), "a");
		expect(fieldState()).toBe("filled");
		await rerender({ field: { touched: true, dirty: true, invalid: true } });
		expect(fieldState()).toBe("touched dirty filled invalid");
		expect(having("ui-invalid", PARTS)).toEqual(PARTS);
	});
});

describe("A field's first value", () => {
	it("is what makes it clean again, also when the app puts it back", async () => {
		const { rerender } = await drawPhone({ value: "one" });
		await rerender({ value: "two" });
		expect(fieldState()).toBe("dirty filled");
		await write("one");
		expect(fieldState()).toBe("filled");
	});

	it("stays the one it had when its text field comes back with another text", async () => {
		const { rerender } = await drawPhone({ input: { defaultValue: "one" } });
		await write("two");
		await rerender({ hasInput: false });
		await rerender({ hasInput: true });
		expect(fieldState()).toBe("dirty filled");
		await write("three");
		expect(fieldState()).toBe("dirty filled");
		await write("one");
		expect(fieldState()).toBe("filled");
	});
});

describe("A disabled field", () => {
	it.each([{ field: { disabled: true } }, { isGroupOff: true }])(
		"is off with all its parts with %o",
		async (props) => {
			const { rerender } = await drawPhone(props);
			expect(having("ui-disabled", PARTS)).toEqual(PARTS);
			expect(byId("input").attribute("disabled")).toBe(true);
			await rerender({ field: {}, isGroupOff: false });
			expect(having("ui-disabled", PARTS)).toEqual([]);
			expect(byId("input").attribute("disabled")).toBe(false);
		},
	);

	it("shows no error of its own, but the invalid state that the app gives", async () => {
		const field = { validationMode: "onBlur", validate: () => "Taken" } as const;
		const { rerender } = await drawPhone({ field });
		await userEvent.type(byId("input"), "a");
		expect(errorText()).toBe("Taken");
		await rerender({ field: { ...field, disabled: true } });
		await later();
		expect([errorText(), fieldState()]).toEqual([null, "touched dirty filled disabled"]);
		await rerender({ field: { ...field, disabled: true, invalid: true } });
		expect(fieldState()).toContain("invalid");
	});

	it("isn't in use any more when it is turned off under the user", async () => {
		const { rerender } = await drawPhone();
		await enter();
		await rerender({ field: { disabled: true } });
		expect(fieldState()).toBe("disabled");
		await rerender({ field: {} });
		expect(fieldState()).toBe("");
	});

	it("isn't in use any more when its text field goes under the user", async () => {
		const { rerender } = await drawPhone();
		await enter();
		await rerender({ hasInput: false });
		expect(fieldState()).toBe("");
	});
});

describe("A field on a desktop", () => {
	it("follows the focus and the keys as on a phone", async () => {
		const { desktop } = await drawDesktop({ field: { validationMode: "onBlur" } });
		await desktop.click(byId("input"));
		expect(fieldState()).toBe("focused");
		await desktop.type("ada");
		await desktop.click(byId("submit"));
		expect(fieldState()).toBe("touched dirty filled valid");
	});

	it("isn't left when a part beside it that keeps the focus there is clicked", async () => {
		const { desktop } = await drawDesktop({ value: "ada" });
		await desktop.click(byId("input"));
		await desktop.click(byId("clear"));
		expect([desktop.focused, fieldState()]).toEqual(["input", "dirty focused"]);
	});
});

it("A field is validated with the value it has when its app asks for it", async () => {
	const validate = vi.fn(() => "Taken");
	const { api } = await drawPhone({ value: "ada", field: { validate } });
	api.validate();
	await later();
	expect(validate).toHaveBeenCalledExactlyOnceWith("ada", {});
	expect(errorText()).toBe("Taken");
});
