import { render } from "@sohedra/svelte-lynx/testing";
import { describe, expect, it } from "vitest";

import FieldOrphan from "./fixtures/field-orphan.svelte";

describe("A part of a field outside Field.Root", () => {
	it.each(["Label", "Description", "Error", "Validity", "Item"] as const)(
		"Field.%s names it in its error",
		async (part) => {
			await expect(render(FieldOrphan, { props: { part } })).rejects.toThrow(
				`<Field.${part}> must be placed within <Field.Root>`,
			);
		},
	);

	it("Field.Control works by itself", async () => {
		await expect(render(FieldOrphan, { props: { part: "Control" } })).resolves.toBeDefined();
	});
});
