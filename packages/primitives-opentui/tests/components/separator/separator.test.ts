import { describe, expect, it } from "vitest";

import { drawScreen } from "../../kit/kit-screen.svelte.js";
import SeparatorApp from "./fixtures/separator-app.svelte";

describe("Separator", () => {
	it("is horizontal unless the app says otherwise, and turns with it", async () => {
		const { screen, props, act } = await drawScreen(SeparatorApp, {});
		expect(screen().slice(0, 3)).toEqual(["Blog", "-".repeat(20), "Docs"]);
		props.orientation = "vertical";
		await act();
		expect(screen()[0]).toBe("Blog | Docs");
	});

	it("takes no focus, from Tab or a click", async () => {
		const { focus, press, focused, click } = await drawScreen(SeparatorApp, {});
		await focus("blog");
		await press("Tab");
		expect(focused()).toBe("docs");
		await click("line");
		expect(focused()).toBe("docs");
	});
});
