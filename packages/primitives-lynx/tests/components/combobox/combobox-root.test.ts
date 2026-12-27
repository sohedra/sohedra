// Combobox on Lynx: typing filters, a tap chooses, and its field and form get the value.
import { fireEvent, hostApp, render, screen, userEvent } from "@sohedra/svelte-lynx/testing";
import { describe, expect, it, vi } from "vitest";

import ComboboxDemo from "./fixtures/combobox-demo.svelte";
import ComboboxInDialog from "./fixtures/combobox-in-dialog.svelte";

const byId = (id: string) => screen.getByTestId(id);
const tap = (id: string) => userEvent.tap(byId(id));
const isShown = (id: string) => screen.queryAllByTestId(id).length > 0;
const NAMES = ["Ankara", "Athens", "Berlin", "Bologna", "São Paulo"];
const listed = () => NAMES.filter(isShown);
const input = (value: string, detail = {}) =>
	fireEvent(byId("input"), "input", { value, ...detail });

/** The tags and test ids of the elements `id` is in, up to the page. */
function around(id: string): unknown[] {
	const found: unknown[] = [];
	for (let at = byId(id).parent; at; at = at.parent)
		found.push(at.tag, at.attribute("data-testid"));
	return found;
}

async function draw(props: Record<string, unknown> = {}) {
	const log: string[] = [];
	await render(ComboboxDemo, { props: { log, ...props } });
	return log;
}

describe("Combobox.Root", () => {
	it("opens on a tap on its input, takes the item tapped and shows its name", async () => {
		const log = await draw();
		await tap("input");
		expect(listed()).toEqual(NAMES);
		await tap("Berlin");
		expect(log).toEqual(["true:input-press", '"Berlin":item-press', "false:item-press"]);
		expect(byId("input").text).toBe("Berlin");
		expect(isShown("popup")).toBe(false);
	});

	it("lists what is typed, whatever its case and accents", async () => {
		const log = await draw();
		await input("sao");
		expect(log).toEqual(["true:input-change"]);
		expect(listed()).toEqual(["São Paulo"]);
		await input("saox");
		expect(listed()).toEqual([]);
		expect(byId("empty").text).toBe("No city");
	});

	it("lists everything again when it opens on its value", async () => {
		await draw({ defaultValue: "Berlin" });
		expect(byId("input").text).toBe("Berlin");
		await tap("input");
		expect(listed()).toEqual(NAMES);
		expect(isShown("Berlin-on")).toBe(true);
	});

	it("puts the value's name back when it closes on another text", async () => {
		await draw({ defaultValue: "Berlin" });
		await input("Bo");
		await tap("page");
		expect(isShown("popup")).toBe(false);
		expect(byId("input").text).toBe("Berlin");
	});

	it("empties its value with its text, and with its clear button", async () => {
		const log = await draw({ defaultValue: "Berlin" });
		await input("");
		expect(log).toContain("null:input-clear");
		expect(isShown("clear")).toBe(false);
		await tap("input");
		await tap("Bologna");
		await tap("clear");
		expect(log.at(-1)).toBe("null:clear-press");
		expect(byId("input").text).toBe("");
	});

	it("takes the highlighted item with the keyboard's confirm key, else submits its form", async () => {
		const log = await draw({ autoHighlight: true });
		await input("bo");
		await fireEvent(byId("input"), "confirm", { value: "bo" });
		expect(log).toEqual(["true:input-change", '"Bologna":item-press', "false:item-press"]);
		await fireEvent(byId("input"), "confirm", { value: "Bologna" });
		expect(log.at(-1)).toBe('submit:{"city":"Bologna"}');
	});

	it("shows the text its owner keeps when it refuses an edit", async () => {
		await draw({
			defaultInputValue: "Ber",
			onInputValueChange: (_: string, details: { cancel(): void }) => details.cancel(),
		});
		await userEvent.type(byId("input"), "l");
		await expect.poll(() => byId("input").text).toBe("Ber");
	});

	it("filters by a composed text only once it is there, on iOS", async () => {
		await render(ComboboxDemo, { systemInfo: { platform: "iOS" } });
		await input("b", { isComposing: true });
		expect(listed()).toEqual(NAMES);
		await input("bo", { isComposing: false });
		expect(listed()).toEqual(["Bologna"]);
	});

	it.each([
		{ name: "a disabled item", props: { defaultOpen: true }, id: "Athens" },
		{ name: "a read-only combobox", props: { defaultOpen: true, readOnly: true }, id: "Ankara" },
		{ name: "a disabled combobox", props: { disabled: true }, id: "input" },
	])("takes nothing from $name", async ({ props, id }) => {
		const log = await draw(props);
		await tap(id);
		expect(log).toEqual([]);
	});

	it("takes several with `multiple`, and stays open", async () => {
		const log = await draw({ multiple: true, defaultOpen: true });
		await tap("Ankara");
		await tap("Berlin");
		await tap("Ankara");
		expect(log).toEqual([
			'["Ankara"]:item-press',
			'["Ankara","Berlin"]:item-press',
			'["Berlin"]:item-press',
		]);
	});

	it("leaves its popup the room above the phone's keyboard, which opens first", async () => {
		await draw();
		await fireEvent.layout(byId("page"), { left: 0, top: 0, width: 390, height: 844 });
		await fireEvent.layout(byId("group"), { left: 24, top: 60, width: 342, height: 48 });
		await hostApp.sendEvent("keyboardstatuschanged", "on", 300);
		await tap("input");
		await fireEvent.layout(byId("positioner"), { left: 0, top: 0, width: 342, height: 700 });
		const room = () => String(byId("positioner").style("--available-height"));
		// Below the group, less the popup's distance from the edge.
		await expect.poll(room).toBe(`${844 - 300 - 60 - 48 - 5}px`);
	});

	it("draws its popup in the page, where the phone's keyboard stays above it", async () => {
		await draw({ defaultOpen: true });
		expect(around("popup")).not.toContain("overlay");
		// Android scrolls a list only inside its parent's box, and the page below takes the taps beside it.
		expect(byId("portal")).toHaveStyle({ width: "100vw", "pointer-events": "none" });
		expect(byId("positioner").style("pointer-events")).toBe("auto");
		// A tap on an item leaves focus with the input.
		expect(byId("portal").attribute("ignore-focus")).toBe(true);
		// Android would take the input's focus as it measures a group it had merged into the page.
		expect(byId("group").attribute("flatten")).toBe(false);
	});

	it("draws its popup in the dialog around it", async () => {
		await render(ComboboxInDialog);
		await tap("input");
		expect(around("popup")).toContain("dialog-portal");
	});

	it("draws the popup of an input in it in a layer of its own", async () => {
		await draw({ isInside: true, defaultOpen: true });
		expect(around("popup")).toContain("overlay");
	});

	it("tells its field that it was used, and its form the value", async () => {
		const log = await draw({ required: true });
		await tap("submit");
		expect(byId("error").text).toBe("Pick a city");
		await fireEvent(byId("input"), "focus");
		expect(byId("state").text).toBe("focused");
		await tap("input");
		await tap("Berlin");
		await fireEvent(byId("input"), "blur");
		expect(byId("state").text).toBe("touched dirty");
		expect(isShown("error")).toBe(false);
		await tap("submit");
		expect(log.at(-1)).toBe('submit:{"city":"Berlin"}');
		await tap("reset");
		expect(byId("input").text).toBe("");
	});
});

describe("Combobox.Trigger", () => {
	it("opens and closes the popup of an input beside it", async () => {
		const log = await draw();
		await tap("trigger");
		await tap("trigger");
		expect(log).toEqual(["true:trigger-press", "false:trigger-press"]);
	});

	it("opens a popup with the input in it, and shows the value", async () => {
		const log = await draw({ isInside: true });
		expect(byId("value").text).toBe("Pick one");
		await tap("trigger");
		expect(byId("state").text).toBe("focused");
		await input("bo");
		expect(listed()).toEqual(["Bologna"]);
		await tap("Bologna");
		expect(log).toEqual(["true:trigger-press", '"Bologna":item-press', "false:item-press"]);
		expect(byId("value").text).toBe("Bologna");
		expect(byId("state").text).toBe("touched dirty");
		// The next time the input is empty and the list whole.
		await tap("trigger");
		expect(byId("input").text).toBe("");
		expect(listed()).toEqual(NAMES);
	});

	it("validates once when a tap outside closes it", async () => {
		const validate = vi.fn(() => null);
		await draw({ isInside: true, field: { validationMode: "onBlur", validate } });
		await tap("trigger");
		await tap("page");
		expect(validate).toHaveBeenCalledTimes(1);
	});
});
