import type { ComponentProps } from "svelte";
import { describe, expect, it } from "vitest";

import { readList } from "../../kit/kit-combobox.js";
import { drawScreen } from "../../kit/kit-screen.svelte.js";
import AutocompleteApp from "./fixtures/autocomplete-app.svelte";

const TAGS = ["feature", "fix", "docs"];
const LINES = Array.from({ length: 20 }, (_, index) => `line ${index}`);

/** The autocomplete with "f" typed in its input. */
async function drawTyped(props: ComponentProps<typeof AutocompleteApp>, text = "f") {
	const screen = await drawScreen(AutocompleteApp, props);
	await screen.focus("input");
	await screen.type(text);
	return { ...screen, ...readList(screen) };
}

describe("Autocomplete.Root's `mode`", () => {
	it.each([
		{ mode: "list", found: ["feature", "fix"], shown: "f" },
		{ mode: "both", found: ["feature", "fix"], shown: "feature" },
		{ mode: "inline", found: TAGS, shown: "feature" },
		{ mode: "none", found: TAGS, shown: "f" },
	] as const)(
		'"$mode" lists $found for "f", and an arrow makes the text "$shown"',
		async ({ mode, found, shown }) => {
			const { app, press, names, text } = await drawTyped({ root: { mode } });
			expect(names()).toEqual(found);
			await press("Down");
			expect(text()).toBe(shown);
			expect(names()).toEqual(found);
			expect(app.held()).toBe("f");
		},
	);

	describe("with a highlighted item in the text", () => {
		it("goes back to what was typed once the arrows leave the list", async () => {
			const { press, text } = await drawTyped({ root: { mode: "both" } });
			await press("Down");
			await press("Down");
			expect(text()).toBe("fix");
			await press("Down");
			expect(text()).toBe("f");
		});

		it("goes on from that text as something is typed, and tells the app", async () => {
			const { app, log, press, type, text } = await drawTyped({ root: { mode: "both" } });
			await press("Down");
			await type("s");
			expect(text()).toBe("features");
			expect(app.held()).toBe("features");
			expect(log.at(-1)).toBe('"features":input-change');
		});

		it("isn't changed by the mouse, and gives way to what the app sets", async () => {
			const { props, act, press, hover, highlighted, text } = await drawTyped({
				root: { mode: "both" },
			});
			await press("Down");
			await hover("item fix");
			expect(highlighted()).toEqual(["fix"]);
			expect(text()).toBe("feature");
			props.value = "do";
			await act();
			expect(text()).toBe("do");
		});

		it("doesn't scroll the list back to its top, as typing does", async () => {
			const { press, names, type } = await drawTyped(
				{ items: LINES, maxHeight: 4, root: { mode: "both" } },
				"l",
			);
			for (let i = 0; i < 6; i++) {
				await press("Down");
			}
			expect(names()).toEqual(LINES.slice(2, 6));
			await press("Back");
			await type("5");
			expect(names()).toEqual(["line 5"]);
		});

		it("ends as the app closes the list, with what was typed", async () => {
			const { app, act, press, text } = await drawTyped({ root: { mode: "both" } });
			await press("Down");
			await act(app.close);
			expect(text()).toBe("f");
		});
	});

	it("completes the first match while typing with `autoHighlight`, unless the app holds the text", async () => {
		const root = { mode: "both", autoHighlight: true } as const;
		const own = await drawTyped({ bound: false, root });
		expect(own.text()).toBe("feature");
		const held = await drawTyped({ value: "", root });
		expect(held.text()).toBe("f");
		expect(held.highlighted()).toEqual(["feature"]);
	});
});

describe("Autocomplete.Root's highlight", () => {
	it('is on the first item as the list opens with `autoHighlight="always"`, and stays there', async () => {
		const heard: unknown[] = [];
		const { press, hover, highlighted } = await drawTyped({
			root: { autoHighlight: "always", onItemHighlighted: (value) => void heard.push(value) },
		});
		expect(highlighted()).toEqual(["feature"]);
		await press("Back");
		await press("Down");
		expect(highlighted()).toEqual(["feature"]);
		await hover("item fix");
		await hover("page", 38);
		expect(highlighted()).toHaveLength(1);
		expect(heard[0]).toBe("feature");
	});

	it("stays where the mouse left the list with `keepHighlight`, and the arrows go on from it", async () => {
		const { hover, press, highlighted } = await drawTyped({ root: { keepHighlight: true } }, "");
		await press("Down");
		await hover("item fix");
		await hover("page", 38);
		expect(highlighted()).toEqual(["fix"]);
		await press("Down");
		expect(highlighted()).toEqual(["docs"]);
	});

	it("is on nothing as an arrow opens the list, and on an item with the next one", async () => {
		const { press, highlighted, names } = await drawTyped({}, "");
		await press("Down");
		expect(names()).toEqual(TAGS);
		expect(highlighted()).toEqual([]);
		await press("Down");
		expect(highlighted()).toEqual(["feature"]);
	});
});
