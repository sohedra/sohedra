import { describe, expect, it } from "vitest";

import type { PopoverTriggerProps } from "../../../src/index.js";
import { type AppProps, drawPopover, TRIGGER } from "../../kit/kit-popover.js";

/** A click this long after a hover opened the popover closes it. */
const PATIENT_MS = 550;
/** Longer than a mouse may rest on its way to the popup. */
const AWAY_MS = 80;

/** The app with two triggers that open on hover, at once unless `trigger` says otherwise. */
const draw = (props: AppProps = {}, trigger: Partial<PopoverTriggerProps<string>> = {}) =>
	drawPopover({
		triggers: ["Account", "Team"].map((name) => ({
			name,
			props: { openOnHover: true, delay: 0, ...trigger },
		})),
		...props,
	});

describe("Popover.Trigger", () => {
	it("opens on no hover by default", async () => {
		const { hover, wait, shown } = await drawPopover();
		await hover(TRIGGER);
		await wait(350);
		expect(shown()).toBeNull();
	});

	describe("with `openOnHover`", () => {
		it("opens under the mouse, takes no focus, and closes once that is elsewhere", async () => {
			const { focus, hover, wait, shown, focused, told } = await draw();
			await focus("before");
			await hover(TRIGGER);
			expect(shown()).not.toBeNull();
			expect(focused()).toBe("before");
			await hover("page", 38);
			await wait(AWAY_MS);
			expect(shown()).toBeNull();
			expect(focused()).toBe("before");
			expect(told()).toEqual(["true:trigger-hover", "false:trigger-hover"]);
		});

		it("waits 300 ms by default for the mouse to rest", async () => {
			const { hover, wait, shown } = await draw({}, { delay: undefined });
			await hover(TRIGGER);
			await wait(150);
			expect(shown()).toBeNull();
			await wait(250);
			expect(shown()).not.toBeNull();
		});

		it("waits for `delay` again as the mouse moves on, and doesn't open for one that passes", async () => {
			const { hover, wait, shown } = await draw({}, { delay: 300 });
			await hover(TRIGGER);
			await wait(200);
			await hover(TRIGGER, 3);
			await wait(150);
			expect(shown()).toBeNull();
			await hover("page", 38);
			await wait(350);
			expect(shown()).toBeNull();
		});

		it("waits for `closeDelay`, and stays when the mouse is back in time", async () => {
			const { hover, wait, shown } = await draw({}, { closeDelay: 200 });
			await hover(TRIGGER);
			await hover("page", 38);
			await wait(50);
			expect(shown()).not.toBeNull();
			await hover(TRIGGER);
			await wait(300);
			expect(shown()).not.toBeNull();
			await hover("page", 38);
			await wait(350);
			expect(shown()).toBeNull();
		});

		it("stays open while the mouse is in the popup, also once a control there is pressed", async () => {
			const { hover, click, wait, shown, told } = await draw();
			await hover(TRIGGER);
			await hover("popup", 2);
			await click("rename");
			await wait(AWAY_MS);
			expect(shown()).not.toBeNull();
			await hover("page", 38);
			await wait(AWAY_MS);
			expect(shown()).toBeNull();
			expect(told()).toEqual(["true:trigger-hover", "rename", "false:trigger-hover"]);
		});

		it("stays open while the mouse crosses the gap to the popup", async () => {
			const { hover, moveTo, wait, shown } = await draw({ positioner: { sideOffset: 3 } });
			await hover(TRIGGER);
			for (const dy of [1, 2, 3, 4]) {
				await moveTo(TRIGGER, { dx: 1 + dy, dy });
			}
			await wait(AWAY_MS);
			expect(shown()).not.toBeNull();
		});

		it("waits for `closeDelay` too as the mouse leaves the popup", async () => {
			const { hover, wait, shown } = await draw({}, { closeDelay: 300 });
			await hover(TRIGGER);
			await hover("popup", 2);
			await hover("page", 38);
			await wait(100);
			expect(shown()).not.toBeNull();
			await wait(350);
			expect(shown()).toBeNull();
		});

		it("goes along to another trigger at once, whatever that one's delay", async () => {
			const { hover, shown, boxOf, told } = await draw({
				triggers: [
					{ name: "Account", props: { openOnHover: true, delay: 0 } },
					{ name: "Team", props: { openOnHover: true, delay: 1000 } },
				],
			});
			await hover(TRIGGER);
			await hover("trigger Team");
			expect(shown()![0]).toBe("Team");
			expect(boxOf("popup")[0]).toBe(boxOf("trigger Team")[0]);
			expect(told()).toEqual(["true:trigger-hover", "true:trigger-hover"]);
		});

		it("is pinned by a quick click, which gives the popup focus", async () => {
			const { hover, click, wait, shown, focused, told } = await draw();
			await hover(TRIGGER);
			await click(TRIGGER);
			expect(focused()).toBe("rename");
			await hover("page", 38);
			await wait(AWAY_MS);
			expect(shown()).not.toBeNull();
			expect(told()).toEqual(["true:trigger-hover", "true:trigger-press"]);
		});

		it("closes on a second quick click, and on one some time after the hover", async () => {
			const quick = await draw();
			await quick.hover(TRIGGER);
			await quick.click(TRIGGER);
			await quick.click(TRIGGER);
			expect(quick.shown()).toBeNull();
			const patient = await draw();
			await patient.hover(TRIGGER);
			await patient.wait(PATIENT_MS);
			await patient.click(TRIGGER);
			expect(patient.shown()).toBeNull();
		});

		it("is pinned when it is clicked before the hover opened it", async () => {
			const { hover, click, wait, shown, told } = await draw({}, { delay: 200 });
			await hover(TRIGGER);
			await click(TRIGGER);
			await wait(300);
			await hover("page", 38);
			await wait(AWAY_MS);
			expect(shown()).not.toBeNull();
			expect(told()).toEqual(["true:trigger-press"]);
		});

		it("doesn't open again under a mouse that rests, until that comes back", async () => {
			const { hover, press, wait, shown } = await draw();
			await hover(TRIGGER);
			await press("Escape");
			await wait(AWAY_MS);
			await hover(TRIGGER, 3);
			expect(shown()).toBeNull();
			await hover("page", 38);
			await hover(TRIGGER);
			expect(shown()).not.toBeNull();
		});

		it("doesn't open after all when the app closes it, or takes it away, while the hover waits", async () => {
			const closed = await draw({}, { delay: 200 });
			await closed.hover(TRIGGER);
			await closed.act(closed.app.close);
			await closed.wait(300);
			const gone = await draw({}, { delay: 200 });
			await gone.hover(TRIGGER);
			gone.props.mounted = false;
			await gone.wait(300);
			expect([...closed.told(), ...gone.told()]).toEqual([]);
		});

		it("reports no close after the app closed it itself", async () => {
			const { app, act, hover, wait, told, shown } = await draw(
				{ open: false },
				{ closeDelay: 150 },
			);
			await hover(TRIGGER);
			await hover("page", 38);
			await act(() => app.setOpen(false));
			await wait(250);
			expect(shown()).toBeNull();
			expect(told()).toEqual(["true:trigger-hover"]);
		});

		it("stays open with a popover that was opened in it, also once the mouse left both", async () => {
			const { hover, click, wait, shown, shownInside, press, focused } = await draw({ inner: {} });
			await hover(TRIGGER);
			await click("more");
			await hover("inner", 2);
			await hover("page", 38);
			await wait(AWAY_MS);
			expect([shown() !== null, shownInside() !== null]).toEqual([true, true]);
			await press("Escape");
			expect([shown() !== null, shownInside() !== null]).toEqual([true, false]);
			expect(focused()).toBe("more");
			// The press in it holds it open from then on.
			await hover("popup", 2);
			await hover("page", 38);
			await wait(AWAY_MS);
			expect(shown()).not.toBeNull();
		});

		it("closes with a popover in it that hover opened too, once the mouse left both", async () => {
			const { hover, wait, shown, shownInside } = await draw({
				inner: {},
				innerTrigger: { openOnHover: true, delay: 0 },
			});
			await hover(TRIGGER);
			await hover("more");
			await hover("inner", 2);
			await wait(AWAY_MS);
			expect([shown() !== null, shownInside() !== null]).toEqual([true, true]);
			await hover("page", 38);
			await wait(AWAY_MS);
			expect([shown(), shownInside()]).toEqual([null, null]);
		});

		it("covers nothing with a Backdrop until it is pinned", async () => {
			const { hover, find, click } = await draw({ backdrop: {} });
			await hover(TRIGGER);
			expect(find("backdrop")!.visible).toBe(false);
			await click(TRIGGER);
			expect(find("backdrop")!.visible).toBe(true);
		});
	});
});
