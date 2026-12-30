import { describe, expect, it } from "vitest";

import { Fieldset } from "../../../src/index.js";
import { drawScreen } from "../../kit/kit-screen.svelte.js";
import FieldMisplaced from "../field/fixtures/field-misplaced.svelte";
import FieldsetDemo from "./fixtures/fieldset-demo.svelte";
import FieldsetDialog from "./fixtures/fieldset-dialog.svelte";
import FieldsetTriggers from "./fixtures/fieldset-triggers.svelte";

const TRIGGERS = ["dialog", "alert", "drawer", "popover", "menu", "collapsible", "accordion"];
const OPTIONS = ["gift", "fast", "mail", "home", "more"];

async function draw(props: { outer?: boolean; inner?: boolean }) {
	const screen = await drawScreen(FieldsetDemo, props);
	const { log, click, act, app, focus, press, focused, linesOf } = screen;
	return {
		...screen,
		/** What the app hears when each option is clicked. */
		pressAll: async () => {
			log.length = 0;
			for (const option of OPTIONS) {
				await click(option);
			}
			return [...log];
		},
		/** The names a submit gives. */
		submit: async () => {
			log.length = 0;
			await act(app.submit);
			return log[0];
		},
		/** Where Tab stops, from the field after the form round to it. */
		stops: async () => {
			const ids: (string | null)[] = [];
			await focus("elsewhere");
			do {
				await press("Tab");
				ids.push(focused());
			} while (ids.at(-1) !== "elsewhere");
			return ids.slice(0, -1);
		},
		legends: () => [linesOf("address")![0], linesOf("options")![0]],
	};
}

describe("Fieldset.Root", () => {
	it("leaves its controls alone while it is enabled", async () => {
		const { pressAll, submit, stops, legends } = await draw({});
		expect(legends()).toEqual(["address on", "options on"]);
		expect(await pressAll()).toEqual(OPTIONS);
		expect(await submit()).toBe("street,gift");
		expect(await stops()).toEqual(["street", ...OPTIONS, "send"]);
	});

	it("disables a submit button in it: for a click, and for Enter in a field", async () => {
		const { props, act, log, click, focus, press, linesOf } = await draw({ inner: true });
		expect(linesOf("more")).toEqual(["off"]);
		await click("send");
		await focus("street");
		await press("Enter");
		expect(log).toEqual([]);
		props.inner = false;
		await act();
		expect(linesOf("more")).toEqual(["on"]);
		await click("send");
		await focus("street");
		await press("Enter");
		expect(log).toHaveLength(2);
	});

	it("disables every control in it: for a click, for Tab and for the form", async () => {
		const { pressAll, submit, stops, legends } = await draw({ inner: true });
		expect(legends()).toEqual(["address on", "options off"]);
		expect(await pressAll()).toEqual([]);
		expect(await submit()).toBe("street");
		expect(await stops()).toEqual(["street"]);
	});

	it("disables a fieldset in it, which can't enable itself", async () => {
		const { props, act, pressAll, stops, legends } = await draw({ outer: true, inner: false });
		expect(legends()).toEqual(["address off", "options off"]);
		expect(await pressAll()).toEqual([]);
		expect(await stops()).toEqual([]);
		props.outer = false;
		await act();
		expect(legends()).toEqual(["address on", "options on"]);
		expect(await pressAll()).toEqual(OPTIONS);
	});

	it("leaves on the buttons of a dialog written in it, but not those in the dialog's own", async () => {
		const { props, act, log, click } = await drawScreen(FieldsetDialog, { outer: true });
		await click("ask");
		await click("yes");
		expect(log).toEqual(["yes"]);
		log.length = 0;
		props.outer = false;
		props.inner = true;
		await act();
		await click("yes");
		await click("more");
		await click("ask");
		expect(log).toEqual(["yes", "ask"]);
	});

	it("disables what opens a popup or a panel from it, for a click and for Tab, and enables it again", async () => {
		const { props, act, log, click, focus, press, focused } = await drawScreen(FieldsetTriggers, {
			isOff: true,
		});
		for (const id of TRIGGERS) {
			await click(id);
			await press("Enter");
		}
		expect(log).toEqual([]);
		await focus("opener");
		await press("Tab");
		expect(focused()).toBe("opener");
		props.isOff = false;
		await act();
		for (const id of TRIGGERS) {
			log.length = 0;
			await focus(id);
			expect(focused()).toBe(id);
			await press("Enter");
			await click(id);
			expect(new Set(log)).toEqual(new Set([`${id} true`]));
		}
	});

	it("leaves a popover that opens on hover to the mouse over its trigger, as a browser does", async () => {
		const { log, act, hover, click } = await drawScreen(FieldsetTriggers, { isOff: true });
		await hover("hover popover");
		await act(() => new Promise((resolve) => setTimeout(resolve, 20)));
		expect(log).toEqual(["hover popover true"]);
		log.length = 0;
		await click("hover popover");
		expect(log).toEqual([]);
	});

	it.each(["dialog", "popover"] as const)("disables a Close in it, in a %s", async (opened) => {
		const { props, act, log, click } = await drawScreen(FieldsetTriggers, { isOff: true, opened });
		await click(`close ${opened}`);
		expect(log).toEqual([]);
		props.isOff = false;
		await act();
		await click(`close ${opened}`);
		expect(log).toEqual([`open ${opened} false`]);
	});

	it("throws for a Legend outside a Root", async () => {
		await expect(drawScreen(FieldMisplaced, { part: Fieldset.Legend })).rejects.toThrow(
			"Sohedra: <Fieldset.Legend> must be placed within <Fieldset.Root>.",
		);
	});
});
