import type { ComponentProps } from "svelte";
import { describe, expect, it } from "vitest";

import { drawScreen } from "../../kit/kit-screen.svelte.js";
import TooltipDetached from "./fixtures/tooltip-detached.svelte";

const ADA = "trigger Ada";
const GRACE = "trigger Grace";

const draw = (props: ComponentProps<typeof TooltipDetached> = {}) =>
	drawScreen(TooltipDetached, props);

describe("Tooltip.Root with a handle", () => {
	it("goes along with the mouse from trigger to trigger, with the payload of each", async () => {
		const { log, hover, linesOf, boxOf } = await draw();
		await hover(ADA);
		expect(linesOf("name")).toEqual(["Ada"]);
		expect(linesOf("direction")).toEqual(["still"]);
		await hover(GRACE);
		expect(linesOf("name")).toEqual(["Grace"]);
		expect(linesOf("direction")).toEqual(["right"]);
		expect(boxOf("popup")[0]).toBe(boxOf(GRACE)[0]);
		expect(linesOf(ADA)).toEqual(["Ada"]);
		expect(linesOf(GRACE)).toEqual(["Grace*"]);
		expect(log).toEqual([`true:trigger-hover:${ADA}`, `true:trigger-hover:${GRACE}`]);
	});

	it("goes along with Tab", async () => {
		const { focus, press, linesOf, find } = await draw();
		await press("Tab");
		expect(linesOf("name")).toEqual(["Ada"]);
		await press("Tab");
		expect(linesOf("name")).toEqual(["Grace"]);
		await focus(GRACE);
		await press("Escape");
		expect(find("popup")).toBeUndefined();
	});

	it("closes as the mouse goes to a disabled trigger", async () => {
		const { act, hover, find } = await draw({ disabled: "Grace" });
		await hover(ADA);
		await hover(GRACE);
		await act(() => new Promise((resolve) => setTimeout(resolve, 80)));
		expect(find("popup")).toBeUndefined();
	});

	it("opens and closes from code, for a trigger it names", async () => {
		const { log, app, act, find, linesOf } = await draw();
		await act(() => app.openFor(GRACE));
		expect(app.isOpen()).toBe(true);
		expect(linesOf("name")).toEqual(["Grace"]);
		await act(app.closeAll);
		expect(app.isOpen()).toBe(false);
		expect(find("popup")).toBeUndefined();
		expect(log).toEqual([`true:imperative-action:${GRACE}`, `false:imperative-action:${GRACE}`]);
	});

	it("starts open for the trigger of `defaultTriggerId`, and follows `triggerId`", async () => {
		const first = await draw({ root: { defaultOpen: true, defaultTriggerId: GRACE } });
		expect(first.linesOf("name")).toEqual(["Grace"]);
		const { props, act, linesOf } = await draw({ root: { open: true, triggerId: ADA } });
		expect(linesOf("name")).toEqual(["Ada"]);
		props.root = { open: true, triggerId: GRACE };
		await act();
		expect(linesOf("name")).toEqual(["Grace"]);
	});

	it("closes when the app takes its trigger away, unless the app cancels that", async () => {
		const { log, props, act, hover, find } = await draw();
		await hover(GRACE);
		props.names = ["Ada"];
		await act();
		await act();
		expect(find("popup")).toBeUndefined();
		expect(log.at(-1)).toMatch(/^false:none/);
		const kept = await draw({
			root: { onOpenChange: (open, details) => !open && details.cancel() },
		});
		await kept.hover(GRACE);
		kept.props.names = ["Ada"];
		await kept.act();
		await kept.act();
		expect(kept.find("popup")).toBeDefined();
	});
});
