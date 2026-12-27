// Combobox.Chip on Lynx: a chip for each value, which its button removes. A desktop's keys work on it too.
import { fireEvent, render, screen, userEvent } from "@sohedra/svelte-lynx/testing";
import { describe, expect, it } from "vitest";

import ComboboxChipsDemo from "./fixtures/combobox-chips-demo.svelte";

const byId = (id: string) => screen.getByTestId(id);
const tap = (id: string) => userEvent.tap(byId(id));
const chips = () =>
	["apple", "banana", "cherry"].filter((id) => screen.queryAllByTestId(`${id}-chip`).length > 0);

async function draw(props: Record<string, unknown> = {}, platform?: "macOS") {
	const log: string[] = [];
	const defaultValue = ["apple", "banana"];
	await render(ComboboxChipsDemo, {
		systemInfo: platform ? { platform } : {},
		props: { log, defaultValue, ...props },
	});
	return log;
}

describe("Combobox.Chip", () => {
	it("goes with a tap on its button, which opens nothing", async () => {
		const log = await draw();
		await tap("apple-remove");
		expect(chips()).toEqual(["banana"]);
		expect(log).toEqual(["banana:chip-remove-press"]);
	});

	it("opens the popup with a tap beside it", async () => {
		const log = await draw();
		await tap("chips");
		expect(log).toEqual(["true:input-press"]);
		// It stays open while chips go.
		await tap("apple-remove");
		expect(log).toEqual(["true:input-press", "banana:chip-remove-press"]);
	});

	it.each([{ disabled: true }, { readOnly: true }])("stays with %o", async (props) => {
		const log = await draw(props);
		await tap("apple-remove");
		expect(log).toEqual([]);
	});

	it("goes with Backspace on a desktop", async () => {
		const log = await draw({}, "macOS");
		await fireEvent(byId("banana-chip"), "keydown", { key: "Backspace" });
		expect(log).toEqual(["apple:none"]);
	});
});
