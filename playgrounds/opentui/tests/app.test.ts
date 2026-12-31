// The playground's app on OpenTUI's test renderer, driven as a person would, by the mouse and from
// the keyboard alone.
import type { Renderable } from "@opentui/core";
import { createTestRenderer, type TestRendererSetup } from "@opentui/core/testing";
import { render } from "@sohedra/svelte-opentui";
import { flushSync } from "svelte";
import { afterEach, expect, it } from "vitest";

import App from "../src/app.svelte";

let setup: TestRendererSetup | null = null;
afterEach(async () => {
	await setup?.dispose();
	setup = null;
});

/** The frame's lines, without trailing spaces or empty lines at the end. */
async function frame(): Promise<string> {
	flushSync();
	await setup!.renderOnce();
	return setup!
		.captureCharFrame()
		.split("\n")
		.map((line) => line.trimEnd())
		.join("\n")
		.trimEnd();
}

/** What a person sees: the text and its colors, and where the cursor is. */
async function look(): Promise<string> {
	await frame();
	const { lines, cursor } = setup!.captureSpans();
	const { visible } = setup!.renderer.getCursorState();
	return JSON.stringify([lines, visible && cursor]);
}

it("shows each component's demo, by a click or from the keyboard alone", async () => {
	setup = await createTestRenderer({ width: 70, height: 30 });
	await render(App, { renderer: setup.renderer });
	expect(await frame()).toContain("Pressed 0 times");

	const tabs = setup.renderer.root.findDescendantById("demo-Tabs")!;
	const button = setup.renderer.root.findDescendantById("demo-Button")!;
	await setup.mockMouse.click(tabs.x + 1, tabs.y);
	expect(await frame()).toContain("Svelte in the terminal, on OpenTUI.");

	// Up to Button, and press its button.
	while (setup.renderer.currentFocusedRenderable !== button) {
		setup.mockInput.pressArrow("up");
	}
	await frame();
	setup.mockInput.pressTab();
	setup.mockInput.pressEnter();
	expect(await frame()).toContain("Pressed 1 time");
});

it("opens each demo with the arrows from the start, and none takes the focus off the list", async () => {
	setup = await createTestRenderer({ width: 70, height: 30 });
	await render(App, { renderer: setup.renderer });
	const { root } = setup.renderer;
	await frame();
	const seen: string[] = [];
	do {
		setup.mockInput.pressArrow("down");
		const shown = await frame();
		const focused = setup.renderer.currentFocusedRenderable!;
		expect(focused.id).toMatch(/^demo-/);
		seen.push(shown);
	} while (setup.renderer.currentFocusedRenderable !== root.findDescendantById("demo-Button"));
	expect(new Set(seen).size).toBe(NAMES.length);
});

const NAMES = [
	"Accordion",
	"Autocomplete",
	"Avatar",
	"Button",
	"Checkbox",
	"Combobox",
	"Context menu",
	"Dialog",
	"Drawer",
	"Form",
	"Menu",
	"Menubar",
	"Number",
	"OTP",
	"Password",
	"Popover",
	"Progress",
	"Scroll",
	"Select",
	"Slider",
	"Switch",
	"Tabs",
	"Toast",
	"Toggle",
	"Toolbar",
	"Tooltip",
];

// The avatar's picture loads in its own time, and has a test of its own.
it.each(NAMES.filter((name) => name !== "Avatar"))("draws the %s demo", async (name) => {
	setup = await createTestRenderer({ width: 70, height: 30 });
	await render(App, { renderer: setup.renderer });
	const row = (await frame()).split("\n").findIndex((line) => line.startsWith(name));
	expect(row).not.toBe(-1);
	await setup.mockMouse.click(2, row);
	expect(await frame()).toMatchSnapshot();
});

it.each(NAMES)("shows where the focus is in the %s demo", async (name) => {
	setup = await createTestRenderer({ width: 70, height: 30 });
	const { renderer, mockInput } = setup;
	await render(App, { renderer });
	await frame();
	const tab = renderer.root.findDescendantById(`demo-${name}`)!;
	while (renderer.currentFocusedRenderable !== tab) {
		mockInput.pressArrow("down");
	}
	const stops = new Set<Renderable>();
	const hidden: string[] = [];
	// A scroll area is a stop once a frame has shown that it overflows.
	await frame();
	await frame();
	mockInput.pressTab();
	await frame();
	for (let stop = renderer.currentFocusedRenderable!; stop !== tab && !stops.has(stop);) {
		stops.add(stop);
		const focused = await look();
		stop.blur();
		if ((await look()) === focused) {
			hidden.push(`stop ${stops.size}, ${stop.width} by ${stop.height} at ${stop.x},${stop.y}`);
		}
		stop.focus();
		mockInput.pressTab();
		await frame();
		stop = renderer.currentFocusedRenderable!;
	}
	// The mouse alone opens a context menu.
	expect(stops.size > 0).toBe(name !== "Context menu");
	expect(hidden).toEqual([]);
});

/** The app with the demo of this name open, and the focus on its first part. */
async function openDemo(name: string): Promise<TestRendererSetup> {
	setup = await createTestRenderer({ width: 70, height: 40 });
	const { renderer, mockInput } = setup;
	await render(App, { renderer });
	await frame();
	const tab = renderer.root.findDescendantById(`demo-${name}`)!;
	while (renderer.currentFocusedRenderable !== tab) {
		mockInput.pressArrow("down");
	}
	await frame();
	mockInput.pressTab();
	return setup;
}

it("shows the avatar's picture, and its initials once the picture is broken", async () => {
	const { mockInput } = await openDemo("Avatar");
	await expect.poll(frame).not.toContain("AB");
	mockInput.pressEnter();
	await expect.poll(frame).toContain("AB");
	mockInput.pressEnter();
	await expect.poll(frame).not.toContain("AB");
});

it("sends the invoice's company only while its group is on", async () => {
	const { mockInput } = await openDemo("Form");
	await mockInput.typeText("Ada");
	mockInput.pressTab();
	await mockInput.typeText("a@b.c");
	mockInput.pressTab();
	expect(await frame()).toContain("Invoice, off");
	mockInput.pressKey(" ");
	expect(await frame()).not.toContain("Invoice, off");
	mockInput.pressTab();
	await mockInput.typeText("Acme");
	mockInput.pressTab();
	mockInput.pressKey(" ");
	mockInput.pressTab();
	mockInput.pressEnter();
	expect(await frame()).toContain('"company":"Acme"');
});

/** Where the text of a row is in the list that is open, which lies above the rest. */
async function placeOf(text: string): Promise<{ x: number; y: number }> {
	const lines = (await frame()).split("\n");
	const y = lines.findLastIndex((line) => line.lastIndexOf(text) > 14);
	expect(y).not.toBe(-1);
	return { x: lines[y]!.lastIndexOf(text), y };
}

/** The colors of the text of a row, and behind it. */
async function colorsOf(text: string): Promise<{ text: string; behind: string }> {
	const { x, y } = await placeOf(text);
	let end = 0;
	const span = setup!.captureSpans().lines[y]!.spans.find((each) => (end += each.width) > x);
	return { text: span!.fg.toString(), behind: span!.bg.toString() };
}

it.each([
	{ demo: "Autocomplete", keys: ["down"], rows: ["bug", "docs", "fix"] },
	{ demo: "Combobox", keys: ["down"], rows: ["Ankara", "Berlin"] },
	{ demo: "Context menu", keys: [], rows: ["Copy", "Share", "Delete"] },
	{ demo: "Menu", keys: ["down"], rows: ["Copy", "Cut", "Delete", "Wrap", "Theme"] },
	{ demo: "Menu", keys: ["down", "up", "right"], rows: ["Light", "Dark"] },
	{ demo: "Menubar", keys: ["down"], rows: ["New", "Open", "Save"] },
	{ demo: "Select", keys: ["down"], rows: ["Apple", "Banana"] },
] as const)("colors the row under the mouse in $demo, of $rows", async ({ demo, keys, rows }) => {
	const { mockInput, mockMouse } = await openDemo(demo);
	if (demo === "Context menu") {
		await mockMouse.click(20, 2, 2);
	}
	for (const key of keys) {
		const before = await look();
		mockInput.pressArrow(key);
		await expect.poll(look).not.toBe(before);
	}
	await expect.poll(frame).toContain(rows[0]);
	for (const [index, row] of rows.entries()) {
		const other = rows.at(index - 1)!;
		await mockMouse.moveTo((await placeOf(row)).x, (await placeOf(row)).y);
		const highlighted = await colorsOf(row);
		await mockMouse.moveTo((await placeOf(other)).x, (await placeOf(other)).y);
		expect((await colorsOf(row)).behind).not.toBe(highlighted.behind);
	}
});

it.each([
	{ demo: "Menu", disabled: "Paste", enabled: "Cut" },
	{ demo: "Select", disabled: "Cherry", enabled: "Banana" },
])("grays out $disabled, which is disabled in $demo", async ({ demo, disabled, enabled }) => {
	const { mockInput } = await openDemo(demo);
	await frame();
	mockInput.pressArrow("down");
	await expect.poll(frame).toContain(disabled);
	expect((await colorsOf(disabled)).text).not.toBe((await colorsOf(enabled)).text);
});
