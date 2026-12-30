import { userEvent } from "@sohedra/svelte-lynx/testing";
import { describe, expect, it, vi } from "vitest";

import { confirm, enter, errorText, isShown, write } from "../../kit/kit-field.js";
import { drawDesktop, drawPhone, fill } from "../../kit/kit-form.js";
import { byId, tap } from "../../kit/kit-screen.js";
import { holdTimers, later } from "../../kit/kit-time.js";

holdTimers();

const SENT = 'submit {"name":"Ada","email":"a@b.c","terms":true}';

describe("A form that is submitted", () => {
	it("gives onFormSubmit the values by the names of its fields, for each way to ask", async () => {
		const { log, details, api } = await drawPhone();
		await fill(log);
		await tap("submit");
		await enter("email");
		await confirm("a@b.c", "email");
		api.submit();
		expect(log).toEqual([SENT, SENT, SENT]);
		expect(details.map(({ reason }) => reason)).toEqual(["none", "none", "none"]);
		expect(details.map(({ event }) => (event as { type?: string } | undefined)?.type)).toEqual([
			"tap",
			"confirm",
			undefined,
		]);
	});

	it("is by Enter and Space on a desktop's submit button, and by Enter in a text field", async () => {
		const { log, desktop } = await drawDesktop();
		await fill(log);
		await desktop.focus(byId("submit"));
		await desktop.press("Enter");
		await desktop.press("Enter", { repeat: true });
		await desktop.press(" ");
		await desktop.focus(byId("name"));
		await desktop.press("Enter");
		expect(log).toEqual([SENT, SENT, SENT]);
	});

	it("isn't by a button without a type", async () => {
		const { log } = await drawPhone();
		await fill(log);
		await tap("other");
		expect(log).toEqual([]);
	});

	it("leaves out the fields that are off or have gone, wrong or not", async () => {
		const { log } = await drawPhone({ off: ["name"], order: ["name", "email"] });
		await tap("submit");
		expect(log).toEqual(['submit {"email":"a@b.c"}']);
	});

	it("takes a field in again that is turned on", async () => {
		const { log, rerender } = await drawPhone({ off: ["name"], order: ["name"] });
		await rerender({ off: [] });
		await tap("submit");
		expect([log, errorText("name-missing")]).toEqual([[], "Enter a name"]);
	});

	it("is none of an app that has nothing to do then", async () => {
		await drawPhone({ onFormSubmit: undefined, order: ["email"] });
		await tap("submit");
		expect(errorText("email-error")).toBeNull();
	});
});

describe("The confirm key in a form", () => {
	it("submits a form without a submit button, whatever its other buttons are", async () => {
		const { log } = await drawPhone({ hasSubmit: false, isOtherOff: true });
		await fill(log);
		await confirm("Ada", "name");
		expect(log).toEqual([SENT]);
	});

	it("goes by the first of two submit buttons", async () => {
		const { log, rerender } = await drawPhone({ hasSecond: true, isSubmitOff: true });
		await fill(log);
		await confirm("Ada", "name");
		expect(log).toEqual([]);
		await tap("second");
		expect(log).toEqual([SENT]);
		await rerender({ isSubmitOff: false, isSecondOff: true });
		await confirm("Ada", "name");
		expect(log).toEqual([SENT, SENT]);
		await rerender({ hasSubmit: false });
		await confirm("Ada", "name");
		expect(log).toEqual([SENT, SENT]);
		await rerender({ hasSubmit: true });
		await confirm("Ada", "name");
		expect(log).toEqual([SENT, SENT, SENT]);
	});

	it("submits nothing while the submit button is off, and shows its own field's mistake", async () => {
		const { log, api, rerender } = await drawPhone({ isSubmitOff: true });
		await fill(log);
		await enter("email");
		await write("ab", "email");
		log.length = 0;
		await confirm("ab", "email");
		await later();
		expect([log, errorText("email-error")]).toEqual([[], "Not an address"]);
		await write("ab@", "email");
		log.length = 0;
		await rerender({ isSubmitOff: false });
		await confirm("ab@", "email");
		expect(log).toHaveLength(1);
		await rerender({ isSubmitOff: true });
		api.submit();
		expect(log).toHaveLength(2);
	});
});

describe("A form with a mistake", () => {
	it("submits nothing and shows every mistake", async () => {
		const { log } = await drawPhone();
		await write("ab", "email");
		log.length = 0;
		await tap("submit");
		expect(log).toEqual([]);
		expect(["name-missing", "email-error", "terms-missing"].map((id) => errorText(id))).toEqual([
			"Enter a name",
			"Not an address",
			"Accept the terms",
		]);
	});

	it("leads the user to the first one on the page, also once the fields have moved", async () => {
		const { phone, rerender } = await drawPhone();
		await tap("submit");
		expect(phone.moves).toEqual(["keyboard:name"]);
		await rerender({ order: ["terms", "email", "name"] });
		await tap("submit");
		expect(phone.moves.at(-1)).toBe("reader:terms");
	});

	it("gives it a desktop's focus", async () => {
		const { desktop } = await drawDesktop({ order: ["terms", "name"] });
		await desktop.focus(byId("submit"));
		await desktop.press("Enter");
		expect(desktop.focused).toBe("terms");
	});

	it("isn't submitted while the app calls a field invalid, whatever its validator says", async () => {
		const { log, rerender } = await drawPhone({ order: ["email"], invalid: ["email"] });
		await tap("submit");
		expect(log).toEqual([]);
		await rerender({ invalid: [] });
		await tap("submit");
		expect(log).toHaveLength(1);
	});

	it("doesn't move the user as they mend one of two mistakes", async () => {
		const { phone } = await drawPhone();
		await tap("submit");
		phone.moves.length = 0;
		await userEvent.type(byId("name"), "Ada");
		await later();
		expect([phone.moves, isShown("terms-missing")]).toEqual([[], true]);
	});
});

describe("A form's validators", () => {
	it("get the values of the other fields as they are", async () => {
		const validateEmail = vi.fn((_value: unknown, values: Record<string, unknown>) =>
			values.name === "Ada" ? "Not Ada" : null,
		);
		const { log } = await drawPhone({ validateEmail, order: ["name", "email"] });
		await userEvent.type(byId("name"), "Ada");
		await tap("submit");
		expect(errorText("email-error")).toBe("Not Ada");
		await userEvent.type(byId("name"), "m");
		log.length = 0;
		await tap("submit");
		expect(log).toEqual(['submit {"name":"Adam","email":"a@b.c"}']);
	});

	it("don't hold a submit up while they wait, but do once they have found a mistake", async () => {
		const validateEmail = async () => "Taken";
		const { log } = await drawPhone({ validateEmail, order: ["email"], validationMode: "onBlur" });
		await tap("submit");
		expect(log).toHaveLength(1);
		await later();
		expect(errorText("email-error")).toBe("Taken");
		await tap("submit");
		expect(log).toHaveLength(1);
	});
});

describe("A form's own actions", () => {
	it("validate every field, or the named one, without submitting or moving the user", async () => {
		const { api, log, phone } = await drawPhone();
		api.validate("terms");
		await later();
		expect([isShown("terms-missing"), isShown("name-missing")]).toEqual([true, false]);
		api.validate("no such field");
		api.validate();
		await later();
		expect(isShown("name-missing")).toBe(true);
		expect([log, phone.moves]).toEqual([[], []]);
	});
});
