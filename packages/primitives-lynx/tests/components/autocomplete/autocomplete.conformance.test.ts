// The part contract, on the parts Autocomplete has of its own. The rest are Combobox's.
import { render, screen } from "@sohedra/svelte-lynx/testing";
import { describe, expect, it } from "vitest";

import AutocompleteDemo from "./fixtures/autocomplete-demo.svelte";

describe("Autocomplete.Value", () => {
	it("renders a text with the user's attributes", async () => {
		await render(AutocompleteDemo, { props: { defaultValue: "docs" } });
		expect(screen.getByTestId("value").tag).toBe("text");
		expect(screen.getByTestId("value").text).toBe("docs");
	});
});
