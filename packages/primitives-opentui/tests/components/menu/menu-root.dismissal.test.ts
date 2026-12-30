import type { ComponentProps } from "svelte";
import { describe, expect, it, onTestFinished } from "vitest";

import { drawMenu } from "../../kit/kit-menu.js";
import { drawScreen } from "../../kit/kit-screen.svelte.js";
import MenuClosesInEffect from "./fixtures/menu-closes-in-effect.svelte";

const nested = [
	{ label: "Copy" },
	{ label: "Share", items: [{ label: "Mail" }, { label: "More", items: [{ label: "Fax" }] }] },
];

describe("Menu.Root", () => {
	it("closes on Escape and gives focus back to its trigger", async () => {
		const { log, openByMouse, press, listed, focused } = await drawMenu();
		await openByMouse();
		await press("Escape");
		expect(listed()).toBeNull();
		expect(focused()).toBe("trigger");
		expect(log).toEqual(["false:escape-key"]);
	});

	it("closes on Escape also while focus is outside it", async () => {
		const { openByMouse, focus, press, listed } = await drawMenu({ root: { modal: false } });
		await openByMouse();
		await focus("after");
		await press("Escape");
		expect(listed()).toBeNull();
	});

	it("stays open when a key listener of the app keeps Escape to itself", async () => {
		const { setup, openByMouse, press, listed } = await drawMenu();
		const keep = (key: { name: string; stopPropagation(): void }) => {
			if (key.name === "escape") {
				key.stopPropagation();
			}
		};
		setup.renderer.keyInput.prependListener("keypress", keep);
		onTestFinished(() => void setup.renderer.keyInput.off("keypress", keep));
		await openByMouse();
		await press("Escape");
		expect(listed()).not.toBeNull();
	});

	describe("a press outside", () => {
		it("closes it without pressing what is below, also without a Backdrop", async () => {
			const { log, openByMouse, click, listed, focused } = await drawMenu();
			await openByMouse();
			await click("after");
			expect(listed()).toBeNull();
			expect(log).toEqual(["false:outside-press"]);
			expect(focused()).toBe("trigger");
		});

		it("presses what it lands on with `modal={false}`", async () => {
			const { log, openByMouse, click, listed, focused } = await drawMenu({
				root: { modal: false },
			});
			await openByMouse();
			await click("after");
			expect(listed()).toBeNull();
			expect(log).toEqual(["false:outside-press", "after"]);
			expect(focused()).toBe("after");
		});

		it("on the trigger of a modal menu closes that as its own", async () => {
			const { log, openByMouse, click, listed } = await drawMenu();
			await openByMouse();
			await click("trigger");
			expect(listed()).toBeNull();
			expect(log).toEqual(["false:trigger-press"]);
		});

		it("on the Backdrop closes it", async () => {
			const { log, openByMouse, click, listed } = await drawMenu({ backdrop: {} });
			await openByMouse();
			await click("backdrop", 35);
			expect(listed()).toBeNull();
			expect(log).toEqual(["false:outside-press"]);
		});

		it("closes all of its submenus along, once each", async () => {
			const { log, openByKey, press, click, listed, focused } = await drawMenu({ items: nested });
			await openByKey();
			await press("Down");
			await press("Right");
			await press("Down");
			await press("Right");
			expect(listed("popup More")).not.toBeNull();
			log.length = 0;
			await click("after");
			for (const popup of ["popup", "popup Share", "popup More"]) {
				expect(listed(popup)).toBeNull();
			}
			expect([...log].sort()).toEqual([
				"More:false:outside-press",
				"Share:false:outside-press",
				"false:outside-press",
			]);
			expect(focused()).toBe("trigger");
		});

		it("isn't one in a submenu, nor one in the parent, which closes only that submenu", async () => {
			const { log, openByKey, press, click, listed } = await drawMenu({
				items: [{ label: "Wrap", kind: "checkbox" }, ...nested.slice(1)],
			});
			await openByKey();
			await press("Down");
			await press("Right");
			log.length = 0;
			await click("popup Share", 0);
			expect(log).toEqual([]);
			await click("item Wrap");
			expect(listed()).not.toBeNull();
			expect(listed("popup Share")).toBeNull();
			expect(log).toContain("Wrap:true:item-press");
		});
	});

	describe("Tab", () => {
		it("closes the menu and goes on past the trigger", async () => {
			const { log, openByKey, press, listed, focused } = await drawMenu();
			await openByKey();
			await press("Tab");
			expect(listed()).toBeNull();
			expect(focused()).toBe("after");
			expect(log).toEqual(["false:focus-out"]);
		});

		it("with Shift closes the menu and goes back to the trigger", async () => {
			const { log, openByKey, press, listed, focused } = await drawMenu();
			await openByKey();
			await press("Tab", { shift: true });
			expect(listed()).toBeNull();
			expect(focused()).toBe("trigger");
			expect(log).toEqual(["false:focus-out"]);
		});

		it("with Shift in a submenu closes that alone, back to its trigger", async () => {
			const { openByKey, press, listed, focused } = await drawMenu({ items: nested });
			await openByKey();
			await press("Down");
			await press("Right");
			await press("Tab", { shift: true });
			expect(listed("popup Share")).toBeNull();
			expect(listed()).not.toBeNull();
			expect(focused()).toBe("item Share");
		});

		it("keeps focus in the menu when the app cancels the close", async () => {
			const { openByKey, press, listed, focused } = await drawMenu({
				root: {
					onOpenChange: (_, details) => {
						if (details.reason === "focus-out") {
							details.cancel();
						}
					},
				},
			});
			await openByKey();
			await press("Tab", { shift: true });
			expect(listed()).not.toBeNull();
			expect(focused()).toBe("item Copy");
		});
	});

	describe("with a submenu open", () => {
		it("closes only that on Escape, and the next Escape closes the menu", async () => {
			const { log, openByKey, press, listed, focused } = await drawMenu({ items: nested });
			await openByKey();
			await press("Down");
			await press("Right");
			log.length = 0;
			await press("Escape");
			expect(listed("popup Share")).toBeNull();
			expect(listed()).not.toBeNull();
			expect(focused()).toBe("item Share");
			await press("Escape");
			expect(listed()).toBeNull();
			expect(log).toEqual(["Share:false:escape-key", "false:escape-key"]);
		});

		it("closes both on one Escape with the submenu's `closeParentOnEsc`", async () => {
			const { log, openByKey, press, listed, focused } = await drawMenu({
				items: [{ ...nested[1]!, root: { closeParentOnEsc: true } }],
			});
			await openByKey();
			await press("Right");
			log.length = 0;
			await press("Escape");
			expect(listed()).toBeNull();
			expect(focused()).toBe("trigger");
			expect([...log].sort()).toEqual(["Share:false:escape-key", "false:escape-key"]);
		});

		it("asks the menu around it once with `closeParentOnEsc`, which may say no", async () => {
			const { log, openByMouse, hover, wait, press, listed } = await drawMenu({
				items: [{ ...nested[1]!, root: { closeParentOnEsc: true } }],
				root: {
					onOpenChange(open, details) {
						if (open) return;
						details.cancel();
						details.allowPropagation();
					},
				},
			});
			await openByMouse();
			await hover("item Share");
			await wait();
			log.length = 0;
			await press("Escape");
			expect(listed()).not.toBeNull();
			expect([...log].sort()).toEqual(["Share:false:escape-key", "false:escape-key"]);
		});

		it("closes only a submenu that hover opened on Escape, focus still on its trigger", async () => {
			const { openByMouse, hover, wait, press, listed, focused } = await drawMenu({
				items: nested,
			});
			await openByMouse();
			await hover("item Share");
			await wait();
			expect(listed("popup Share")).not.toBeNull();
			expect(focused()).toBe("item Share");
			await press("Escape");
			expect(listed("popup Share")).toBeNull();
			expect(listed()).not.toBeNull();
		});
	});

	describe("closed by an effect of the app", () => {
		const draw = (props: ComponentProps<typeof MenuClosesInEffect>) =>
			drawScreen(MenuClosesInEffect, props);

		it("as it mounts, finishes closing", async () => {
			const { log, find } = await draw({ open: true });
			expect(find("popup")).toBeUndefined();
			expect(log).toEqual(["complete:false"]);
		});

		it("right after a press opened it, finishes closing", async () => {
			const { log, click, find } = await draw({});
			await click("trigger");
			expect(find("popup")).toBeUndefined();
			expect(log).toEqual(["complete:false"]);
		});
	});
});
