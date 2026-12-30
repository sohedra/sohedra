import type { ComponentProps } from "svelte";
import { describe, expect, it } from "vitest";

import { drawScreen } from "../../kit/kit-screen.svelte.js";
import AutocompleteApp from "./fixtures/autocomplete-app.svelte";

async function draw(props: ComponentProps<typeof AutocompleteApp> = {}) {
	const screen = await drawScreen(AutocompleteApp, props);
	return { ...screen, sent: () => screen.log.filter((entry) => entry.startsWith("submit:")) };
}

describe("Autocomplete in a Form", () => {
	it.each([{ inside: false }, { inside: true }])(
		"is submitted as its text, listed or not, inside=$inside",
		async ({ inside }) => {
			const { focus, press, type, app, act, sent } = await draw({ inside });
			await focus(inside ? "trigger" : "input");
			if (inside) {
				await press("Enter");
			}
			await type("own");
			await act(app.submit);
			expect(sent()).toEqual(['submit:{"tag":"own"}']);
		},
	);

	it("is submitted under its own name in a Field without one", async () => {
		const { act, app, sent } = await draw({ field: {}, value: "docs", root: { name: "topic" } });
		await act(app.submit);
		expect(sent()).toEqual(['submit:{"topic":"docs"}']);
	});

	it("is submitted by Enter with nothing highlighted, not by one that fills an item in", async () => {
		const { focus, type, press, sent } = await draw();
		await focus("input");
		await type("fi");
		await press("Down");
		await press("Enter");
		expect(sent()).toEqual([]);
		await press("Enter");
		expect(sent()).toEqual(['submit:{"tag":"fix"}']);
	});

	it("is submitted as an item is chosen with `submitOnItemClick`, by a key or the mouse", async () => {
		const { focus, type, press, click, sent } = await draw({ root: { submitOnItemClick: true } });
		await focus("input");
		await type("d");
		await press("Down");
		await press("Enter");
		expect(sent()).toEqual(['submit:{"tag":"docs"}']);
		await press("Escape");
		await type("f");
		await click("item fix");
		expect(sent().at(-1)).toBe('submit:{"tag":"fix"}');
	});

	it("needs a text while it is required, and gets the focus without one", async () => {
		const { click, type, focused, linesOf, sent } = await draw({ root: { required: true } });
		await click("submit");
		expect(sent()).toEqual([]);
		expect(focused()).toBe("input");
		expect(linesOf("error")).not.toBeNull();
		await type("own");
		expect(linesOf("error")).toBeNull();
	});

	it("tells its Field that it is dirty and filled as something is typed, and touched after", async () => {
		const { click, type, focus, press, focused, linesOf } = await draw();
		await click("label");
		expect(focused()).toBe("input");
		await type("f");
		expect(linesOf("field says")).toEqual(["focused dirty filled"]);
		await focus("submit");
		expect(linesOf("field says")).toEqual(["touched dirty filled"]);
		await focus("input");
		await press("Back");
		expect(linesOf("field says")).toEqual(["focused touched"]);
	});

	it("goes back to its default text on a reset, without telling the app", async () => {
		const { log, focus, type, press, click, textIn } = await draw({
			bound: false,
			root: { defaultValue: "docs", mode: "both" },
		});
		await focus("input");
		await type("x");
		await press("Escape");
		log.length = 0;
		await click("reset");
		expect(textIn("input")).toBe("docs");
		expect(log).toEqual([]);
	});
});
