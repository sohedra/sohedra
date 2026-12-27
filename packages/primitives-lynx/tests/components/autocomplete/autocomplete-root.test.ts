// Autocomplete on Lynx: its text is its value, which an item fills in. The parts are Combobox's.
import { fireEvent, render, screen, userEvent } from "@sohedra/svelte-lynx/testing";
import { describe, expect, it } from "vitest";

import AutocompleteDemo from "./fixtures/autocomplete-demo.svelte";

const byId = (id: string) => screen.getByTestId(id);
const tap = (id: string) => userEvent.tap(byId(id));
const listed = () =>
	["feature", "fix", "docs", "test"].filter((id) => screen.queryAllByTestId(id).length > 0);

async function draw(props: Record<string, unknown> = {}) {
	const log: string[] = [];
	await render(AutocompleteDemo, { props: { log, ...props } });
	return log;
}

describe("Autocomplete.Root", () => {
	it("opens as something is typed, not on a tap, and an item fills its text in", async () => {
		const log = await draw();
		await tap("input");
		expect(log).toEqual([]);
		await userEvent.type(byId("input"), "f");
		expect(listed()).toEqual(["feature", "fix"]);
		await tap("fix");
		expect(log).toEqual([
			'"f":input-change',
			"true:input-change",
			'"fix":item-press',
			"false:item-press",
		]);
		expect(byId("input").text).toBe("fix");
		expect(byId("value").text).toBe("fix");
	});

	it("lists everything with a mode that doesn't filter", async () => {
		await draw({ mode: "none" });
		await userEvent.type(byId("input"), "f");
		expect(listed()).toEqual(["feature", "fix", "docs", "test"]);
	});

	it("gives its form its text, listed or not, and is missing without one", async () => {
		const log = await draw({ required: true });
		await tap("submit");
		expect(byId("error").text).toBe("Give a tag");
		await userEvent.type(byId("input"), "own");
		expect(byId("state").text).toBe("dirty");
		await tap("submit");
		expect(log).toContain('submit:{"tag":"own"}');
		await tap("reset");
		expect(byId("input").text).toBe("");
	});

	it("submits its form as an item is tapped, with `submitOnItemClick`", async () => {
		const log = await draw({ submitOnItemClick: true, defaultOpen: true });
		await tap("docs");
		expect(log.at(-1)).toBe('submit:{"tag":"docs"}');
	});

	it("takes the first match with the keyboard's confirm key, with `autoHighlight`", async () => {
		const log = await draw({ autoHighlight: true });
		await fireEvent(byId("input"), "input", { value: "fe" });
		await fireEvent(byId("input"), "confirm", { value: "fe" });
		expect(log).toContain('"feature":item-press');
	});
});
