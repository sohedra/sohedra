// The part contract, on the parts Autocomplete has of its own. The rest are Combobox's.
import { describe, expect, it } from "vitest";

import { drawnText } from "../../kit/kit-app.js";
import AutocompleteDemo from "./fixtures/autocomplete-demo.svelte";

describe("Autocomplete.Value", () => {
	it("renders a text with the user's options", async () => {
		const { setup } = await drawnText(AutocompleteDemo, { defaultValue: "docs" });
		const value = setup.renderer.root.findDescendantById("value");
		expect((value as unknown as { plainText: string }).plainText).toBe("docs");
	});
});
