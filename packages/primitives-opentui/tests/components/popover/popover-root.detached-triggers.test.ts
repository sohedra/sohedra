import type { ComponentProps } from "svelte";
import { describe, expect, it } from "vitest";

import { drawScreen } from "../../kit/kit-screen.svelte.js";
import PopoverDetached from "./fixtures/popover-detached.svelte";

const ADA = "trigger Ada";
const GRACE = "trigger Grace";

const draw = (props: ComponentProps<typeof PopoverDetached> = {}) =>
	drawScreen(PopoverDetached, props);

describe("Popover.Root with a handle", () => {
	it("opens from each of its triggers, below it and with its payload", async () => {
		const { log, click, press, boxOf, linesOf, focused } = await draw();
		await click(GRACE);
		expect(linesOf("name")).toEqual(["Grace"]);
		expect(boxOf("popup")[0]).toBe(boxOf(GRACE)[0]);
		expect(linesOf(GRACE)).toEqual(["Grace ▲"]);
		expect(linesOf(ADA)).toEqual(["Ada ▼"]);
		await press("Escape");
		expect(focused()).toBe(GRACE);
		await click(ADA);
		await click("close");
		expect(focused()).toBe(ADA);
		expect(log).toEqual([
			`true:trigger-press:${GRACE}`,
			`false:escape-key:${GRACE}`,
			`true:trigger-press:${ADA}`,
			`false:close-press:${ADA}`,
		]);
	});

	it("goes to another trigger that is pressed, and closes for a press on that one", async () => {
		const { click, linesOf, find } = await draw();
		await click(ADA);
		await click(GRACE);
		expect(linesOf("name")).toEqual(["Grace"]);
		await click(GRACE);
		expect(find("popup")).toBeUndefined();
	});

	it("goes along under the mouse with `openOnHover`", async () => {
		const { hover, linesOf } = await draw({ openOnHover: true });
		await hover(ADA);
		await hover(GRACE);
		expect(linesOf("name")).toEqual(["Grace"]);
	});

	it("opens and closes from code, for a trigger it names", async () => {
		const { log, app, act, find, linesOf, boxOf, focus, focused } = await draw();
		await focus("after");
		await act(() => app.openFor(GRACE));
		expect(app.isOpen()).toBe(true);
		expect(linesOf("name")).toEqual(["Grace"]);
		expect(boxOf("popup")[0]).toBe(boxOf(GRACE)[0]);
		await act(app.closeAll);
		expect(app.isOpen()).toBe(false);
		expect(find("popup")).toBeUndefined();
		expect(focused()).toBe("after");
		expect(log).toEqual([`true:imperative-action:${GRACE}`, `false:imperative-action:${GRACE}`]);
	});

	it("does nothing from its triggers while it isn't there, and works once it is", async () => {
		const { props, act, click, find, linesOf } = await draw({ attached: false });
		await click(ADA);
		expect(find("popup")).toBeUndefined();
		props.attached = true;
		await act();
		await click(ADA);
		expect(linesOf("name")).toEqual(["Ada"]);
	});
});

describe("Popover.Viewport", () => {
	it("shows its content anew for another trigger, and says which way that lies", async () => {
		const { app, click, linesOf } = await draw();
		await click(GRACE);
		expect(linesOf("direction")).toEqual(["still"]);
		const before = app.made();
		await click("trigger Al");
		expect(linesOf("name")).toEqual(["Al"]);
		expect(linesOf("direction")).toEqual(["right"]);
		expect(app.made()).toBeGreaterThan(before);
		await click(ADA);
		expect(linesOf("direction")).toEqual(["left"]);
	});

	it("keeps its content for the next opening of the same trigger's popover as it is", async () => {
		const { app, click } = await draw();
		await click(ADA);
		expect(app.made()).toBe(1);
		await click("viewport");
		expect(app.made()).toBe(1);
	});
});
