// Select on Lynx: a tap opens it and chooses, and its field and form get the value.
import { fireEvent, hostApp, render, screen, userEvent } from "@sohedra/svelte-lynx/testing";
import { describe, expect, it, vi } from "vitest";

import SelectDemo from "./fixtures/select-demo.svelte";

const byId = (id: string) => screen.getByTestId(id);
const tap = (id: string) => userEvent.tap(byId(id));
const isShown = (id: string) => screen.queryAllByTestId(id).length > 0;

async function draw(props: Record<string, unknown> = {}) {
	const log: string[] = [];
	await render(SelectDemo, { props: { log, ...props } });
	return log;
}

describe("Select.Root", () => {
	it("opens on a tap, takes the item tapped and closes", async () => {
		const log = await draw();
		expect(byId("value").text).toBe("Pick one");
		expect(byId("trigger").attribute("class")).toContain("ui-placeholder");
		await tap("trigger");
		await tap("banana");
		expect(log).toEqual(["true:trigger-press", '"banana":item-press', "false:item-press"]);
		expect(byId("value").text).toBe("Banana");
		expect(isShown("popup")).toBe(false);
	});

	it("marks the selected item, for a screen reader too", async () => {
		await draw({ defaultValue: "date", defaultOpen: true });
		expect([isShown("date-on"), isShown("apple-on")]).toEqual([true, false]);
		expect(byId("date").attribute("accessibility-traits")).toContain("selected");
		expect(byId("date").attribute("accessibility-label")).toBe("Date");
	});

	it("shows its list once that is at the selected item", async () => {
		await draw({ defaultValue: "date" });
		const scrolls: string[] = [];
		hostApp.answer("scrollIntoView", ({ scrollIntoViewOptions }, element) => {
			const { behavior } = scrollIntoViewOptions as { behavior: string };
			scrolls.push(`${String(element.attribute("data-testid"))} ${behavior}`);
		});
		await fireEvent.layout(byId("page"), { left: 0, top: 0, width: 390, height: 844 });
		await fireEvent.layout(byId("trigger"), { left: 24, top: 60, width: 160, height: 40 });
		await tap("trigger");
		// As wide as its trigger from its first layout on, if its styles say so.
		expect(byId("positioner").style("--anchor-width")).toBe("160px");
		await fireEvent.layout(byId("positioner"), { left: 0, top: 0, width: 160, height: 300 });
		expect(byId("list").style("opacity")).toBe("0");
		scrolls.length = 0;
		await fireEvent.layout(byId("list"), { left: 0, top: 0, width: 160, height: 200 });
		await vi.waitFor(async () => {
			await fireEvent(byId("page"), "layoutchange");
			expect(byId("list").style("opacity")).toBe("1");
		});
		expect(scrolls).toEqual(["date none"]);
	});

	it("shows its list at once with nothing selected", async () => {
		await draw({ defaultOpen: true });
		expect(byId("list").style("opacity")).toBe("1");
	});

	it("shows the value itself when it knows no name for it", async () => {
		await draw({ isNamed: false, defaultValue: "date" });
		expect(byId("value").text).toBe("date");
	});

	it("takes several with `multiple`, and stays open", async () => {
		const log = await draw({ multiple: true, defaultOpen: true });
		await tap("apple");
		await tap("date");
		await tap("apple");
		expect(log).toEqual([
			'["apple"]:item-press',
			'["apple","date"]:item-press',
			'["date"]:item-press',
		]);
		expect(isShown("popup")).toBe(true);
	});

	it.each([
		{ name: "a disabled item", props: { defaultOpen: true }, id: "cherry" },
		{ name: "a read-only select", props: { defaultOpen: true, readOnly: true }, id: "apple" },
		{ name: "a disabled select", props: { disabled: true }, id: "trigger" },
	])("takes nothing from $name", async ({ props, id }) => {
		const log = await draw(props);
		await tap(id);
		expect(log.filter((entry) => entry.startsWith('"') || entry.startsWith("true"))).toEqual([]);
	});

	it("tells its field that it was used, and its form the value", async () => {
		const log = await draw({ required: true });
		await tap("submit");
		expect(byId("error").text).toBe("Pick a fruit");
		await tap("trigger");
		await tap("backdrop");
		expect(byId("state").text).toBe("touched");
		await tap("trigger");
		await tap("apple");
		expect(isShown("error")).toBe(false);
		expect(byId("state").text).toBe("touched dirty");
		await tap("submit");
		expect(log.at(-1)).toBe('submit:{"fruit":"apple"}');
		await tap("reset");
		expect(byId("value").text).toBe("Pick one");
	});
});
