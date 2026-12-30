import type { ComponentProps } from "svelte";
import { describe, expect, it } from "vitest";

import type { FieldValidityState } from "../../../src/index.js";
import { drawScreen } from "../../kit/kit-screen.svelte.js";
import FieldSaysAll from "./fixtures/field-says-all.svelte";

async function draw(props: Omit<ComponentProps<typeof FieldSaysAll>, "told">) {
	const told: FieldValidityState[] = [];
	const screen = await drawScreen(FieldSaysAll, { ...props, told });
	return { ...screen, told, last: () => told.at(-1)! };
}

describe("Field.Validity", () => {
	it("gives the value, the first value, the rule that is broken and the messages", async () => {
		const { app, act, focus, type, last } = await draw({
			field: { validate: (value) => (value === "ab" ? ["Too short", "No @"] : null) },
			control: { defaultValue: "a" },
		});
		expect(last()).toMatchObject({ initialValue: "a", error: "", errors: [] });
		expect(last().validity).toMatchObject({ valid: null, customError: false });
		await focus("control");
		await type("b");
		await act(app.validate);
		expect(last()).toMatchObject({
			value: "ab",
			initialValue: "a",
			error: "Too short",
			errors: ["Too short", "No @"],
		});
		expect(last().validity).toMatchObject({ valid: false, customError: true, valueMissing: false });
		await type("c");
		await act(app.validate);
		expect(last()).toMatchObject({ value: "abc", error: "", errors: [] });
		expect(last().validity).toMatchObject({ valid: true, customError: false });
	});

	it("tells a missing value, which has no message of its own", async () => {
		const { app, act, last } = await draw({ field: {}, control: { required: true } });
		await act(app.validate);
		expect(last().validity).toMatchObject({ valid: false, valueMissing: true });
		expect(last().errors).toEqual([]);
	});

	it("is invalid while the app says so", async () => {
		const { props, act, last } = await draw({ field: { invalid: true } });
		expect(last().validity.valid).toBe(false);
		props.field = {};
		await act();
		expect(last().validity.valid).toBeNull();
	});
});
