// Collapsible.Panel in the terminal: it opens and closes at once, as there are no animations.
import { describe, expect, it } from "vitest";

import { drawnText } from "../../kit/kit-app.js";
import CollapsibleDemo from "./fixtures/collapsible-demo.svelte";

describe("Collapsible.Panel", () => {
	it("is there only while open", async () => {
		const { setup, frame } = await drawnText(CollapsibleDemo, {});
		expect(await frame()).toBe("Details\nclosed");
		await setup.mockMouse.click(1, 0);
		expect(await frame()).toBe("Details\nIt ships on Monday\nopen");
		await setup.mockMouse.click(1, 0);
		expect(await frame()).toBe("Details\nclosed");
		expect(setup.renderer.root.findDescendantById("panel")).toBeUndefined();
	});

	it("takes no room while closed with keepMounted", async () => {
		const { setup, frame } = await drawnText(CollapsibleDemo, { keepMounted: true });
		expect(await frame()).toBe("Details\nclosed");
		const panel = setup.renderer.root.findDescendantById("panel");
		await setup.mockMouse.click(1, 0);
		expect(await frame()).toBe("Details\nIt ships on Monday\nopen");
		expect(setup.renderer.root.findDescendantById("panel")).toBe(panel);
	});
});
