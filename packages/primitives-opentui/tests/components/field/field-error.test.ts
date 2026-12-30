import type { ComponentProps } from "svelte";
import { describe, expect, it } from "vitest";

import { drawScreen } from "../../kit/kit-screen.svelte.js";
import FieldApp from "./fixtures/field-app.svelte";

async function draw(props: ComponentProps<typeof FieldApp> = {}) {
	const screen = await drawScreen(FieldApp, props);
	return {
		...screen,
		error: () => screen.linesOf("error"),
		validate: () => screen.act(screen.app.validate),
	};
}

const refusing = { validate: () => ["Too short", "No @"] };

describe("Field.Error", () => {
	it("isn't there while nothing is wrong", async () => {
		const { find } = await draw();
		expect(find("error")).toBeUndefined();
	});

	it("shows each message of validate on a line of its own, and goes once the value is right", async () => {
		let messages = ["Too short", "No @"];
		const { validate, error } = await draw({ field: { validate: () => messages } });
		await validate();
		expect(error()).toEqual(["Too short", "No @"]);
		messages = ["No @"];
		await validate();
		expect(error()).toEqual(["No @"]);
		messages = [];
		await validate();
		expect(error()).toBeNull();
	});

	describe("match", () => {
		const message = "Enter an address";

		it("shows its own words for the rule it names alone", async () => {
			const { props, validate, act, error } = await draw({
				field: refusing,
				control: { required: true },
				error: { match: "valueMissing" },
				message,
			});
			await validate();
			expect(error()).toEqual(["Enter an address"]);
			props.value = "a";
			await act();
			await validate();
			expect(error()).toBeNull();
			props.error = { match: "customError" };
			props.message = undefined;
			await act();
			expect(error()).toEqual(["Too short", "No @"]);
		});

		it("shows it always when it is true, for a library that decides itself", async () => {
			const { error } = await draw({ error: { match: true }, message });
			expect(error()).toEqual(["Enter an address"]);
		});

		it("is as none when it is false", async () => {
			const { validate, error } = await draw({ field: refusing, error: { match: false } });
			expect(error()).toBeNull();
			await validate();
			expect(error()).toEqual(["Too short", "No @"]);
		});
	});

	describe("errors", () => {
		it("shows the texts and the messages given, but for empty ones", async () => {
			const { props, act, error } = await draw({
				error: { errors: ["Taken", "", { message: "Too long" }, {}] },
			});
			expect(error()).toEqual(["Taken", "Too long"]);
			props.error = { errors: [{ message: "" }] };
			await act();
			expect(error()).toBeNull();
		});

		it("stand in for match, and for the field's and the form's own errors", async () => {
			const { props, act, validate, error } = await draw({
				inForm: true,
				form: { errors: { address: "From the server" } },
				field: { name: "address", ...refusing },
				error: { errors: ["From the app"], match: "valueMissing" },
			});
			await validate();
			expect(error()).toEqual(["From the app"]);
			props.error = { errors: [] };
			await act();
			expect(error()).toBeNull();
		});

		it("don't show while the field is disabled", async () => {
			const { error } = await draw({ field: { disabled: true }, error: { errors: ["Taken"] } });
			expect(error()).toBeNull();
		});
	});

	describe("the form's errors", () => {
		const inForm = (address: string | string[]) => ({
			inForm: true,
			form: { errors: { address } },
		});

		it("show for the field's name, a line each", async () => {
			const { error } = await draw({
				...inForm(["Taken", "Too long"]),
				field: { name: "address" },
			});
			expect(error()).toEqual(["Taken", "Too long"]);
		});

		it("show for the control's own name in a field without one", async () => {
			const { error } = await draw({ ...inForm("Taken"), control: { name: "address" } });
			expect(error()).toEqual(["Taken"]);
		});

		it("don't show for a name that every object has, or an empty list", async () => {
			const { error, find } = await draw({ ...inForm([]), field: { name: "toString" } });
			expect(find("error")).toBeUndefined();
			const empty = await draw({ ...inForm([]), field: { name: "address" } });
			expect(empty.error()).toBeNull();
			expect(error()).toBeNull();
		});

		it("leave an error with a rule of its own to that rule", async () => {
			const { validate, error } = await draw({
				...inForm("Taken"),
				field: { name: "address", ...refusing },
				error: { match: "customError" },
			});
			expect(error()).toBeNull();
			await validate();
			expect(error()).toEqual(["Too short", "No @"]);
		});
	});
});
