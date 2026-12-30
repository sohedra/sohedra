import { describe, expect, it } from "vitest";

import { drawSearch, type SearchProps } from "../../kit/kit-search.js";
import { focusClosed } from "../../kit/kit-select.svelte.js";
import { COUNTRIES } from "./fixtures/select-search.svelte";

/** The picker, with each highlight it tells of in `told`: the value, why, and its index. */
async function drawTold({ root, ...props }: SearchProps = {}) {
	const told: [unknown, string, number][] = [];
	const select = await drawSearch({
		...props,
		root: {
			...root,
			onItemHighlighted: (value, { reason, index }) => void told.push([value, reason, index]),
		},
	});
	return { ...select, told };
}

describe("Select.Input", () => {
	describe("on opening", () => {
		it.each([
			{ key: "Down", item: "Australia" },
			{ key: "Enter", item: "Australia" },
			{ key: "Up", item: "Japan" },
		] as const)("by $key starts on $item", async ({ key, item }) => {
			const { openWith, highlighted, focused } = await drawSearch();
			await openWith(key);
			expect(highlighted()).toEqual([item]);
			expect(focused()).toBe("input");
		});

		it.each(["Down", "Enter", "Up"] as const)(
			"by %s starts on the chosen item, from which the arrows go on",
			async (key) => {
				const { openWith, press, highlighted } = await drawSearch({ value: "de" });
				await openWith(key);
				expect(highlighted()).toEqual(["Germany"]);
				await press("Down");
				expect(highlighted()).toEqual(["Japan"]);
			},
		);

		it("by Enter or Space held down chooses nothing", async () => {
			const { act, setup, focus, press, highlighted, label, choices } = await drawSearch();
			for (const key of [13, 32]) {
				await focus("trigger");
				// The kitty protocol tells a repeat (`:2`) from a press (`:1`).
				for (const kind of [1, 2, 2]) {
					await act(() => setup.renderer.stdin.emit("data", Buffer.from(`\x1b[${key};1:${kind}u`)));
				}
				expect(highlighted()).toEqual(["Australia"]);
				expect(choices()).toEqual([]);
				await press("Escape");
			}
			await focus("trigger");
			await press("Enter");
			await press("Enter");
			expect(label()).toBe("Australia");
		});

		it("by a click starts on the chosen item, and on none without a value", async () => {
			const { props, act, click, press, highlighted, focused } = await drawSearch({ value: "de" });
			await click("trigger");
			expect(highlighted()).toEqual(["Germany"]);
			await press("Escape");
			props.value = null;
			await act();
			await click("trigger");
			expect(highlighted()).toEqual([]);
			expect(focused()).toBe("input");
		});

		it("has the chosen item of a long list in sight", async () => {
			const { click, highlighted, linesOf } = await drawSearch({
				value: 25,
				items: Array.from({ length: 40 }, (_, value) => ({ value, label: `Place ${value}` })),
				list: { maxHeight: 4 },
			});
			await click("trigger");
			expect(highlighted()).toEqual(["Place 25"]);
			expect(linesOf("list")).toHaveLength(4);
		});

		it("by the app highlights nothing after a key opened it before", async () => {
			const { act, app, openWith, press, highlighted, listed } = await drawSearch();
			await openWith("Down");
			expect(highlighted()).toEqual(["Australia"]);
			await press("Escape");
			await act(() => app.setOpen(true));
			expect(listed()).not.toBeNull();
			expect(highlighted()).toEqual([]);
		});

		it("by the app highlights nothing after it declined an opening by a key", async () => {
			const { props, act, app, openWith, highlighted, listed } = await drawSearch({
				open: false,
				keepsOpen: true,
			});
			await openWith("Down");
			expect(listed()).toBeNull();
			// The declined opening is forgotten a task later.
			await act(() => new Promise((resolve) => setTimeout(resolve, 20)));
			props.keepsOpen = false;
			await act(() => app.setOpen(true));
			expect(listed()).not.toBeNull();
			expect(highlighted()).toEqual([]);
		});
	});

	describe("the arrows", () => {
		it("start from the first match once something is typed, not from the chosen item", async () => {
			const { click, type, press, highlighted } = await drawSearch({ value: "de" });
			await click("trigger");
			await type("a");
			expect(highlighted()).toEqual([]);
			await press("Down");
			expect(highlighted()).toEqual(["Australia"]);
		});

		it("pass through the field between the last item and the first", async () => {
			const { click, press, highlighted, focused } = await drawSearch();
			await click("trigger");
			await press("Up");
			expect(highlighted()).toEqual(["Japan"]);
			await press("Down");
			expect(highlighted()).toEqual([]);
			expect(focused()).toBe("input");
			await press("Down");
			expect(highlighted()).toEqual(["Australia"]);
			await press("Up");
			expect(highlighted()).toEqual([]);
		});
	});

	it("moves the highlight with a key that another control doesn't use, and that keeps focus", async () => {
		const { click, focus, press, highlighted, focused } = await drawSearch({ nested: true });
		await click("trigger");
		await focus("region");
		await press("End");
		expect(highlighted()).toEqual(["Japan"]);
		expect(focused()).toBe("region");
	});

	it("leaves an arrow to a control that uses it, as a select in the popup does", async () => {
		const { click, focus, press, highlighted, linesOf } = await drawSearch({ nested: true });
		await click("trigger");
		await focus("region");
		await press("Down");
		expect(linesOf("regions")).not.toBeNull();
		expect(highlighted()).toEqual([]);
	});

	it("leaves what is typed to the popup's own key handler too", async () => {
		const heard: string[] = [];
		const { click, type, textIn } = await drawSearch({
			popup: { onKeyDown: (event) => void heard.push(event.name) },
		});
		await click("trigger");
		await type("fr");
		expect(heard).toEqual(["f", "r"]);
		expect(textIn("input")).toBe("fr");
	});

	describe("with autoHighlight", () => {
		it("highlights the first match once something is typed, and the arrows wrap in the list", async () => {
			const { click, type, press, highlighted } = await drawSearch({
				provider: { autoHighlight: true },
			});
			await click("trigger");
			expect(highlighted()).toEqual([]);
			await type("an");
			expect(highlighted()).toEqual(["France"]);
			await press("Up");
			expect(highlighted()).toEqual(["Japan"]);
			await press("Down");
			expect(highlighted()).toEqual(["France"]);
		});

		it('set to "always" highlights the first item without a text too', async () => {
			const { click, type, press, highlighted } = await drawSearch({
				provider: { autoHighlight: "always" },
			});
			await click("trigger");
			expect(highlighted()).toEqual(["Australia"]);
			await type("ger");
			expect(highlighted()).toEqual(["Germany"]);
			for (let i = 0; i < 3; i++) {
				await press("Back");
			}
			expect(highlighted()).toEqual(["Australia"]);
		});

		it('set to "always" keeps the highlight as the mouse leaves the list', async () => {
			const { click, hover, highlighted } = await drawSearch({
				provider: { autoHighlight: "always" },
			});
			await click("trigger");
			await hover("item France");
			await hover("page", 30);
			expect(highlighted()).toEqual(["France"]);
		});

		it("keeps the highlight when typing takes its item from under a mouse at rest", async () => {
			const { click, hover, type, highlighted } = await drawSearch({
				provider: { autoHighlight: true },
			});
			await click("trigger");
			await hover("item Australia");
			expect(highlighted()).toEqual(["Australia"]);
			await type("jap");
			expect(highlighted()).toEqual(["Japan"]);
		});
	});

	describe("onItemHighlighted", () => {
		it("tells the value, the index among the matches and why", async () => {
			const { told, openWith, press, hover, type } = await drawTold();
			await openWith("Down");
			await press("Down");
			await hover("item Japan");
			await hover("page", 30);
			await type("jap");
			await press("Down");
			await press("Escape");
			expect(told).toEqual([
				["au", "none", 0],
				["fr", "keyboard", 1],
				["jp", "pointer", 3],
				[undefined, "pointer", -1],
				["jp", "keyboard", 0],
				[undefined, "none", -1],
			]);
		});

		it("tells only of the chosen item on an opening after something was typed", async () => {
			const { told, click, openWith, type, press } = await drawTold({ value: "jp" });
			await click("trigger");
			await type("a");
			await press("Escape");
			told.length = 0;
			await openWith("Down");
			expect(told.map(([value]) => value)).toEqual(["jp"]);
		});

		it("tells of the first match once with autoHighlight, and of the next one that takes its place", async () => {
			const { told, click, type } = await drawTold({ provider: { autoHighlight: true } });
			await click("trigger");
			await type("a");
			expect(told).toEqual([["au", "none", 0]]);
			await type("n");
			expect(told).toEqual([
				["au", "none", 0],
				["fr", "none", 0],
			]);
		});
	});

	describe("Space", () => {
		it("chooses the highlighted item while the field is empty", async () => {
			const { openWith, press, listed, label } = await drawSearch();
			await openWith("Down");
			await press("Down");
			await press("Space");
			expect(listed()).toBeNull();
			expect(label()).toBe("France");
		});

		it("does nothing in an empty field without a highlight", async () => {
			const { click, press, textIn, listed, choices } = await drawSearch();
			await click("trigger");
			await press("Space");
			expect(textIn("input")).toBe("");
			expect(listed()).not.toBeNull();
			expect(choices()).toEqual([]);
		});

		it("is a part of a text, also with a highlight", async () => {
			const { openWith, type, press, textIn, choices } = await drawSearch();
			await openWith("Down");
			await type("a");
			await press("Down");
			await press("Space");
			expect(textIn("input")).toBe("a ");
			expect(choices()).toEqual([]);
		});
	});

	describe("Home and End", () => {
		it("move in the text while there is one", async () => {
			const { click, type, press, textIn } = await drawSearch();
			await click("trigger");
			await type("bc");
			await press("Home");
			await type("a");
			await press("End");
			await type("d");
			expect(textIn("input")).toBe("abcd");
		});

		it("go to the ends of the list without a text", async () => {
			const { openWith, press, highlighted } = await drawSearch();
			await openWith("Down");
			await press("End");
			expect(highlighted()).toEqual(["Japan"]);
			await press("Home");
			expect(highlighted()).toEqual(["Australia"]);
		});
	});

	it.each(["Down", "Up", "Home", "End"] as const)(
		"keeps the highlight where it is on %s with Shift",
		async (key) => {
			const { openWith, press, highlighted } = await drawSearch();
			await openWith("Down");
			await press("Down");
			await press(key, { shift: true });
			expect(highlighted()).toEqual(["France"]);
		},
	);

	it("leaves the highlight to an arrow with Shift, which selects in the text", async () => {
		const { openWith, type, press, highlighted, textIn } = await drawSearch({
			provider: { autoHighlight: true },
		});
		await openWith("Down");
		await type("an");
		await press("Left", { shift: true });
		await type("u");
		expect(textIn("input")).toBe("au");
		expect(highlighted()).toEqual(["Australia"]);
	});

	describe("chooses nothing", () => {
		it("with Enter while it is read-only, and stays open", async () => {
			const { openWith, press, listed, choices } = await drawSearch({ root: { readOnly: true } });
			await openWith("Enter");
			await press("Enter");
			expect(listed()).not.toBeNull();
			expect(choices()).toEqual([]);
		});

		it("with Enter or a click on a disabled item, runs no handler and stays open", async () => {
			const pressed: string[] = [];
			const { openWith, press, click, highlighted, listed, choices } = await drawSearch({
				items: [
					{
						...COUNTRIES[0]!,
						props: { disabled: true, onPress: () => void pressed.push("Australia") },
					},
					COUNTRIES[1]!,
				],
			});
			await openWith("Down");
			await press("Up");
			await press("Down");
			await press("Home");
			expect(highlighted()).toEqual(["Australia"]);
			await press("Enter");
			await click("item Australia");
			expect(listed()).not.toBeNull();
			expect(choices()).toEqual([]);
			expect(pressed).toEqual([]);
		});
	});

	it("runs the press handler of the item that Enter chooses once", async () => {
		const pressed: string[] = [];
		const { openWith, press, label } = await drawSearch({
			items: COUNTRIES.map((item) => ({
				...item,
				props: { onPress: () => void pressed.push(item.label) },
			})),
		});
		await openWith("Down");
		await press("Enter");
		expect(pressed).toEqual(["Australia"]);
		expect(label()).toBe("Australia");
	});

	describe("a name typed on the closed trigger", () => {
		it("chooses its item without opening, and leaves the field empty", async () => {
			const select = await drawSearch();
			await focusClosed(select);
			await select.type("j");
			expect(select.label()).toBe("Japan");
			expect(select.listed()).toBeNull();
			await select.click("trigger");
			expect(select.textIn("input")).toBe("");
			expect(select.found()).toHaveLength(4);
		});

		it("chooses an item that the text the app keeps doesn't match", async () => {
			const select = await drawSearch({ query: "jap", keepsQuery: true });
			await focusClosed(select);
			await select.type("f");
			expect(select.label()).toBe("France");
		});
	});

	describe("on the trigger of the open select", () => {
		it("an arrow goes on in the list, with focus back on the field", async () => {
			const { click, focus, press, highlighted, focused } = await drawSearch({
				root: { modal: false },
			});
			await click("trigger");
			await focus("trigger");
			await press("Down");
			expect(highlighted()).toEqual(["Australia"]);
			expect(focused()).toBe("input");
		});

		it("a letter goes on in the field", async () => {
			const { click, focus, type, textIn, found, focused } = await drawSearch({
				root: { modal: false },
			});
			await click("trigger");
			await focus("trigger");
			await type("ja");
			expect(focused()).toBe("input");
			expect(textIn("input")).toBe("ja");
			expect(found()).toEqual(["Japan"]);
		});
	});
});
