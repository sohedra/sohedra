import { render } from "@sohedra/svelte-lynx/testing";
import type { ComponentProps } from "svelte";
import { describe, expect, it } from "vitest";

import { byId, highlighted, isShown, tap } from "../../kit/kit-combobox.js";
import { startDesktop, startPhone } from "../../kit/kit-focus.js";
import { holdTimers, later } from "../../kit/kit-time.js";
import ComboboxWithControls from "./fixtures/combobox-with-controls.svelte";

holdTimers();

type Props = ComponentProps<typeof ComboboxWithControls>;

async function draw(platform: "Android" | "iOS" | "macOS", props: Props = {}) {
	const log: string[] = [];
	const page = await render(ComboboxWithControls, {
		systemInfo: { platform },
		props: { log, ...props },
	});
	return { log, ...page };
}
/** The open combobox on a desktop, with the focus on one of the controls in its popup. */
async function drawOn(control: string, props: Props = {}) {
	const page = await draw("macOS", props);
	const desktop = startDesktop();
	await desktop.click(byId("trigger"));
	await later();
	await desktop.focus(byId(control));
	await later();
	page.log.length = 0;
	return { ...page, desktop };
}
const places = [{ isInside: false }, { isInside: true }];

describe.each(places)("Another control in the popup, the input in it: $isInside", (props) => {
	it("keeps the popup open as it takes the focus", async () => {
		const { desktop } = await drawOn("add", props);
		expect([isShown("popup"), desktop.focused]).toEqual([true, "add"]);
	});

	it.each([
		{ control: "distance", key: "ArrowDown", told: ["distance 4"] },
		{ control: "size", key: "ArrowDown", told: ["size 4"] },
		{ control: "note", key: "ArrowDown", told: [] },
		{ control: "add", key: "Enter", told: ["add"] },
		{ control: "add", key: "b", told: [] },
	])("has $key on $control for itself, and moves nothing", async ({ control, key, told }) => {
		const { log, desktop } = await drawOn(control, props);
		await desktop.press(key);
		await later();
		expect([log, desktop.focused, highlighted()]).toEqual([told, control, []]);
	});

	it("closes alone in a select's popup on Escape, then the combobox does", async () => {
		const { log, desktop } = await drawOn("sort", props);
		await desktop.press("Enter");
		await later();
		await desktop.press("Escape");
		await later();
		expect([isShown("sort popup"), isShown("popup")]).toEqual([false, true]);
		await desktop.press("Escape");
		await later();
		expect([isShown("popup"), log]).toEqual([
			false,
			["sort open trigger-press", "sort close escape-key", "close escape-key", "closed"],
		]);
	});

	it("hands the focus on as the popup closes with it", async () => {
		for (const control of ["add", "note", "distance"]) {
			const { desktop, unmount } = await drawOn(control, props);
			await desktop.press("Escape");
			await later();
			expect([control, isShown("popup"), desktop.focused]).toEqual([
				control,
				false,
				props.isInside ? "trigger" : "input",
			]);
			unmount();
		}
	});

	it("leaves the focus where the app sends it as the popup closes", async () => {
		const { desktop } = await drawOn("add", props);
		await desktop.press("Escape");
		await desktop.focus(byId("save"));
		await later();
		expect([isShown("popup"), desktop.focused]).toEqual([false, "save"]);
	});

	it("hands the focus to the input as the app takes the control away", async () => {
		const { desktop, rerender } = await drawOn("add", props);
		await rerender({ hasAdd: false });
		await later();
		expect([isShown("popup"), desktop.focused]).toEqual([true, "input"]);
	});

	it("hears a click once, and leaves the input its focus", async () => {
		const { log, desktop } = await drawOn("input", props);
		await desktop.click(byId("add"));
		await later();
		expect([log, isShown("popup"), desktop.focused]).toEqual([["add"], true, "input"]);
	});

	it.each(["note", "code", "distance"])(
		"opens a phone's keyboard with a tap, in the text field %s",
		async (control) => {
			await draw("iOS", props);
			const phone = startPhone();
			await phone.tap(byId("trigger"));
			await later();
			await phone.tap(byId(control));
			expect([phone.keyboard, isShown("popup")]).toEqual([control, true]);
		},
	);
});

describe("A click on the page from a control in the popup, beside an input", () => {
	it.each(["add", "note"])(
		"takes the focus away from %s, and gives it to nothing",
		async (control) => {
			const { desktop } = await drawOn(control);
			await desktop.click(byId("page"));
			await later();
			expect([isShown("popup"), desktop.focused]).toEqual([false, null]);
		},
	);
});

describe("A phone's keyboard as the popup closes with the field that has it", () => {
	it("goes too, and isn't sent to the input beside the popup", async () => {
		await draw("Android");
		const phone = startPhone();
		await phone.tap(byId("trigger"));
		await later();
		await phone.tap(byId("distance"));
		phone.moves.length = 0;
		await tap("Berlin");
		await later();
		expect([isShown("popup"), phone.keyboard, phone.moves]).toEqual([false, null, []]);
	});
});
