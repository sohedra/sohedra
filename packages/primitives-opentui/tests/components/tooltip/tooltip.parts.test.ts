import type { ComponentProps } from "svelte";
import { describe, expect, it } from "vitest";

import type { TooltipRootChangeEventDetails } from "../../../src/index.js";
import { drawScreen } from "../../kit/kit-screen.svelte.js";
import { drawTooltip } from "../../kit/kit-tooltip.js";
import TooltipStates from "./fixtures/tooltip-states.svelte";

type StatesProps = Omit<ComponentProps<typeof TooltipStates>, "told">;

/** The tooltip, with every state its parts were given in `told`. */
async function draw(props: StatesProps = {}) {
	const told: Record<string, object[]> = {};
	const tooltip = await drawScreen(TooltipStates, { ...props, told });
	return {
		...tooltip,
		/** The state `part` was given last. */
		last: (part: string) => told[part]?.at(-1),
	};
}

const PARTS = ["Positioner", "Popup", "Arrow"];

const keepsMounted = (open: boolean, details: TooltipRootChangeEventDetails) => {
	if (!open) {
		details.preventUnmountOnClose();
	}
};

describe("Tooltip's parts", () => {
	it("are told whether the tooltip is open, and where", async () => {
		const { hover, press, last } = await draw({ root: { onOpenChange: keepsMounted } });
		expect(last("Trigger")).toEqual({ open: false });
		await hover("trigger");
		expect(last("Trigger")).toEqual({ open: true });
		for (const part of PARTS) {
			expect(last(part)).toMatchObject({ open: true, side: "top", align: "start" });
		}
		await press("Escape");
		expect(last("Trigger")).toEqual({ open: false });
		for (const part of PARTS) {
			expect(last(part)).toMatchObject({ open: false });
		}
	});

	it("are told why the tooltip comes or goes at once: focus, Escape, or the one beside it", async () => {
		const { act, app, focus, press, hover, last } = await draw({
			root: { onOpenChange: keepsMounted },
		});
		const parts = [...PARTS, "Viewport"];
		const expectAll = (instant: string | undefined) => {
			for (const part of parts) {
				expect(last(part)).toMatchObject({ instant });
			}
		};
		await press("Tab");
		await act(() => new Promise((resolve) => setTimeout(resolve, 20)));
		expectAll("focus");
		await press("Escape");
		expectAll("dismiss");
		await act(app.unmount);
		await focus("next");
		await act(() => new Promise((resolve) => setTimeout(resolve, 20)));
		await hover("trigger");
		expectAll("delay");
	});

	it("are told of a tooltip under the mouse that it doesn't come at once, or follows that", async () => {
		const plain = await draw();
		await plain.hover("trigger");
		expect(plain.last("Popup")).toMatchObject({ instant: undefined });
		const following = await draw({ root: { trackCursorAxis: "both" } });
		await following.hover("trigger");
		expect(following.last("Positioner")).toMatchObject({ instant: "tracking-cursor" });
	});
});

describe("the app's own handlers", () => {
	it("on the trigger run beside the tooltip's, and can keep a press from it", async () => {
		const heard: string[] = [];
		const hear = (name: string) => () => void heard.push(name);
		const { hover, click, press, isShown, told } = await drawTooltip({
			tips: [
				{
					name: "Bold",
					trigger: {
						onMouseOver: hear("over"),
						onMouseDown: (event) => {
							heard.push("press");
							event.preventSohedraHandler();
						},
						onFocus: hear("focus"),
						onKeyDown: hear("key"),
					},
				},
			],
		});
		await hover("Bold");
		await click("Bold");
		expect(isShown()).toBe(true);
		await press("Enter");
		expect(new Set(heard)).toEqual(new Set(["over", "press", "focus", "key"]));
		expect(told().at(-2)).toBe("Bold:false:trigger-press");
	});
});
