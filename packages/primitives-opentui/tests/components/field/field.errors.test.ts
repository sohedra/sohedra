import { describe, expect, it } from "vitest";

import { Field } from "../../../src/index.js";
import { drawScreen } from "../../kit/kit-screen.svelte.js";
import FieldMisplaced from "./fixtures/field-misplaced.svelte";

describe("Field", () => {
	it.each(["Label", "Description", "Error", "Validity", "Item"] as const)(
		"throws for a %s outside a Root",
		async (name) => {
			await expect(drawScreen(FieldMisplaced, { part: Field[name] })).rejects.toThrow(
				`Sohedra: <Field.${name}> must be placed within <Field.Root>.`,
			);
		},
	);

	it("says that a box, which holds no text, can't take a Control's props", async () => {
		await expect(drawScreen(FieldMisplaced, { part: Field.Control, asBox: true })).rejects.toThrow(
			"onInput is not an event of <box>.",
		);
	});
});
