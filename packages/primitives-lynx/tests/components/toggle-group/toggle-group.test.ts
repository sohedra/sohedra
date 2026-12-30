import { resetLogs } from "@sohedra/primitives-core/foundation/kernel";
import { render } from "@sohedra/svelte-lynx/testing";
import type { ComponentProps } from "svelte";
import { afterEach, describe, expect, it, vi } from "vitest";

import { startDesktop } from "../../kit/kit-focus.js";
import { byId, classesOf, isShown, stopsIn, tap } from "../../kit/kit-screen.js";
import { holdTimers, later } from "../../kit/kit-time.js";
import ToggleGroupPage from "./fixtures/toggle-group-page.svelte";

holdTimers();
afterEach(() => {
	vi.restoreAllMocks();
	resetLogs();
});

type PageProps = Partial<ComponentProps<typeof ToggleGroupPage>>;

async function draw(props: PageProps = {}, platform: "Android" | "macOS" = "Android") {
	const log: string[] = [];
	const page = await render(ToggleGroupPage, {
		systemInfo: { platform },
		props: { log, ...props },
	});
	return { log, ...page };
}

/** Presses `keys` one after another, and gives what has the focus after each. */
async function walk(keys: readonly string[], props: PageProps = {}, start = "left") {
	const page = await draw(props, "macOS");
	const desktop = startDesktop();
	await desktop.focus(byId(start));
	const path: (string | null)[] = [];
	for (const key of keys) {
		await desktop.press(key);
		await later();
		path.push(desktop.focused);
	}
	return { ...page, desktop, path };
}

/** The toggles that show as on. */
const on = () =>
	["left", "center", "right"].filter((id) => isShown(id) && classesOf(id).includes("ui-pressed"));
const value = () => byId("value").text;

describe("ToggleGroup", () => {
	it("has one toggle on at a time, or none", async () => {
		const { log } = await draw({ defaultValue: ["left"] });
		await tap("right");
		expect([on(), value()]).toEqual([["right"], "right"]);
		await tap("right");
		expect([on(), value()]).toEqual([[], "none"]);
		expect(log).toEqual(["right none", "none none"]);
		expect(classesOf("group")).not.toContain("ui-multiple");
	});

	it("has several on with `multiple`", async () => {
		const { log } = await draw({ defaultValue: ["right"], multiple: true });
		await tap("left");
		await tap("right");
		expect([on(), log]).toEqual([["left"], ["right+left none", "left none"]]);
		expect(classesOf("group")).toContain("ui-multiple");
	});

	it("follows the app's value, and stays with it when the app takes no change", async () => {
		const { log, rerender } = await draw({ value: ["left"], declines: true });
		await tap("right");
		expect([on(), log]).toEqual([["left"], ["right none"]]);
		await rerender({ value: ["center"] });
		expect([on(), log.length]).toEqual([["center"], 1]);
	});

	it.each<{ who: string; props: PageProps; told: number }>([
		{ who: "the group", props: { onValueChange: (_next, details) => details.cancel() }, told: 1 },
		{
			who: "a toggle, which is asked first",
			props: { toggle: { onPressedChange: (_next, details) => details.cancel() } },
			told: 0,
		},
	])("stays as it was when the app cancels at $who", async ({ props, told }) => {
		const { log } = await draw({ defaultValue: ["left"], ...props });
		await tap("right");
		expect([on(), value(), log.length]).toEqual([["left"], "left", told]);
	});

	it("tells its toggles apart also when they say no value, but asks for one beside a value", async () => {
		const logged = vi.spyOn(console, "error").mockImplementation(() => {});
		const { unmount } = await draw({ isNamed: false });
		await tap("center");
		expect(on()).toEqual(["center"]);
		expect(logged).not.toHaveBeenCalled();
		unmount();
		await draw({ isNamed: false, defaultValue: ["left"] });
		expect(logged.mock.calls[0]![0]).toContain("has no explicit `value` prop");
	});

	it("is off as a whole, or in one toggle, and a screen reader hears so", async () => {
		const { log, rerender } = await draw({ defaultValue: ["left"], off: ["center"] });
		const says = () => stopsIn(byId("group"));
		const right = "right [button]";
		expect(says()).toEqual(["left on [button,selected]", "center [button,disabled]", right]);
		await tap("center");
		await rerender({ disabled: true });
		expect(classesOf("group")).toContain("ui-disabled");
		expect(says()[2]).toBe("right [button,disabled]");
		await tap("right");
		expect([on(), log]).toEqual([["left"], []]);
	});
});

describe("The keys of a toggle group on a desktop", () => {
	it("go around its toggles, past one that is off, and to its ends", async () => {
		const keys = ["ArrowRight", "ArrowRight", "ArrowLeft", "Home", "End"];
		const { log, path } = await walk(keys, { off: ["center"] });
		expect([path, log]).toEqual([["right", "left", "right", "left", "right"], []]);
	});

	it.each<{ props: PageProps; keys: string[]; path: string[] }>([
		{
			props: { loopFocus: false },
			keys: ["ArrowLeft", "End", "ArrowRight"],
			path: ["left", "right", "right"],
		},
		{
			props: { direction: "rtl" },
			keys: ["ArrowLeft", "ArrowDown", "ArrowRight"],
			path: ["center", "center", "left"],
		},
		{
			props: { orientation: "vertical" },
			keys: ["ArrowDown", "ArrowRight", "ArrowUp"],
			path: ["center", "center", "left"],
		},
	])("follow $props", async ({ props, keys, path }) => {
		expect((await walk(keys, props)).path).toEqual(path);
	});

	it.each(["Enter", " "])("turn a toggle on once with %j", async (key) => {
		const { desktop, log } = await walk(["ArrowRight", key]);
		await desktop.press(key, { repeat: true });
		expect([on(), log]).toEqual([["center"], ["center none"]]);
	});

	it("go on from the toggle with the focus as others come and go", async () => {
		const { desktop, rerender } = await walk([], { sides: ["left", "right"] }, "right");
		await rerender({ sides: ["left", "center", "right"] });
		await desktop.press("ArrowLeft");
		await later();
		expect(desktop.focused).toBe("center");
		await rerender({ sides: ["center", "right"] });
		await desktop.press("ArrowLeft");
		expect(desktop.focused).toBe("right");
	});
});
