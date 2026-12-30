import { describe, expect, it } from "vitest";

import { drawScreen } from "../../kit/kit-screen.svelte.js";
import InputApp from "./fixtures/input-app.svelte";

describe("Input", () => {
	it("binds its text and its element through an app's own component", async () => {
		const { app, log, act, click, type, focused, linesOf } = await drawScreen(InputApp, {});
		expect(linesOf("frame")).toEqual(["/ a"]);
		await click("search");
		await type("bc");
		expect(log).toEqual(["ab:none", "abc:none"]);
		expect(linesOf("query")).toEqual(["abc"]);
		await act(app.clear);
		expect(linesOf("frame")).toEqual(["/ Search"]);
		expect(focused()).toBe("search");
		expect(linesOf("search says")).toEqual(["focused dirty"]);
	});

	it("shows the old text again when a change is refused", async () => {
		const { focus, type, textIn, linesOf } = await drawScreen(InputApp, {
			search: { onValueChange: (text, details) => text.includes("b") && details.cancel() },
		});
		await focus("search");
		await type("bc");
		expect(textIn("search")).toBe("ac");
		expect(linesOf("query")).toEqual(["ac"]);
	});
});
