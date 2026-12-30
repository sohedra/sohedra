import type { ComponentProps } from "svelte";
import { describe, expect, it } from "vitest";

import type { PopoverRootChangeEventDetails } from "../../../src/index.js";
import { drawPopover, TRIGGER } from "../../kit/kit-popover.js";
import { drawScreen } from "../../kit/kit-screen.svelte.js";
import PopoverStates from "./fixtures/popover-states.svelte";

type StatesProps = Omit<ComponentProps<typeof PopoverStates>, "told">;

/** The popover, with every state its parts were given in `told`. */
async function draw(props: StatesProps = {}) {
	const told: Record<string, object[]> = {};
	const popover = await drawScreen(PopoverStates, { ...props, told });
	return {
		...popover,
		/** The state `part` was given last. */
		last: (part: string) => told[part]?.at(-1),
		/** The values `key` had in the states `part` was given, in order. */
		history: (part: string, key: string) =>
			(told[part] ?? []).map((state) => (state as Record<string, unknown>)[key]),
	};
}

const keepsMounted = (open: boolean, details: PopoverRootChangeEventDetails) => {
	if (!open) {
		details.preventUnmountOnClose();
	}
};

describe("Popover's parts", () => {
	it("are told whether the popover is open", async () => {
		const { click, press, last } = await draw({ root: { onOpenChange: keepsMounted } });
		expect(last("Trigger")).toEqual({ open: false, disabled: false });
		expect(last("disabled Trigger")).toEqual({ open: false, disabled: true });
		await click("trigger");
		const parts = ["Trigger", "Backdrop", "Positioner", "Popup", "Arrow"];
		for (const part of parts) {
			expect(last(part)).toMatchObject({ open: true });
		}
		expect(last("disabled Trigger")).toMatchObject({ open: false });
		await press("Escape");
		for (const part of parts) {
			expect(last(part)).toMatchObject({ open: false });
		}
	});

	it("are told the side and the alignment of the popup", async () => {
		const { click, last } = await draw();
		await click("trigger");
		for (const part of ["Positioner", "Popup", "Arrow"]) {
			expect(last(part)).toMatchObject({ side: "bottom", align: "start" });
		}
	});

	it("are told that the popup and the backdrop come and go, for a frame each", async () => {
		const { click, press, history } = await draw();
		await click("trigger");
		for (const part of ["Popup", "Backdrop"]) {
			expect(history(part, "transitionStatus")).toEqual(
				expect.arrayContaining(["starting", undefined]),
			);
			expect(history(part, "transitionStatus").at(-1)).toBeUndefined();
		}
		await press("Escape");
		for (const part of ["Popup", "Backdrop"]) {
			expect(history(part, "transitionStatus")).toContain("ending");
		}
	});

	it.each([
		{ how: "a click", instant: undefined },
		{ how: "a key", instant: "click" },
	])("are told that the popup comes at once for $how: $instant", async ({ how, instant }) => {
		const { click, focus, press, last } = await draw();
		await focus("trigger");
		await (how === "a key" ? press("Enter") : click("trigger"));
		for (const part of ["Positioner", "Popup", "Viewport"]) {
			expect(last(part)).toMatchObject({ instant });
		}
	});

	it("are told why the popup goes at once, or moves to another trigger", async () => {
		const byKey = await draw({ root: { onOpenChange: keepsMounted } });
		await byKey.click("trigger");
		await byKey.press("Escape");
		expect(byKey.last("Popup")).toMatchObject({ open: false, instant: "dismiss" });
		const moved = await draw();
		await moved.focus("trigger");
		await moved.press("Enter");
		await moved.focus("other");
		await moved.press("Enter");
		expect(moved.history("Popup", "instant")).toContain("trigger-change");
	});
});

describe("Popover.Close", () => {
	it.each(["Enter", "Space"] as const)("closes the popover with %s", async (key) => {
		const { openByMouse, focus, press, shown, focused, told } = await drawPopover();
		await openByMouse();
		await focus("close");
		await press(key);
		expect(shown()).toBeNull();
		expect(focused()).toBe(TRIGGER);
		expect(told()).toEqual(["false:close-press"]);
	});

	it("does nothing while it is disabled, and Tab passes it", async () => {
		const { openByMouse, focus, press, click, shown, focused } = await drawPopover({
			close: { disabled: true },
		});
		await openByMouse();
		await click("close");
		expect(shown()).not.toBeNull();
		await focus("name");
		await press("Tab");
		expect(focused()).toBe("after");
	});
});

describe("the app's own handlers", () => {
	it("on each part run beside the popover's", async () => {
		const heard: string[] = [];
		const hear = (name: string) => () => void heard.push(name);
		const { openByMouse, hover, click, focus, press, shown } = await drawPopover({
			triggers: [
				{
					name: "Account",
					props: {
						onFocus: hear("trigger focus"),
						onMouseOver: hear("trigger over"),
						onMouseDown: hear("trigger press"),
						onKeyDown: hear("trigger key"),
					},
				},
			],
			backdrop: { onMouseDown: hear("backdrop press") },
			positioner: { onMouseDown: hear("positioner press") },
			popup: { onMouseDown: hear("popup press"), onKeyDown: hear("popup key") },
		});
		/** What was heard since the last call. */
		const since = () => heard.splice(0);
		await hover(TRIGGER);
		await openByMouse();
		expect(since()).toEqual(["trigger over", "trigger press", "trigger focus"]);
		await click("popup", 3);
		await focus("popup");
		await press("Down");
		expect(since()).toEqual(["popup press", "positioner press", "popup key"]);
		await click("page", 38);
		expect(since()).toContain("backdrop press");
		expect(shown()).toBeNull();
		since();
		await press("Enter");
		expect(since()).toContain("trigger key");
		expect(shown()).not.toBeNull();
	});
});
