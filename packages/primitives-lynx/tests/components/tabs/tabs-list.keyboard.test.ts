import type { LynxEvent } from "@sohedra/svelte-lynx";
import { render } from "@sohedra/svelte-lynx/testing";
import { describe, expect, it } from "vitest";

import { startDesktop } from "../../kit/kit-focus.js";
import { byId, tap } from "../../kit/kit-screen.js";
import { active, drawDesktop, type TabsPageProps } from "../../kit/kit-tabs.js";
import { holdTimers, later } from "../../kit/kit-time.js";
import TabsWithControls from "./fixtures/tabs-with-controls.svelte";

holdTimers();

/** Presses `keys` one after another, and gives the tab that has the focus after each. */
async function walk(keys: readonly string[], props: TabsPageProps = {}, start = "home") {
	const page = await drawDesktop({ defaultValue: "home", ...props }, start);
	const path: (string | null)[] = [];
	for (const key of keys) {
		await page.desktop.press(key);
		await later();
		path.push(page.desktop.focused);
	}
	return { ...page, path };
}

describe("The keys of tabs on a desktop", () => {
	it("go from tab to tab, one that is off too, and around the ends", async () => {
		const keys = ["ArrowRight", "ArrowRight", "End", "ArrowRight", "ArrowLeft", "Home"];
		const { log, path } = await walk(keys);
		expect(path).toEqual(["news", "mail", "help", "home", "help", "home"]);
		expect([active(), log]).toEqual([["home"], []]);
	});

	it.each([
		{ props: { list: { loopFocus: false } }, keys: ["ArrowLeft", "End", "ArrowRight"] },
		{ props: { orientation: "vertical" }, keys: ["ArrowRight", "ArrowUp", "ArrowLeft"] },
	] as const)("stop at the ends, or keep to the axis, with $props", async ({ props, keys }) => {
		const { path } = await walk(keys, props);
		expect(path).toEqual(["home", "help", "help"]);
	});

	it("go the other way from right to left, but not up and down", async () => {
		const props = { direction: "rtl" } as const;
		const { path, unmount } = await walk(["ArrowLeft", "ArrowRight", "Home", "End"], props);
		expect(path).toEqual(["news", "home", "home", "help"]);
		unmount();
		const vertical = await walk(["ArrowDown"], { ...props, orientation: "vertical" });
		expect(vertical.path).toEqual(["news"]);
	});

	it("leave an arrow with a modifier to the app", async () => {
		const { desktop } = await drawDesktop();
		await desktop.press("ArrowRight", { shiftKey: true });
		await desktop.press("End", { ctrlKey: true });
		expect(desktop.focused).toBe("home");
	});

	it.each(["Enter", " "])("choose a tab with %j, once while it is held", async (key) => {
		const { desktop, log } = await drawDesktop({ defaultValue: "home" }, "mail");
		await desktop.press(key);
		await desktop.press(key, { repeat: true });
		expect([active(), log]).toEqual([["mail"], ['"mail" none right']]);
	});

	it("choose no tab that is off", async () => {
		const { desktop, log } = await drawDesktop({ defaultValue: "home" }, "news");
		await desktop.press("Enter");
		expect([active(), log]).toEqual([["home"], []]);
	});

	it("do nothing once the app's own handler stops them", async () => {
		const onkeydown = (event: { preventSohedraHandler(): void }) => event.preventSohedraHandler();
		const { desktop, log } = await drawDesktop({ defaultValue: "help", tab: { onkeydown } });
		await desktop.press("ArrowRight");
		await desktop.press("Enter");
		expect([desktop.focused, log]).toEqual(["home", []]);
	});
});

describe("Tabs that choose what the focus goes to", () => {
	it("tell the app of the focus, and pass one that is off", async () => {
		const seen: unknown[] = [];
		const { log } = await walk(["ArrowRight", "ArrowRight", "ArrowLeft", "ArrowLeft"], {
			list: { activateOnFocus: true },
			onValueChange: (next, { event }) => {
				seen.push([next, (event as LynxEvent).type]);
			},
		});
		expect(log).toEqual(['"mail" none right', '"home" none left']);
		expect(seen).toEqual([
			["mail", "focus"],
			["home", "focus"],
		]);
	});

	it("keep the focus where it went when the app cancels", async () => {
		const { path } = await walk(["End", "ArrowLeft"], {
			value: "home",
			list: { activateOnFocus: true },
			onValueChange: (_next, details) => details.cancel(),
		});
		expect([path, active()]).toEqual([["help", "mail"], ["home"]]);
	});
});

describe("Where the keys of tabs go on from", () => {
	it("is the tab with the focus, when another one becomes active", async () => {
		const { desktop, rerender } = await drawDesktop({ value: "home" });
		await rerender({ value: "help" });
		await desktop.press("ArrowRight");
		expect(desktop.focused).toBe("news");
	});

	it("is that tab still, once others came or went", async () => {
		const { desktop, rerender } = await drawDesktop({ value: "mail" }, "mail");
		await rerender({ tabs: [{ name: "more" }, { name: "home" }, { name: "mail" }] });
		await desktop.press("ArrowLeft");
		expect(desktop.focused).toBe("home");
		await rerender({ tabs: [{ name: "home" }, { name: "mail" }] });
		await desktop.press("ArrowRight");
		expect(desktop.focused).toBe("mail");
	});
});

describe("Tabs with other controls", () => {
	async function draw() {
		const log: string[] = [];
		await render(TabsWithControls, { systemInfo: { platform: "macOS" }, props: { log } });
		return { log, desktop: startDesktop() };
	}

	it("leave a button in a tab its press, by a key too", async () => {
		const { log, desktop } = await draw();
		await tap("close");
		await desktop.focus(byId("close"));
		await desktop.press("Enter");
		expect([active(), log]).toEqual([["home"], ["close tap", "close keydown"]]);
	});

	it("leave the arrows to tabs in a panel, and to a text field beside the tabs", async () => {
		const { desktop } = await draw();
		await desktop.focus(byId("inner one"));
		await desktop.press("ArrowRight");
		await later();
		expect(desktop.focused).toBe("inner two");
		await desktop.press("Enter");
		expect([active(), byId("inner panel").text]).toEqual([["home"], "second"]);
		await desktop.focus(byId("search"));
		await desktop.press("ArrowLeft");
		expect(desktop.focused).toBe("search");
	});

	it("open a popup with the focus on the active tab, the list's one tab stop", async () => {
		const { desktop } = await draw();
		await desktop.focus(byId("open"));
		await desktop.press("Enter");
		await later();
		expect(desktop.focused).toBe("two");
	});
});
