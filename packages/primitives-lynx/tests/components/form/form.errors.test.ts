import { userEvent } from "@sohedra/svelte-lynx/testing";
import { describe, expect, it } from "vitest";

import { classesOf, enter, errorText, write } from "../../kit/kit-field.js";
import { drawPhone, fill } from "../../kit/kit-form.js";
import { byId, tap } from "../../kit/kit-screen.js";
import { holdTimers, later } from "../../kit/kit-time.js";

holdTimers();

const errors = () => [errorText("name-error"), errorText("email-error")];

describe("The errors that an app gives a form", () => {
	it("show at their fields until those change, each by itself", async () => {
		await drawPhone({ errors: { name: "Taken", email: ["Too long", "Taken"], other: "No" } });
		expect(errors()).toEqual(["Taken", "Too long\nTaken"]);
		expect(classesOf("name")).toContain("ui-invalid");
		await userEvent.type(byId("name"), "A");
		await later();
		expect(errors()).toEqual([null, "Too long\nTaken"]);
		expect(classesOf("name")).not.toContain("ui-invalid");
	});

	it("stay gone when the app renders again, and come with new ones", async () => {
		const given = { name: "Taken" };
		const { rerender } = await drawPhone({ errors: given });
		await userEvent.type(byId("name"), "A");
		await later();
		await rerender({ errors: given, off: ["terms"] });
		expect(errors()[0]).toBeNull();
		await rerender({ errors: { ...given } });
		expect(errors()[0]).toBe("Taken");
	});

	it("block a submit of the same values, but not of others", async () => {
		const { log, rerender } = await drawPhone();
		await fill(log);
		await tap("submit");
		await rerender({ errors: { email: "Taken" } });
		await tap("submit");
		expect(log).toHaveLength(1);
		await userEvent.type(byId("name"), "m");
		log.length = 0;
		await tap("submit");
		expect(log).toHaveLength(1);
	});
});

describe("The user as a server's errors come", () => {
	it("is led to the first field that has one, once", async () => {
		const { log, phone, rerender } = await drawPhone();
		await fill(log);
		await tap("submit");
		phone.moves.length = 0;
		await rerender({ errors: { terms: "Read them", email: "Taken" } });
		await later();
		expect(phone.moves).toEqual(["keyboard:email"]);
		await rerender({ errors: { terms: "Read them" } });
		await later();
		expect(phone.moves).toHaveLength(1);
	});

	it("stays where they type on meanwhile", async () => {
		const { log, phone, rerender } = await drawPhone();
		await fill(log);
		await tap("submit");
		await enter("name");
		await write("Adam", "name");
		phone.moves.length = 0;
		await rerender({ errors: { email: "Taken" } });
		await later();
		expect([phone.moves, errors()[1]]).toEqual([[], "Taken"]);
	});

	it("stays where they are when nothing was submitted", async () => {
		const { phone, rerender } = await drawPhone();
		await rerender({ errors: { email: "Taken" } });
		await later();
		expect(phone.moves).toEqual([]);
	});
});
