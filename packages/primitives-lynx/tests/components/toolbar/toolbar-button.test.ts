import { render } from "@sohedra/svelte-lynx/testing";
import { describe, expect, it } from "vitest";

import { startDesktop } from "../../kit/kit-focus.js";
import { byId, classesOf, stopsIn, tap } from "../../kit/kit-screen.js";
import { holdTimers } from "../../kit/kit-time.js";
import { drawRenderedDesktop, drawRenderedPhone, walk } from "../../kit/kit-toolbar.js";
import ToolbarInTrigger from "./fixtures/toolbar-in-trigger.svelte";

holdTimers();

const BUTTONS = ["bold", "left", "right", "spelling", "share", "more"];
const LOG = ["bold true", "side left", "side right", "spelling true", "share true", "more true"];

describe("A toolbar's button that is another component", () => {
	it("does what that does, once, for a tap", async () => {
		const { log } = await drawRenderedPhone();
		for (const id of BUTTONS.slice(0, 5)) {
			await tap(id);
		}
		expect(log).toEqual(LOG.slice(0, 5));
		expect(classesOf("right")).toEqual(expect.arrayContaining(["tool", "ui-pressed"]));
	});

	it("does it once for a key", async () => {
		const { log, desktop } = await drawRenderedDesktop();
		for (const id of BUTTONS.slice(0, 5)) {
			await desktop.focus(byId(id));
			await desktop.press("Enter");
		}
		expect(log).toEqual(LOG.slice(0, 5));
	});

	it("is one stop of the toolbar's arrows, a toggle in a group too", async () => {
		const { desktop } = await drawRenderedDesktop();
		expect(await walk(desktop, "ArrowRight", 5)).toEqual(BUTTONS.slice(1));
		expect(await walk(desktop, "ArrowLeft", 5)).toEqual(BUTTONS.slice(0, 5).reverse());
	});

	it("opens its menu with the arrow that a vertical toolbar goes along", async () => {
		const { log, desktop } = await drawRenderedDesktop({ orientation: "vertical" }, "more");
		await desktop.press("ArrowDown");
		expect([log, desktop.focused]).toEqual([["more true"], "more"]);
	});

	it.each([{ isOff: true }, { isFieldsetOff: true }])(
		"does nothing with %o, and says so",
		async (props) => {
			const { log, desktop, rerender } = await drawRenderedDesktop(props);
			// As in a browser, a fieldset that is off leaves nothing in it the focus.
			const isKept = !("isFieldsetOff" in props);
			for (const id of BUTTONS) {
				await tap(id);
				await desktop.focus(byId(id));
				expect(desktop.focused).toBe(isKept ? id : null);
				await desktop.press("Enter");
				expect(stopsIn(byId(id))).toEqual([`${id} [button,disabled]`]);
				expect(classesOf(id)).toContain("ui-disabled");
			}
			expect(byId("bold").style("opacity")).toBe("0.4");
			expect(byId("size").attribute("readonly") === true).toBe("isFieldsetOff" in props);
			expect(log).toEqual([]);
			await rerender({ isOff: false, isFieldsetOff: false });
			await tap("bold");
			expect(log).toEqual(["bold true"]);
		},
	);

	it("leaves the arrows a link alone in a fieldset that is off", async () => {
		const { desktop, rerender } = await drawRenderedDesktop({ isFieldsetOff: true }, "site");
		expect(await walk(desktop, "ArrowRight", 1)).toEqual(["site"]);
		expect(await walk(desktop, "ArrowLeft", 1)).toEqual(["site"]);
		expect(byId("size").attribute("disabled")).toBe(true);
		await rerender({ isFieldsetOff: false });
		expect(await walk(desktop, "ArrowRight", 2)).toEqual(["bold", "left"]);
	});

	it("is no dead end for the arrows while that component alone is off", async () => {
		const { log, desktop } = await drawRenderedDesktop({ isShareOff: true }, "spelling");
		expect(await walk(desktop, "ArrowRight", 2)).toEqual(["share", "more"]);
		await tap("share");
		expect(log).toEqual([]);
	});
});

describe("Popovers' triggers that are off and rendered as a toolbar's button and toggle", () => {
	it.each([
		{ focusableWhenDisabled: undefined, path: ["more", "two", "one"] },
		{ focusableWhenDisabled: false, path: ["two", "one", "two"] },
	])(
		"are off themselves, and the arrows go to $path with `focusableWhenDisabled={$focusableWhenDisabled}`",
		async ({ focusableWhenDisabled, path }) => {
			await render(ToolbarInTrigger, {
				systemInfo: { platform: "macOS" },
				props: { focusableWhenDisabled },
			});
			const desktop = startDesktop();
			await desktop.focus(byId("one"));
			expect(await walk(desktop, "ArrowRight", 3)).toEqual(path);
			expect(stopsIn(byId("pin"))).toEqual(["pin [button,disabled]"]);
			expect(stopsIn(byId("more"))).toEqual(["more [button,disabled]"]);
		},
	);
});
