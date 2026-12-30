import { render } from "@sohedra/svelte-lynx/testing";
import { describe, expect, it } from "vitest";

import { confirm } from "../../kit/kit-field.js";
import { startDesktop } from "../../kit/kit-focus.js";
import { byId, classesOf, tap } from "../../kit/kit-screen.js";
import FieldsetDialog from "./fixtures/fieldset-dialog.svelte";
import FieldsetPage from "./fixtures/fieldset-page.svelte";
import FieldsetTriggers from "./fixtures/fieldset-triggers.svelte";

const PRESSED = ["switch", "checkbox", "radio", "topic"];
const INNER = ["inner", "inner legend", "field", "radios", "checkboxes", "inner input", ...PRESSED];
const ALL = ["outer", "legend", "input", ...INNER];
const TRIGGERS = ["dialog", "alert", "drawer", "popover", "menu", "collapsible", "accordion"];
const off = () => ALL.filter((id) => classesOf(id).includes("ui-disabled"));

describe("Fieldset.Root", () => {
	it("turns off every control and fieldset in it, and on again", async () => {
		const { rerender } = await render(FieldsetPage, { props: { isOff: true } });
		expect(off()).toEqual(ALL);
		for (const id of PRESSED) {
			await tap(id);
			expect(classesOf(id)).toContain("ui-unchecked");
		}
		expect(byId("input").attribute("disabled")).toBe(true);
		await rerender({ isOff: false });
		expect(off()).toEqual([]);
		for (const id of PRESSED) {
			await tap(id);
			expect(classesOf(id)).toContain("ui-checked");
		}
	});

	it("turns off the buttons in it: for a tap, and for the confirm key in a field", async () => {
		const log: string[] = [];
		const { rerender } = await render(FieldsetPage, { props: { log, isInnerOff: true } });
		expect(classesOf("button")).toContain("ui-disabled");
		await tap("button");
		await tap("send");
		await confirm("", "outside");
		expect(log).toEqual([]);
		await rerender({ isInnerOff: false });
		expect(classesOf("button")).not.toContain("ui-disabled");
		await tap("button");
		await tap("send");
		await confirm("", "outside");
		expect(log).toEqual(["tap", "submit", "submit"]);
	});

	it("leaves on the buttons of a dialog written in it, but not those in the dialog's own", async () => {
		const log: string[] = [];
		const { rerender } = await render(FieldsetDialog, {
			props: { log, isOff: true, isInnerOff: false },
		});
		await tap("ask");
		await tap("yes");
		expect(log).toEqual(["yes"]);
		await rerender({ isOff: false, isInnerOff: true });
		await tap("yes");
		await tap("more");
		await tap("ask");
		expect(log).toEqual(["yes", "yes", "ask"]);
	});

	it("turns off what opens a popup or a panel from it, and on again", async () => {
		const log: string[] = [];
		const { rerender } = await render(FieldsetTriggers, { props: { log, isOff: true } });
		for (const id of TRIGGERS) {
			await tap(id);
			expect(classesOf(id)).toContain("ui-disabled");
		}
		expect(log).toEqual([]);
		await rerender({ isOff: false });
		for (const id of TRIGGERS) {
			await tap(id);
			expect(classesOf(id)).not.toContain("ui-disabled");
		}
		expect(log).toEqual(TRIGGERS.map((id) => `${id} true`));
	});

	it("takes the keys and the focus of a desktop from what opens a popup or a panel", async () => {
		const log: string[] = [];
		const { rerender } = await render(FieldsetTriggers, {
			props: { log, isOff: true },
			systemInfo: { platform: "macOS" },
		});
		const desktop = startDesktop();
		for (const isOff of [true, false]) {
			await rerender({ isOff });
			for (const id of TRIGGERS) {
				await desktop.focus(byId(id));
				expect(desktop.focused === id).toBe(!isOff);
				await desktop.click(byId(id));
				await desktop.press("Enter");
			}
			expect(new Set(log)).toEqual(new Set(isOff ? [] : TRIGGERS.map((id) => `${id} true`)));
		}
	});

	it.each(["dialog", "popover"] as const)("turns off a Close in it, in a %s", async (opened) => {
		const log: string[] = [];
		const { rerender } = await render(FieldsetTriggers, { props: { log, isOff: true, opened } });
		await tap(`close ${opened}`);
		expect(log).toEqual([]);
		await rerender({ isOff: false });
		await tap(`close ${opened}`);
		expect(log).toEqual([`open ${opened} false`]);
	});

	it("turns off what is in it alone, and stays off with the one around it", async () => {
		const { rerender } = await render(FieldsetPage, { props: { isOff: false, isInnerOff: true } });
		expect(off()).toEqual(INNER);
		await rerender({ isOff: true, isInnerOff: false });
		expect(off()).toEqual(ALL);
	});
});
