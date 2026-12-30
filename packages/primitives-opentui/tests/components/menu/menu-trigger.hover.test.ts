import { describe, expect, it } from "vitest";

import { type AppProps, drawMenu } from "../../kit/kit-menu.js";
import type { AppItem } from "./fixtures/menu-app.svelte";

/** A click this long after a hover opened the menu closes it. */
const PATIENT_MS = 550;

const SHARE: AppItem[] = [
	{ label: "Copy" },
	{ label: "Share", items: [{ label: "Mail" }, { label: "Chat" }] },
];

/** The app with a trigger that opens on hover, at once unless `trigger` says otherwise. */
const draw = ({ trigger, ...props }: AppProps = {}) =>
	drawMenu({ ...props, trigger: { openOnHover: true, delay: 0, ...trigger } });

describe("Menu.Trigger", () => {
	it("opens on no hover by default", async () => {
		const { hover, wait, listed } = await drawMenu();
		await hover("trigger");
		await wait();
		expect(listed()).toBeNull();
	});

	describe("with `openOnHover`", () => {
		it("opens under the mouse, and closes once that is elsewhere", async () => {
			const { log, hover, wait, listed } = await draw();
			await hover("trigger");
			expect(listed()).not.toBeNull();
			await hover("page", 35);
			await wait();
			expect(listed()).toBeNull();
			expect(log).toEqual(["true:trigger-hover", "false:trigger-hover"]);
		});

		it("waits for `delay`, and doesn't open for a mouse that only passes", async () => {
			const { hover, wait, listed } = await draw({ trigger: { delay: 150 } });
			await hover("trigger");
			await wait(50);
			expect(listed()).toBeNull();
			await hover("page", 35);
			await wait();
			expect(listed()).toBeNull();
			await hover("trigger");
			await wait();
			expect(listed()).not.toBeNull();
		});

		it("waits for `closeDelay`, and stays when the mouse is back in time", async () => {
			const { hover, wait, listed } = await draw({ trigger: { closeDelay: 200 } });
			await hover("trigger");
			await hover("page", 35);
			await wait(50);
			expect(listed()).not.toBeNull();
			await hover("trigger");
			await wait();
			expect(listed()).not.toBeNull();
			await hover("page", 35);
			await wait(350);
			expect(listed()).toBeNull();
		});

		it("stays open while the mouse is in its popup, and closes as that leaves", async () => {
			const { hover, wait, listed, highlighted } = await draw();
			await hover("trigger");
			await hover("item Cut");
			await wait();
			expect(highlighted()).toEqual(["Cut"]);
			await hover("page", 35);
			await wait();
			expect(listed()).toBeNull();
		});

		it("stays open while the mouse goes on into a submenu of it", async () => {
			const { log, hover, wait, listed, click } = await draw({ items: SHARE });
			await hover("trigger");
			await hover("item Share");
			await wait();
			await hover("item Mail");
			await wait();
			expect(listed()).not.toBeNull();
			expect(listed("popup Share")).not.toBeNull();
			await click("item Mail");
			expect(listed()).toBeNull();
			expect(log.at(-1)).toMatch(/false:item-press$/);
		});

		it("highlights nothing as it opens, and the arrows go in", async () => {
			const { focus, hover, press, focused, highlighted } = await draw();
			await focus("trigger");
			await hover("trigger");
			expect(highlighted()).toEqual([]);
			await press("Down");
			expect(focused()).toBe("item Copy");
		});

		it("covers nothing: what is below the menu can still be pressed", async () => {
			const { log, hover, click } = await draw({ backdrop: {} });
			await hover("trigger");
			await click("before");
			expect(log).toContain("before");
		});

		it("stays open on a quick click after the hover, and then no longer minds the mouse", async () => {
			const { log, hover, click, wait, listed } = await draw({ root: { modal: false } });
			await hover("trigger");
			await click("trigger");
			await hover("page", 35);
			await wait();
			expect(listed()).not.toBeNull();
			expect(log).toEqual(["true:trigger-hover", "true:trigger-press"]);
		});

		it("closes on a second quick click after the hover", async () => {
			const { hover, click, listed } = await draw({ root: { modal: false } });
			await hover("trigger");
			await click("trigger");
			await click("trigger");
			expect(listed()).toBeNull();
		});

		it("closes on a click some time after the hover", async () => {
			const { hover, click, wait, listed } = await draw({ root: { modal: false } });
			await hover("trigger");
			await wait(PATIENT_MS);
			await click("trigger");
			expect(listed()).toBeNull();
		});

		it("stays open when it is clicked before the hover opened it", async () => {
			const { log, hover, click, wait, listed } = await draw({
				root: { modal: false },
				trigger: { delay: 100 },
			});
			await hover("trigger");
			await click("trigger");
			await wait();
			expect(listed()).not.toBeNull();
			expect(log).toEqual(["true:trigger-press"]);
		});

		it("closes as the mouse leaves after a press that was dragged out of it", async () => {
			const { hover, hold, letGo, wait, listed } = await draw();
			await hover("trigger");
			await hover("item Cut");
			await hold("item Cut");
			await hover("page", 35);
			await letGo("page", 35);
			await hover("page", 36);
			await wait();
			expect(listed()).toBeNull();
		});

		it("stays open however the mouse moves when a key or the app opened it", async () => {
			const byKey = await draw({ root: { modal: false } });
			await byKey.openByKey();
			await byKey.hover("item Cut");
			await byKey.hover("page", 35);
			await byKey.wait();
			expect(byKey.listed()).not.toBeNull();
			const byApp = await draw({ root: { modal: false }, open: true });
			await byApp.hover("item Cut");
			await byApp.hover("page", 35);
			await byApp.wait();
			expect(byApp.listed()).not.toBeNull();
		});

		it("opens again on the next hover after a click closed it by an item", async () => {
			const { hover, click, wait, listed } = await draw();
			await hover("trigger");
			await click("trigger");
			await click("item Copy");
			expect(listed()).toBeNull();
			await hover("page", 35);
			await hover("trigger");
			await wait();
			expect(listed()).not.toBeNull();
		});

		it("doesn't open after all when the app closes the menu while the hover waits", async () => {
			const { app, act, hover, wait, listed } = await draw({ trigger: { delay: 100 } });
			await hover("trigger");
			await act(app.close);
			await wait();
			expect(listed()).toBeNull();
		});

		it("doesn't open after all when keys opened and closed the menu while the hover waits", async () => {
			const { hover, openByKey, press, wait, listed } = await draw({ trigger: { delay: 300 } });
			await hover("trigger");
			await openByKey();
			await press("Escape");
			await wait(500);
			expect(listed()).toBeNull();
		});

		it("stays open with a submenu that the mouse was in, once it left both", async () => {
			const { hover, wait, listed } = await draw({ items: SHARE });
			await hover("trigger");
			await hover("item Share");
			await wait();
			await hover("item Mail");
			await hover("page", 35);
			await wait(400);
			expect(listed("popup Share")).not.toBeNull();
			expect(listed()).not.toBeNull();
		});

		it("reports the close of an opening the app declined, once the mouse leaves", async () => {
			const { log, hover, wait, listed } = await draw({ open: false, keepsOpen: true });
			await hover("trigger");
			expect(listed()).toBeNull();
			await hover("page", 35);
			await wait();
			expect(log).toEqual(["true:trigger-hover", "false:trigger-hover"]);
		});
	});
});
