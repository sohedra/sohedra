// Tab around a popup in the terminal, where the popup has no trigger, one that went off, another popup in
// it, or is closed and still there.
import { flushSync } from "svelte";
import { describe, expect, it } from "vitest";

import { drawn } from "../../kit/kit-app.js";
import FocusTab from "./fixtures/focus-tab.svelte";

async function draw(props: Record<string, unknown>) {
	const live = $state({ ...props });
	const setup = await drawn(FocusTab, live, 60, 24);
	const { renderer, mockInput } = setup;
	const focused = async () => {
		for (let i = 0; i < 2; i++) {
			flushSync();
			await setup.renderOnce();
		}
		return renderer.currentFocusedRenderable?.id ?? null;
	};
	return {
		live,
		focused,
		focus: (id: string) => renderer.root.findDescendantById(id)!.focus(),
		tab: async (shift = false) => {
			mockInput.pressTab({ shift });
			return focused();
		},
		enter: async () => {
			mockInput.pressEnter();
			return focused();
		},
	};
}

describe("Tab around a popup", () => {
	it("goes on through the app from a popup without a trigger", async () => {
		const { tab, focused } = await draw({ hasTrigger: false, defaultOpen: true });
		expect(await focused()).toBe("outer-1");
		await tab();
		expect(await tab()).toBe("outer-close");
		expect(["before", "after"]).toContain(await tab());
	});

	it("doesn't stop at the box of a popup without a trigger", async () => {
		const { tab, focus } = await draw({ hasTrigger: false, defaultOpen: true, modal: false });
		focus("outer-1");
		expect(await tab(true)).toBe("after");
	});

	it("stays in the popup on top of two that are open from the start", async () => {
		const { tab, focus } = await draw({ nested: true, defaultOpen: true, modal: true });
		focus("inner-1");
		expect([await tab(), await tab(), await tab()]).toEqual(["inner-2", "inner-close", "inner-1"]);
	});

	it("passes a popup that closed and is still mounted", async () => {
		const { tab, enter, focus } = await draw({ keeps: true });
		focus("trigger");
		await enter();
		focus("outer-close");
		expect(await enter()).toBe("trigger");
		expect([await tab(), await tab()]).toEqual(["after", "before"]);
	});

	it("passes one that closed without a trigger, too", async () => {
		const { tab, enter, focus } = await draw({
			hasTrigger: false,
			defaultOpen: true,
			keeps: true,
		});
		focus("outer-close");
		await enter();
		focus("before");
		expect([await tab(), await tab()]).toEqual(["after", "before"]);
	});

	it("goes on after a trigger that went off", async () => {
		const { tab, enter, focus, focused, live } = await draw({});
		focus("trigger");
		await enter();
		live["triggerOff"] = true;
		await focused();
		focus("outer-close");
		expect(await tab()).toBe("after");
	});
});
