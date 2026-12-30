import { describe, expect, it } from "vitest";

import { drawPhone, write } from "../../kit/kit-field.js";
import { holdTimers, later } from "../../kit/kit-time.js";

holdTimers();

describe("Field.Validity", () => {
	it("tells which rule the value breaks, with its messages, the value and the first one", async () => {
		const { api } = await drawPhone({
			input: { required: true, defaultValue: "a" },
			field: {
				validationMode: "onChange",
				validate: (value) => (value === "ab" ? ["Taken", "Too short"] : null),
			},
		});
		expect(api.validity()).toMatchObject({ validity: { valid: null }, error: "", errors: [] });
		await write("ab");
		expect(api.validity()).toMatchObject({
			validity: { valid: false, customError: true, valueMissing: false },
			error: "Taken",
			errors: ["Taken", "Too short"],
			value: "ab",
			initialValue: "a",
		});
		await write("");
		expect(api.validity()).toMatchObject({
			validity: { valid: false, customError: false, valueMissing: true },
			errors: [],
			value: "",
		});
		await write("abc");
		expect(api.validity()).toMatchObject({ validity: { valid: true }, value: "abc" });
	});

	it("counts the app's `invalid` and the form's error for the field", async () => {
		const { api, rerender } = await drawPhone({ field: { invalid: true } });
		expect(api.validity().validity.valid).toBe(false);
		await rerender({ field: {}, form: { errors: { email: "Taken" } } });
		expect(api.validity().validity.valid).toBe(false);
	});

	it("follows an error in and out with its transition", async () => {
		const { api, rerender } = await drawPhone();
		await rerender({ field: { invalid: true } });
		await rerender({ field: {} });
		await later();
		expect(api.statuses.slice(-3)).toEqual(["starting", undefined, "ending"]);
	});
});
