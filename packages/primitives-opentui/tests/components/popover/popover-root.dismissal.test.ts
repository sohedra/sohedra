import { describe, expect, it, onTestFinished } from "vitest";

import { drawPopover, TRIGGER } from "../../kit/kit-popover.js";
import { drawScreen } from "../../kit/kit-screen.svelte.js";
import PopoverPair from "./fixtures/popover-pair.svelte";

const MODALS = [{ modal: false }, { modal: "trap-focus" }, { modal: true }] as const;
/** The right mouse button. */
const RIGHT = 2;

describe("Popover.Root", () => {
	it("closes on Escape and gives focus back to its trigger", async () => {
		const { openByMouse, press, shown, focused, told } = await drawPopover();
		await openByMouse();
		await press("Escape");
		expect(shown()).toBeNull();
		expect(focused()).toBe(TRIGGER);
		expect(told()).toEqual(["false:escape-key"]);
	});

	it("closes on Escape from a text field in it", async () => {
		const { openByMouse, focus, type, press, shown } = await drawPopover();
		await openByMouse();
		await focus("name");
		await type("a");
		await press("Escape");
		expect(shown()).toBeNull();
	});

	it("stays open when a key listener of the app keeps Escape to itself", async () => {
		const { setup, openByMouse, press, shown } = await drawPopover();
		const keep = (key: { name: string; stopPropagation(): void }) => {
			if (key.name === "escape") {
				key.stopPropagation();
			}
		};
		setup.renderer.keyInput.prependListener("keypress", keep);
		onTestFinished(() => void setup.renderer.keyInput.off("keypress", keep));
		await openByMouse();
		await press("Escape");
		expect(shown()).not.toBeNull();
	});

	describe("a press outside", () => {
		it.each(MODALS)("closes it once with modal=$modal", async ({ modal }) => {
			const { openByMouse, click, shown, told } = await drawPopover({ root: { modal } });
			await openByMouse();
			await click("page", 35);
			expect(shown()).toBeNull();
			expect(told()).toEqual(["false:outside-press"]);
		});

		it.each([
			{ modal: false, heard: ["after"], to: "after" },
			{ modal: "trap-focus", heard: ["after"], to: "after" },
			{ modal: true, heard: [], to: TRIGGER },
		] as const)(
			"on a button that is below it with modal=$modal: the app hears $heard, and $to gets focus",
			async ({ modal, heard, to }) => {
				const { openByMouse, click, focused, told } = await drawPopover({ root: { modal } });
				await openByMouse();
				await click("after");
				expect(told()).toEqual(["false:outside-press", ...heard]);
				expect(focused()).toBe(to);
			},
		);

		it.each([
			{ modal: false, closes: false },
			{ modal: true, closes: false },
			{ modal: "trap-focus", closes: true },
		] as const)(
			"with the right button closes it: $closes with modal=$modal",
			async ({ modal, closes }) => {
				const { openByMouse, hold, letGo, shown } = await drawPopover({ root: { modal } });
				await openByMouse();
				await hold("page", { dx: 35, button: RIGHT });
				await letGo("page", { dx: 35, button: RIGHT });
				expect(shown() === null).toBe(closes);
			},
		);

		it("doesn't count when it began in the popup, however far it is dragged", async () => {
			const { openByMouse, hold, moveTo, letGo, shown, told } = await drawPopover();
			await openByMouse();
			await hold("rename");
			await moveTo("page", { dx: 35 });
			await letGo("page", { dx: 35 });
			expect(shown()).not.toBeNull();
			expect(told()).toEqual([]);
		});
	});

	it("closes as focus leaves it for the rest of the app, unless it traps focus", async () => {
		const { openByMouse, focus, shown, told, focused } = await drawPopover();
		await openByMouse();
		await focus("before");
		expect(shown()).toBeNull();
		expect(focused()).toBe("before");
		expect(told()).toEqual(["false:focus-out"]);
		const trapping = await drawPopover({ root: { modal: "trap-focus" } });
		await trapping.openByMouse();
		await trapping.focus("before");
		expect(trapping.shown()).not.toBeNull();
	});
});

describe("Popover.Root in the popup of another", () => {
	it("closes first on Escape, and the one around it on the next", async () => {
		const { openByMouse, click, press, shown, shownInside, focused, told } = await drawPopover({
			inner: {},
		});
		await openByMouse();
		await click("more");
		expect(focused()).toBe("deep");
		told();
		await press("Escape");
		expect(shownInside()).toBeNull();
		expect(shown()).not.toBeNull();
		expect(focused()).toBe("more");
		await press("Escape");
		expect(told()).toEqual(["inner:false:escape-key", "false:escape-key"]);
	});

	it("lets Escape go on to the one around it, which has focus, once the app allows it", async () => {
		const { openByMouse, click, focus, press, shown, told } = await drawPopover({
			inner: { onOpenChange: (_, details) => details.allowPropagation() },
		});
		await openByMouse();
		await click("more");
		await press("Escape");
		// Its focus was in its own popup, which isn't in the one around it.
		expect(shown()).not.toBeNull();
		await click("more");
		await focus("more");
		told();
		await press("Escape");
		expect(shown()).toBeNull();
		expect(told()).toEqual(["inner:false:escape-key", "false:escape-key"]);
	});

	it("keeps the one around it open for a press in its popup", async () => {
		const { openByMouse, click, shown, shownInside } = await drawPopover({ inner: {} });
		await openByMouse();
		await click("more");
		await click("deep");
		expect(shown()).not.toBeNull();
		expect(shownInside()).not.toBeNull();
	});

	it("closes alone for a press in the one around it, which gets that press", async () => {
		const { openByMouse, click, shown, shownInside, told } = await drawPopover({ inner: {} });
		await openByMouse();
		await click("more");
		told();
		await click("rename");
		expect(shownInside()).toBeNull();
		expect(shown()).not.toBeNull();
		expect(told()).toEqual(["inner:false:outside-press", "rename"]);
	});

	it("closes along with the one around it for a press outside both", async () => {
		const { openByMouse, click, shown, shownInside, focused } = await drawPopover({ inner: {} });
		await openByMouse();
		await click("more");
		await click("page", 38);
		expect([shown(), shownInside()]).toEqual([null, null]);
		expect(focused()).toBe(TRIGGER);
	});

	it.each([
		{ name: "a Backdrop", inner: { backdrop: true } },
		{ name: "`modal`", inner: { modal: true } },
	])("closes alone for a press outside with $name of its own", async ({ inner }) => {
		const { openByMouse, click, shown, shownInside, focused, told } = await drawPopover({ inner });
		await openByMouse();
		await click("more");
		told();
		await click("page", 38);
		expect(shownInside()).toBeNull();
		expect(shown()).not.toBeNull();
		expect(focused()).toBe("more");
		expect(told()).toEqual(["inner:false:outside-press"]);
	});
});

describe("Popover.Root beside another", () => {
	/** Both open, "tips" since after "news". */
	const draw = async () => {
		const popovers = await drawScreen(PopoverPair, {});
		await popovers.act(() => popovers.app.open("news"));
		await popovers.act(() => popovers.app.open("tips"));
		popovers.log.length = 0;
		return popovers;
	};

	it("closes one for each Escape, the one opened last first", async () => {
		const { log, press } = await draw();
		await press("Escape");
		await press("Escape");
		expect(log).toEqual(["tips:false:escape-key", "news:false:escape-key"]);
	});

	it("stays open for a press in one opened later, and closes for one in an earlier one", async () => {
		const { log, click } = await draw();
		await click("tips popup");
		expect(log).toEqual([]);
		await click("news popup");
		expect(log).toEqual(["tips:false:outside-press"]);
	});
});
