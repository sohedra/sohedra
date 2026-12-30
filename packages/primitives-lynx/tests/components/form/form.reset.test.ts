import { userEvent } from "@sohedra/svelte-lynx/testing";
import { describe, expect, it } from "vitest";

import { classesOf, errorText } from "../../kit/kit-field.js";
import { drawPhone } from "../../kit/kit-form.js";
import { byId, tap } from "../../kit/kit-screen.js";
import { holdTimers, later } from "../../kit/kit-time.js";

holdTimers();

describe("A form that is reset", () => {
	it("has every default back, tells of no change, and shows no mistake", async () => {
		const { log } = await drawPhone();
		await tap("submit");
		await userEvent.type(byId("email"), "d");
		await tap("terms");
		log.length = 0;
		await tap("reset");
		await later();
		expect([byId("name").text, byId("email").text]).toEqual(["", "a@b.c"]);
		expect(classesOf("terms")).toContain("ui-unchecked");
		expect(errorText("name-missing")).toBeNull();
		for (const id of ["name", "email", "terms"]) {
			expect(classesOf(id)).not.toContain("ui-dirty");
			expect(classesOf(id)).not.toContain("ui-invalid");
		}
		expect(log).toEqual([]);
	});

	it("shows none of the app's errors any more", async () => {
		const { api } = await drawPhone({ errors: { email: "Taken" } });
		api.reset();
		await later();
		expect(errorText("email-error")).toBeNull();
	});

	it("submits the defaults, and finds what is missing again", async () => {
		const { log } = await drawPhone();
		await userEvent.type(byId("name"), "Ada");
		await tap("terms");
		await tap("reset");
		log.length = 0;
		await tap("submit");
		expect([log, errorText("name-missing")]).toEqual([[], "Enter a name"]);
	});
});
