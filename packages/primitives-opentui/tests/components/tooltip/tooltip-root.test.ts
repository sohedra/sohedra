import { describe, expect, it, onTestFinished } from "vitest";

import type { TooltipRootChangeEventDetails } from "../../../src/index.js";
import { type AppProps, drawTooltip } from "../../kit/kit-tooltip.js";

/** The app with one tooltip, whose Root has `root`. */
const draw = (root: NonNullable<AppProps["tips"]>[number]["root"]) =>
	drawTooltip({ tips: [{ name: "Bold", root }] });

describe("Tooltip.Root", () => {
	it("opens and closes as the app sets `open`, without telling it", async () => {
		const { app, act, isShown, told, linesOf } = await drawTooltip({ open: false });
		await act(() => app.setOpen(true));
		expect(isShown()).toBe(true);
		expect(linesOf("Bold")).toEqual(["Bold*"]);
		await act(() => app.setOpen(false));
		expect(isShown()).toBe(false);
		expect(told()).toEqual([]);
	});

	it("is open from the start with `defaultOpen`, and closes as the mouse leaves the button", async () => {
		const { hover, leave, wait, isShown, told } = await draw({ defaultOpen: true });
		expect(isShown()).toBe(true);
		await hover("Bold");
		await leave();
		await wait(80);
		expect(isShown()).toBe(false);
		expect(told()).toEqual(["Bold:false:trigger-hover"]);
	});

	it("stays closed, or open, when the app cancels the change", async () => {
		const closed = await draw({ onOpenChange: (_, details) => details.cancel() });
		await closed.hover("Bold");
		expect(closed.isShown()).toBe(false);
		const open = await draw({
			defaultOpen: true,
			onOpenChange: (_, details) => details.cancel(),
		});
		await open.press("Escape");
		await open.click("page", 45);
		expect(open.isShown()).toBe(true);
		expect(open.told()).toEqual(["Bold:false:escape-key", "Bold:false:outside-press"]);
	});

	it("stays as it is when the app keeps its own `open`", async () => {
		const { hover, isShown, linesOf, told } = await drawTooltip({ open: false, keepsOpen: true });
		await hover("Bold");
		expect(isShown()).toBe(false);
		expect(linesOf("Bold")).toEqual(["Bold"]);
		expect(told()).toEqual(["Bold:true:trigger-hover"]);
	});

	it("names its trigger and the event as it opens and closes", async () => {
		const heard: TooltipRootChangeEventDetails[] = [];
		const { hover, click, tabTo, press } = await draw({
			onOpenChange: (_, details) => void heard.push(details),
		});
		await hover("Bold");
		await click("Bold");
		await tabTo();
		await press("Escape");
		expect(heard.map(({ trigger }) => trigger?.renderable?.id)).toEqual(heard.map(() => "Bold"));
		const events = heard.map(({ event }) => event && ("name" in event ? event.name : event.type));
		// No event of the terminal says that focus came.
		expect(events).toEqual(["over", "down", undefined, "escape"]);
	});

	it("tells once when an opening and a close are done", async () => {
		const completed: boolean[] = [];
		const { hover, leave, wait } = await draw({
			onOpenChangeComplete: (open) => void completed.push(open),
		});
		await hover("Bold");
		expect(completed).toEqual([true]);
		await leave();
		await wait(80);
		expect(completed).toEqual([true, false]);
	});

	it("close() closes it, and unmount() takes away a popup that the app kept", async () => {
		const { app, act, hover, isShown, linesOf, told } = await draw({
			onOpenChange: (open, details) => {
				if (!open) {
					details.preventUnmountOnClose();
				}
			},
		});
		await hover("Bold");
		await act(app.close);
		expect(told()).toEqual(["Bold:true:trigger-hover", "Bold:false:imperative-action"]);
		expect(linesOf("Bold")).toEqual(["Bold"]);
		expect(isShown()).toBe(true);
		await act(app.unmount);
		expect(isShown()).toBe(false);
	});

	it("closes for a press elsewhere, which goes to what is there", async () => {
		const { tabTo, click, isShown, told, focused } = await drawTooltip();
		await tabTo();
		await click("after");
		expect(isShown()).toBe(false);
		expect(focused()).toBe("after");
		expect(told()).toEqual(["Bold:true:trigger-focus", "Bold:false:outside-press", "after"]);
	});

	it.each([
		{ allows: false, heard: [] },
		{ allows: true, heard: ["escape"] },
	])(
		"lets the app hear the Escape that closes it: $heard with allowPropagation=$allows",
		async ({ allows, heard }) => {
			const names: string[] = [];
			const { setup, press, isShown } = await draw({
				defaultOpen: true,
				onOpenChange: (_, details) => allows && details.allowPropagation(),
			});
			const { keyInput } = setup.renderer;
			const hear = ({ name }: { name: string }) => void names.push(name);
			keyInput.on("keypress", hear);
			onTestFinished(() => void keyInput.off("keypress", hear));
			await press("Escape");
			expect(isShown()).toBe(false);
			expect(names).toEqual(heard);
		},
	);

	describe("disabled", () => {
		it.each(["root", "trigger"] as const)(
			"on its %s opens it neither for the mouse nor for Tab, and leaves the button on",
			async (part) => {
				const { hover, wait, tabTo, press, focused, told } = await drawTooltip({
					tips: [{ name: "Bold", [part]: { disabled: true } }],
				});
				await hover("Bold");
				await wait(30);
				await tabTo();
				expect(focused()).toBe("Bold");
				await press("Enter");
				expect(told()).toEqual(["Bold"]);
			},
		);

		it("closes it when the app sets it while it is open", async () => {
			const { props, act, hover, isShown, told } = await drawTooltip();
			await hover("Bold");
			props.tips = [{ name: "Bold", root: { disabled: true } }];
			await act();
			expect(isShown()).toBe(false);
			expect(told()).toEqual(["Bold:true:trigger-hover", "Bold:false:disabled"]);
		});
	});

	it("that goes while it is open takes the tooltip along, and leaves no listener", async () => {
		const { props, act, setup, hover, isShown, told } = await drawTooltip();
		const { keyInput } = setup.renderer;
		const before = keyInput.listenerCount("keypress");
		await hover("Bold");
		expect(keyInput.listenerCount("keypress")).toBeGreaterThan(before);
		props.mounted = false;
		await act();
		expect(isShown()).toBe(false);
		expect(keyInput.listenerCount("keypress")).toBe(before);
		expect(told()).toEqual(["Bold:true:trigger-hover"]);
	});

	it("many in one app make Node.js warn of no leak as focus goes through them", async () => {
		const warned: string[] = [];
		const onWarning = ({ message }: Error) => void warned.push(message);
		process.on("warning", onWarning);
		onTestFinished(() => void process.off("warning", onWarning));
		const tips = Array.from({ length: 12 }, (_, index) => ({ name: `${index}` }));
		const { tabTo, press, isShown } = await drawTooltip({ tips }, { width: 80, height: 20 });
		await tabTo();
		for (let i = 0; i < 11; i++) {
			await press("Tab");
		}
		expect(isShown("11")).toBe(true);
		expect(warned.filter((message) => message.includes("leak"))).toEqual([]);
	});
});
