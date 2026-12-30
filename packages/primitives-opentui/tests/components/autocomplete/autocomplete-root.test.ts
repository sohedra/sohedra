import type { ComponentProps } from "svelte";
import { describe, expect, it } from "vitest";

import { readList } from "../../kit/kit-combobox.js";
import { drawScreen } from "../../kit/kit-screen.svelte.js";
import ComboboxGrid from "../combobox/fixtures/combobox-grid.svelte";
import AutocompleteApp from "./fixtures/autocomplete-app.svelte";
import AutocompleteInDialog from "./fixtures/autocomplete-in-dialog.svelte";

type AppProps = ComponentProps<typeof AutocompleteApp>;
const TAGS = ["feature", "fix", "docs"];

/** The autocomplete of tags, with focus on its input, or on its trigger with the input in the popup. */
async function draw(props: AppProps = {}) {
	const screen = await drawScreen(AutocompleteApp, props);
	await screen.focus(props.inside ? "trigger" : "input");
	return { ...screen, ...readList(screen) };
}

describe("Autocomplete.Root", () => {
	it("opens as something is typed, not on a click, and an item fills its text in", async () => {
		const { app, log, click, type, press, names, text, linesOf, focused } = await draw();
		await click("input");
		expect(names()).toBeNull();
		await type("f");
		expect(names()).toEqual(["feature", "fix"]);
		await press("Down");
		await press("Down");
		expect(text()).toBe("f");
		await press("Enter");
		expect(text()).toBe("fix");
		expect(linesOf("value")).toEqual(["fix"]);
		expect(app.held()).toBe("fix");
		expect(focused()).toBe("input");
		expect(log).toEqual([
			'"f":input-change',
			"true:input-change",
			'"fix":item-press',
			"false:item-press",
		]);
	});

	it("opens on a click with `openOnInputClick`, and an item clicked fills its text in", async () => {
		const { click, names, text } = await draw({ root: { openOnInputClick: true } });
		await click("input");
		expect(names()).toEqual(TAGS);
		await click("item docs");
		expect(text()).toBe("docs");
		expect(names()).toBeNull();
	});

	it("keeps a text that no item has, however it closes", async () => {
		for (const close of ["Escape", "Tab", "Enter"] as const) {
			const { app, type, press, names, text } = await draw();
			await type("own");
			await press(close);
			expect(names()).toBeNull();
			expect(text()).toBe("own");
			expect(app.held()).toBe("own");
		}
	});

	it("selects nothing: an item that filled the text in has no mark, and the list is filtered by it", async () => {
		const { press, chosen, names, highlighted } = await draw({ value: "fix" });
		await press("Down");
		expect(names()).toEqual(["fix"]);
		expect(chosen()).toEqual([]);
		expect(highlighted()).toEqual([]);
		await press("Down");
		expect(highlighted()).toEqual(["fix"]);
	});

	it("tells its trigger of no placeholder", async () => {
		const { linesOf } = await draw();
		expect(linesOf("says")).toEqual(["-"]);
	});

	it("closes as its text is emptied, and is emptied by Escape once it is closed", async () => {
		const { log, type, press, names, text } = await draw();
		await type("f");
		await press("Back");
		expect(names()).toBeNull();
		expect(log.at(-1)).toBe("false:input-clear");
		await type("zz");
		await press("Escape");
		expect(text()).toBe("zz");
		await press("Escape");
		expect(text()).toBe("");
		expect(log.at(-1)).toBe('"":escape-key');
	});

	it("is emptied by Escape before a dialog around it closes", async () => {
		const { log, press, textIn } = await drawScreen(AutocompleteInDialog, {});
		await press("Escape");
		expect(textIn("input")).toBe("");
		await press("Escape");
		expect(log).toEqual(['"":escape-key', "dialog:escape-key"]);
	});

	it.each([
		{ name: "limit", root: { limit: 1 }, found: ["feature"] },
		{ name: "filter", root: { filter: (item: string) => item === "docs" }, found: ["docs"] },
		{ name: "filteredItems", root: { filteredItems: ["fix"] }, found: ["fix"] },
	])("lists what its `$name` leaves", async ({ root, found }) => {
		const { type, names } = await draw({ root });
		await type("f");
		expect(names()).toEqual(found);
	});

	it("has a clear button while there is a text", async () => {
		const { log, find, type, click, text, focused } = await draw();
		expect(find("clear")).toBeUndefined();
		await type("f");
		await click("clear", 0);
		expect(text()).toBe("");
		expect(focused()).toBe("input");
		expect(log).toContain('"":clear-press');
		expect(find("clear")).toBeUndefined();
	});

	it("fills the empty input with the highlighted item on a Space", async () => {
		const { press, text } = await draw();
		await press("Down");
		await press("Down");
		await press("Space");
		expect(text()).toBe("feature");
	});

	it("moves through the rows of a `grid`, mirrored right to left", async () => {
		const { log, focus, press } = await drawScreen(ComboboxGrid, {
			isAutocomplete: true,
			direction: "rtl",
		});
		await focus("input");
		for (const key of ["Down", "Down", "Left", "Down", "Enter"] as const) {
			await press(key);
		}
		expect(log).toEqual(["5"]);
	});

	it("stays open for a press on its own input", async () => {
		const { type, click, names } = await draw();
		await type("f");
		await click("input");
		expect(names()).toEqual(["feature", "fix"]);
	});

	it("stops at the ends of its list with `loopFocus={false}`", async () => {
		const { press, highlighted } = await draw({ root: { loopFocus: false } });
		await press("Down");
		await press("Down");
		await press("Up");
		expect(highlighted()).toEqual(["feature"]);
	});

	it("does nothing while it is disabled", async () => {
		const { log, props, act, focus, type, press } = await draw({ root: { disabled: true } });
		await type("f");
		await press("Down");
		expect(log).toEqual([]);
		props.root = {};
		await act();
		await focus("input");
		await type("f");
		expect(log).toContain("true:input-change");
	});

	it("keeps its closed popup until unmount() once the app asked for that", async () => {
		const completed: boolean[] = [];
		const { app, act, press, names } = await draw({
			root: {
				defaultOpen: true,
				onOpenChange: (open, details) => !open && details.preventUnmountOnClose(),
				onOpenChangeComplete: (open) => void completed.push(open),
			},
		});
		await press("Escape");
		expect(names()).toEqual(TAGS);
		await act(app.unmount);
		expect(names()).toBeNull();
		expect(completed).toEqual([true, false]);
	});

	describe("the text the app holds", () => {
		it("is shown, and can be set, dropped or null", async () => {
			const { props, act, type, text } = await draw({ value: "docs", keepsValue: true });
			await type("x");
			expect(text()).toBe("docs");
			props.value = "fi";
			await act();
			expect(text()).toBe("fi");
			props.value = null;
			await act();
			expect(text()).toBe("");
		});

		it("can start as `defaultValue`, which the user then changes", async () => {
			const { text, type } = await draw({ bound: false, root: { defaultValue: "docs" } });
			expect(text()).toBe("docs");
			await type("x");
			expect(text()).toContain("x");
		});
	});

	it("shows a list of texts it is given as one", async () => {
		const { linesOf } = await draw({ bound: false, root: { defaultValue: ["a", "b"] } });
		expect(linesOf("value")).toEqual(["ab"]);
	});

	it("gives its text to what the app puts in Autocomplete.Value", async () => {
		const { type, linesOf } = await draw({ quoted: true });
		await type("f");
		expect(linesOf("value")).toEqual(["“f”"]);
	});

	it("names items that are objects by their `label`, or by itemToStringValue", async () => {
		const labelled = await draw({ items: [{ label: "Bug" }, { label: "Idea" }] });
		await labelled.type("b");
		expect(labelled.names()).toEqual(["Bug"]);
		await labelled.press("Down");
		await labelled.press("Enter");
		expect(labelled.app.held()).toBe("Bug");
		const { type, press, names, app } = await draw({
			items: [{ id: 1 }, { id: 2 }],
			label: (item) => `#${(item as { id: number }).id}`,
			root: { itemToStringValue: ({ id }: { id: number }) => `issue ${id}` },
		});
		await type("e 2");
		expect(names()).toEqual(["#2"]);
		await press("Down");
		await press("Enter");
		expect(app.held()).toBe("issue 2");
	});

	it("while it is read-only opens and is browsed, and its text stays", async () => {
		const { type, press, click, highlighted, text, names } = await draw({
			value: "f",
			root: { readOnly: true, mode: "both" },
		});
		await press("Down");
		await press("Down");
		expect(highlighted()).toEqual(["feature"]);
		await press("Enter");
		await click("item fix");
		await type("x");
		expect(names()).not.toBeNull();
		expect(text()).toBe("f");
	});

	describe("with the input in the popup", () => {
		it("shows its text beside the popup, and keeps it for the next opening", async () => {
			const { press, type, focused, linesOf, text } = await draw({ inside: true });
			await press("Enter");
			expect(focused()).toBe("input");
			await type("fi");
			await press("Down");
			await press("Enter");
			expect(focused()).toBe("trigger");
			expect(linesOf("value")).toEqual(["fix"]);
			await press("Enter");
			expect(text()).toBe("fix");
			await type("ed");
			await press("Escape");
			expect(linesOf("value")![0]).toContain("ed");
		});

		it("chooses nothing by a name typed on the closed trigger", async () => {
			const { log, type } = await draw({ inside: true });
			await type("d");
			expect(log).toEqual([]);
		});
	});
});
