import type { LynxEvent } from "@sohedra/svelte-lynx";
import { render } from "@sohedra/svelte-lynx/testing";
import type { ComponentProps } from "svelte";
import { describe, expect, it } from "vitest";

import { startDesktop } from "../../kit/kit-focus.js";
import { byId, classesOf, stopsIn, tap } from "../../kit/kit-screen.js";
import TogglePage from "./fixtures/toggle-page.svelte";

async function draw(
	props: Partial<ComponentProps<typeof TogglePage>> = {},
	platform: "Android" | "macOS" = "Android",
) {
	const log: string[] = [];
	return {
		log,
		...(await render(TogglePage, { systemInfo: { platform }, props: { log, ...props } })),
	};
}

/** What the toggle shows, and what the app holds. */
const shown = () => [byId("bold").text, byId("value").text];

describe("Toggle", () => {
	it("turns on and off, and tells the app before its binding", async () => {
		const seen: unknown[] = [];
		const { log } = await draw({
			onPressedChange: (next, { event }) => {
				seen.push([next, byId("value").text, (event as LynxEvent).type]);
			},
		});
		expect(shown()).toEqual(["Bold", "false"]);
		await tap("bold");
		expect(shown()).toEqual(["Bold on", "true"]);
		expect(classesOf("bold")).toEqual(["toggle", "ui-pressed"]);
		await tap("bold");
		expect(shown()).toEqual(["Bold", "false"]);
		expect(log).toEqual(["bold true none", "bold false none"]);
		expect(seen).toEqual([
			[true, "false", "tap"],
			[false, "true", "tap"],
		]);
	});

	it("starts from its default, and follows the app, which hears of no change of its own", async () => {
		const { log, rerender } = await draw({ defaultPressed: true });
		expect(shown()).toEqual(["Bold on", "true"]);
		await rerender({ pressed: false });
		expect([shown(), log]).toEqual([["Bold", "false"], []]);
	});

	it("stays as it was when the app cancels, or its binding doesn't take it", async () => {
		const { log, rerender } = await draw({
			pressed: false,
			onPressedChange: (_next, details) => details.cancel(),
		});
		await tap("bold");
		await rerender({ onPressedChange: undefined, declines: true });
		await tap("bold");
		expect([shown(), log.length]).toEqual([["Bold", "false"], 2]);
	});

	it.each(["Enter", " "])(
		"is turned on once by a desktop's %j, and submits nothing",
		async (key) => {
			const { log } = await draw({}, "macOS");
			const desktop = startDesktop();
			await desktop.focus(byId("bold"));
			await desktop.press(key);
			await desktop.press(key, { repeat: true });
			expect(log).toEqual(["bold true none"]);
		},
	);

	it.each([{ disabled: true }, { isFieldsetOff: true }])(
		"is off with %o: for a press, the focus and a screen reader",
		async (props) => {
			const { log, rerender } = await draw({ pressed: true, ...props }, "macOS");
			await tap("bold");
			expect([shown(), log]).toEqual([["Bold on", "true"], []]);
			expect(byId("bold").attribute("focusable")).toBe(false);
			expect(classesOf("bold")).toContain("ui-disabled");
			expect(stopsIn(byId("bold"))).toEqual(["Bold on [button,selected,disabled]"]);
			await rerender({ disabled: false, isFieldsetOff: false });
			await tap("bold");
			expect(shown()).toEqual(["Bold", "false"]);
		},
	);

	it("stays on in a popup of a fieldset that is off, as in a browser", async () => {
		const { log } = await draw({ isFieldsetOff: true });
		await tap("wrap");
		expect(log).toEqual(["wrap true none"]);
	});
});
