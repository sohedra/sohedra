import { render } from "@sohedra/svelte-lynx/testing";
import { describe, expect, it } from "vitest";

import { byId } from "../../kit/kit-screen.js";
import FieldsetOrphan from "./fixtures/fieldset-orphan.svelte";
import FieldsetPage from "./fixtures/fieldset-page.svelte";

describe("Fieldset.Legend", () => {
	it("is a heading for a screen reader, unless the app says else", async () => {
		const { rerender } = await render(FieldsetPage);
		const role = () => [
			byId("legend").attribute("accessibility-heading"),
			byId("legend").attribute("accessibility-traits"),
		];
		expect(role()).toEqual([true, "header"]);
		await rerender({
			legend: { "accessibility-heading": false, "accessibility-traits": "none" },
		});
		expect(role()).toEqual([false, "none"]);
	});

	it("names Fieldset.Root in its error outside one", async () => {
		await expect(render(FieldsetOrphan)).rejects.toThrow(
			"<Fieldset.Legend> must be placed within <Fieldset.Root>",
		);
	});
});
