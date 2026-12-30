import { fireEvent, hostApp, render } from "@sohedra/svelte-lynx/testing";
import { describe, expect, it, vi } from "vitest";

import { startDesktop } from "../../kit/kit-focus.js";
import {
	byId,
	checked,
	cover,
	drawDesktop,
	highlighted,
	isShown,
	type MenuPageProps,
	popups,
} from "../../kit/kit-menu.js";
import { holdTimers, later } from "../../kit/kit-time.js";
import MenuDetached from "./fixtures/menu-detached.svelte";
import { FILE_AND_MORE } from "./fixtures/menu-page.svelte";

holdTimers();

/** What onItemHighlighted told: the item's label and the reason. */
function followHighlights() {
	const told: unknown[][] = [];
	return {
		told,
		onItemHighlighted: (_item: unknown, details: { reason: string; label?: string | undefined }) =>
			void told.push([details.label, details.reason]),
	};
}

describe("The mouse over a menu's items", () => {
	it("highlights and focuses the item it moves over", async () => {
		const { desktop } = await drawDesktop({ defaultOpen: true });
		await desktop.hover(byId("Open"));
		expect([highlighted(), desktop.focused]).toEqual([["Open"], "Open"]);
	});

	it("moves the highlight from one item to the next without a moment of none", async () => {
		const { told, onItemHighlighted } = followHighlights();
		const { desktop } = await drawDesktop({ defaultOpen: true, onItemHighlighted });
		await desktop.hover(byId("Open"));
		await desktop.hover(byId("Rename"));
		await later();
		expect(told).toEqual([
			["Open", "pointer"],
			["Rename", "pointer"],
		]);
	});

	it.each([
		{ to: "out of the window", id: null },
		{ to: "to the popup's edge", id: "popup" },
	])("takes the highlight away as it goes $to, so Enter presses nothing", async ({ id }) => {
		const { told, onItemHighlighted } = followHighlights();
		const { log, desktop } = await drawDesktop({ defaultOpen: true, onItemHighlighted });
		await desktop.hover(byId("Open"));
		await desktop.hover(id === null ? null : byId(id));
		await later();
		expect(told).toEqual([
			["Open", "pointer"],
			[undefined, "pointer"],
		]);
		expect(desktop.focused).toBe("popup");
		await desktop.press("Enter");
		await desktop.press(" ");
		expect(log).toEqual(["opened"]);
	});

	it("lets the arrows start anew once it has left", async () => {
		const { desktop } = await drawDesktop({ defaultOpen: true });
		await desktop.hover(byId("Rename"));
		await desktop.hover(null);
		await later();
		await desktop.press("ArrowDown");
		expect([highlighted(), desktop.focused]).toEqual([["New"], "New"]);
	});

	it("hands the highlight to the keys, and takes it back with its next move", async () => {
		const { log, desktop } = await drawDesktop({ defaultOpen: true });
		await desktop.hover(byId("Open"));
		await desktop.press("ArrowDown");
		expect([highlighted(), desktop.focused]).toEqual([["Rename"], "Rename"]);
		await desktop.hover(byId("Open"));
		expect([highlighted(), desktop.focused]).toEqual([["Open"], "Open"]);
		await desktop.press("Enter");
		expect(log).toContain("Open");
	});

	it("leaves the highlight that the keys moved as it goes from the item it rested on", async () => {
		const { desktop } = await drawDesktop({ defaultOpen: true });
		await desktop.hover(byId("Open"));
		await desktop.press("ArrowDown");
		await desktop.hover(null);
		await later();
		expect([highlighted(), desktop.focused]).toEqual([["Rename"], "Rename"]);
	});

	it("highlights an item that is off, and scrolls nothing", async () => {
		const { log, desktop } = await drawDesktop({
			defaultOpen: true,
			entries: [{ name: "a" }, { name: "b", disabled: true }],
		});
		await later();
		const scrolls = vi.fn();
		hostApp.answer("scrollIntoView", scrolls);
		await desktop.hover(byId("b"));
		expect(highlighted()).toEqual(["b"]);
		await desktop.click(byId("b"));
		expect(scrolls).not.toHaveBeenCalled();
		expect(log).toEqual(["opened"]);
	});

	it("highlights nothing while the menu is off", async () => {
		const { desktop } = await drawDesktop({ open: true, disabled: true });
		await desktop.hover(byId("Open"));
		expect(highlighted()).toEqual([]);
	});
});

const TRIGGER = { left: 24, top: 100, width: 340, height: 48 };

/** The menu on a desktop, with the mouse button down on its trigger for `ms`. */
async function holdTrigger(props: MenuPageProps = {}, ms = 0) {
	const page = await drawDesktop(props);
	await fireEvent.layout(byId("trigger"), TRIGGER);
	await page.desktop.hold(byId("trigger"));
	await later(ms);
	expect(isShown("popup")).toBe(true);
	return page;
}

describe("One press from a menu's trigger to an item", () => {
	it("opens the menu and presses the item the button is released on", async () => {
		const { log, desktop } = await holdTrigger({}, 400);
		await desktop.release(byId("Open"));
		await later();
		expect(log).toEqual(["open trigger-press", "opened", "Open", "close item-press", "closed"]);
		expect(desktop.focused).toBe("trigger");
	});

	it("calls the item's handler once, with a tap that it can stop", async () => {
		const taps: string[] = [];
		const { log, desktop } = await holdTrigger(
			{
				parts: {
					onItemTap(name, event) {
						taps.push(`${name} ${event.type}`);
						event.preventSohedraHandler();
					},
				},
			},
			400,
		);
		await desktop.release(byId("Open"));
		await fireEvent(byId("Open"), "tap");
		await later();
		expect(taps).toEqual(["Open tap"]);
		expect(isShown("popup")).toBe(true);
		expect(log).toEqual(["open trigger-press", "opened", "Open"]);
	});

	it("ticks a setting once, and the arrows go on from it", async () => {
		const { desktop } = await holdTrigger(
			{ entries: [{ name: "New" }, { kind: "setting", name: "Wrap" }, { name: "Quit" }] },
			400,
		);
		await desktop.release(byId("Wrap"));
		await fireEvent(byId("Wrap"), "tap");
		await later();
		expect(checked()).toEqual(["Wrap"]);
		await desktop.press("ArrowDown");
		expect([highlighted(), desktop.focused]).toEqual([["Quit"], "Quit"]);
	});

	it("presses nothing on an item that the popup put under the mouse, also with its tap", async () => {
		const { log, desktop } = await holdTrigger({}, 100);
		await desktop.release(byId("New"));
		await fireEvent(byId("New"), "tap");
		await later();
		expect(isShown("popup")).toBe(true);
		expect(log).toEqual(["open trigger-press", "opened"]);
		await desktop.click(byId("New"));
		expect(log.slice(2)).toEqual(["New", "close item-press", "closed"]);
	});

	it("presses nothing so on an item of a submenu that opens with the menu", async () => {
		const recent = { root: { defaultOpen: true }, entries: [{ name: "notes" }] };
		const { log, desktop } = await holdTrigger({
			entries: [{ kind: "submenu", name: "Recent", ...recent }],
		});
		await desktop.release(byId("notes"));
		await fireEvent(byId("notes"), "tap");
		await later();
		expect([popups(), log]).toEqual([
			["popup", "Recent popup"],
			["open trigger-press", "opened"],
		]);
	});

	it("presses nothing so in a menu that a press opened before", async () => {
		const { log, desktop } = await holdTrigger({}, 400);
		await desktop.press("Escape");
		await later();
		log.length = 0;
		await desktop.hold(byId("trigger"));
		await later(100);
		await desktop.release(byId("New"));
		await later();
		expect(log).toEqual(["open trigger-press", "opened"]);
	});

	it("presses no button that the popup put under the mouse", async () => {
		const heard: string[] = [];
		const pin = (name: string) => ({ ontap: () => void heard.push(name) });
		const { log, desktop } = await holdTrigger({ parts: { pin } });
		await desktop.release(byId("pin Open"));
		await fireEvent(byId("pin Open"), "tap");
		await later();
		expect([heard, log]).toEqual([[], ["open trigger-press", "opened"]]);
		await desktop.click(byId("pin Open"));
		expect(heard).toEqual(["Open"]);
	});

	it("presses nothing on an item that is off", async () => {
		const ontap = vi.fn();
		const { log, desktop } = await holdTrigger(
			{ entries: [{ name: "a", disabled: true }], parts: { item: { ontap } } },
			400,
		);
		await desktop.release(byId("a"));
		expect(ontap).not.toHaveBeenCalled();
		expect(log).toEqual(["open trigger-press", "opened"]);
	});

	it("opens no submenu with the release on its trigger", async () => {
		const { desktop } = await holdTrigger({ entries: FILE_AND_MORE }, 400);
		await desktop.release(byId("Recent"));
		await later();
		expect(popups()).toEqual(["popup"]);
	});

	it("goes on into a submenu that opens with the menu", async () => {
		const { log, desktop } = await holdTrigger(
			{
				entries: [
					{
						kind: "submenu",
						name: "Recent",
						entries: [{ name: "notes" }],
						root: { defaultOpen: true },
					},
				],
			},
			400,
		);
		expect(popups()).toEqual(["popup", "Recent popup"]);
		await desktop.release(byId("Recent popup"));
		await fireEvent(byId("Recent popup"), "tap");
		await later();
		expect(popups()).toEqual(["popup", "Recent popup"]);
		expect(log.join()).not.toContain("close");
	});

	it("presses an item in such a submenu", async () => {
		const recent = { root: { defaultOpen: true }, entries: [{ name: "notes" }] };
		const { log, desktop } = await holdTrigger(
			{ entries: [{ kind: "submenu", name: "Recent", ...recent }] },
			400,
		);
		await desktop.release(byId("notes"));
		await later();
		expect([popups(), log.filter((entry) => entry === "notes")]).toEqual([[], ["notes"]]);
	});

	it("closes the menu again when the button is released outside it", async () => {
		const { log, desktop } = await holdTrigger({}, 400);
		await desktop.release(byId("page"));
		expect(isShown("popup")).toBe(false);
		expect(log).toContain("close cancel-open");
	});

	it.each([
		{ px: 5, isOpen: true },
		{ px: 6, isOpen: false },
	])("slips $px px off the trigger, and leaves it open: $isOpen", async ({ px, isOpen }) => {
		await holdTrigger();
		await fireEvent(byId("page"), "mouseup", { pageX: 100, pageY: TRIGGER.top - px });
		expect(isShown("popup")).toBe(isOpen);
	});

	it("leaves the menu open when the button is released in the popup beside the items", async () => {
		const { desktop } = await holdTrigger({}, 400);
		await desktop.release(byId("popup"));
		await later();
		expect(isShown("popup")).toBe(true);
	});

	it("isn't one more press on an item that a click takes later", async () => {
		const { log, desktop } = await holdTrigger({ parts: { item: { closeOnClick: false } } }, 400);
		await desktop.release(byId("trigger"));
		await later();
		await desktop.click(byId("Open"));
		expect(log).toEqual(["open trigger-press", "opened", "Open"]);
	});

	it("doesn't start on another item", async () => {
		const { log, desktop } = await drawDesktop({ defaultOpen: true });
		await later(400);
		await desktop.hold(byId("New"));
		await desktop.release(byId("Open"));
		await later();
		expect(log).toEqual(["opened"]);
	});

	it.each(["page", "Open"])(
		"changes nothing in a menu that was opened anew since, with its release on %s",
		async (id) => {
			const { log, desktop } = await holdTrigger({ modal: false }, 400);
			await desktop.press("Escape");
			await later();
			await desktop.press("Enter");
			await later();
			log.length = 0;
			await desktop.release(byId(id));
			await later();
			expect([isShown("popup"), log]).toEqual([true, []]);
		},
	);

	it("leaves the open menu in use when the app takes the trigger away during it", async () => {
		const { log, desktop, rerender } = await holdTrigger({}, 400);
		await rerender({ hasTrigger: false });
		await desktop.click(byId("Open"));
		expect(log).toContain("Open");
	});
});

describe("A click on a menu's trigger with the mouse", () => {
	it("opens the menu once, as the button goes down, and calls the trigger's handler", async () => {
		const ontap = vi.fn();
		const { log, desktop } = await drawDesktop({ trigger: { ontap } });
		await desktop.hold(byId("trigger"));
		expect(isShown("popup")).toBe(true);
		expect(ontap).not.toHaveBeenCalled();
		await desktop.release(byId("trigger"));
		await fireEvent(byId("trigger"), "tap");
		await later();
		expect(isShown("popup")).toBe(true);
		expect(log).toEqual(["open trigger-press", "opened"]);
		expect(ontap).toHaveBeenCalledOnce();
	});

	it("opens nothing once the app's `onmousedown` handler stops the press", async () => {
		const { log, desktop } = await drawDesktop({
			trigger: { onmousedown: (event) => event.preventSohedraHandler() },
		});
		await desktop.click(byId("trigger"));
		await later();
		expect([isShown("popup"), log]).toEqual([false, []]);
		await desktop.focus(byId("trigger"));
		await desktop.press("Enter");
		expect(isShown("popup")).toBe(true);
	});

	it.each([true, false])("closes it again with the next one, modal: %s", async (modal) => {
		const { log, desktop } = await drawDesktop({ modal });
		await desktop.click(byId("trigger"));
		await later();
		await desktop.click(cover() ?? byId("trigger"));
		await later();
		expect(isShown("popup")).toBe(false);
		expect(log.filter((what) => what.startsWith("open "))).toHaveLength(1);
	});

	it("closes it with the second press of a quick double click", async () => {
		const { desktop } = await drawDesktop({ modal: false });
		await desktop.click(byId("trigger"));
		await later(50);
		await desktop.hold(byId("trigger"));
		await later(80);
		await desktop.release(byId("trigger"));
		await fireEvent(byId("trigger"), "tap");
		await later();
		expect(isShown("popup")).toBe(false);
	});

	it("asks for no second close as it is released outside, once the app refused the first", async () => {
		const { log, desktop } = await drawDesktop({
			modal: false,
			onOpenChange: (open, details) => {
				if (!open) {
					details.cancel();
				}
			},
		});
		await fireEvent.layout(byId("trigger"), TRIGGER);
		await desktop.click(byId("trigger"));
		await later();
		await desktop.hold(byId("trigger"));
		await desktop.release(byId("page"));
		expect(log.slice(2)).toEqual(["close trigger-press"]);
	});

	it("covers the page only once the button is up, so that the press ends on the trigger", async () => {
		const { desktop } = await holdTrigger();
		expect(cover()).toBeUndefined();
		await desktop.release(byId("trigger"));
		await later();
		expect(cover()).toBeDefined();
	});

	it("leaves it open with a backdrop of the app's that comes over the trigger", async () => {
		const { desktop } = await holdTrigger({ hasBackdrop: true });
		await desktop.hover(byId("backdrop"));
		await fireEvent(byId("backdrop"), "mouseup", { pageX: 100, pageY: 120 });
		await fireEvent(byId("backdrop"), "tap");
		await later();
		expect(isShown("popup")).toBe(true);
		await desktop.click(byId("backdrop"));
		expect(isShown("popup")).toBe(false);
	});

	it("leaves the next press alone, though Lynx told of no release outside the window", async () => {
		const { log, desktop } = await holdTrigger({ modal: false }, 400);
		await desktop.click(byId("save"));
		expect(log.slice(2)).toEqual(["save", "close outside-press", "closed"]);
	});

	it.each([
		{ what: "with the right button", props: {}, button: "right" },
		{ what: "while the menu is off", props: { disabled: true }, button: "main" },
	])("opens nothing $what", async ({ props, button }) => {
		const { desktop } = await drawDesktop(props);
		if (button === "right") {
			await desktop.rightClick(byId("trigger"));
		} else {
			await desktop.click(byId("trigger"));
		}
		await later();
		expect(isShown("popup")).toBe(false);
	});

	it("moves the open menu to another trigger, and the release there closes nothing", async () => {
		const log: string[] = [];
		await render(MenuDetached, { systemInfo: { platform: "macOS" }, props: { log } });
		const desktop = startDesktop();
		await desktop.click(byId("notes"));
		await later();
		await desktop.click(byId("plan"));
		await later();
		expect([isShown("popup"), byId("file").text]).toEqual([true, "plan.md"]);
		expect(log).toEqual(["open notes", "open plan"]);
	});

	it.each([
		{ ms: 50, id: "Open" },
		{ ms: 400, id: "Open" },
		{ ms: 400, id: "page" },
	])("moves it so, and a release $ms ms later on $id does no more", async ({ ms, id }) => {
		const log: string[] = [];
		await render(MenuDetached, { systemInfo: { platform: "macOS" }, props: { log } });
		await fireEvent.layout(byId("plan"), TRIGGER);
		const desktop = startDesktop();
		await desktop.click(byId("notes"));
		await later(400);
		await desktop.hold(byId("plan"));
		await later(ms);
		await desktop.release(byId(id));
		await later();
		expect(log).toEqual(["open notes", "open plan"]);
	});
});

describe("A right click in a menu", () => {
	it("presses no item, however the menu was opened", async () => {
		const { log, desktop } = await drawDesktop();
		await desktop.click(byId("trigger"));
		await later(600);
		await desktop.rightClick(byId("Open"));
		await later();
		expect([isShown("popup"), log]).toEqual([true, ["open trigger-press", "opened"]]);
	});
});

describe("A click in a menu that leaves it open", () => {
	it("keeps the focus on the item it pressed, for the keys to go on", async () => {
		const { desktop } = await drawDesktop({ parts: { item: { closeOnClick: false } } });
		await desktop.click(byId("trigger"));
		await later();
		await desktop.click(byId("Open"));
		expect(desktop.focused).toBe("Open");
		await desktop.press("ArrowDown");
		expect([highlighted(), desktop.focused]).toEqual([["Rename"], "Rename"]);
	});

	it("keeps the focus in the popup beside the items, so that Escape closes it", async () => {
		const { desktop } = await drawDesktop();
		await desktop.click(byId("trigger"));
		await later();
		await desktop.click(byId("popup"));
		expect(desktop.focused).toBe("popup");
		await desktop.press("Escape");
		expect(isShown("popup")).toBe(false);
	});
});
