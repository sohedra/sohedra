// Collapsible.Panel on Lynx: its size variables hold the size Lynx reported of its content, so an open
// and a close animate between pixels, and it unmounts once its closing animations finish.
import {
	fireEvent,
	render,
	screen,
	userEvent,
	type ScreenElement,
} from "@sohedra/svelte-lynx/testing";
import { describe, expect, it } from "vitest";

import { startTransition } from "../../kit/kit-animations.js";
import CollapsibleDemo from "./fixtures/collapsible-demo.svelte";

const trigger = () => screen.getByTestId("trigger");
const panel = () => screen.getByTestId("panel");
const height = (element: ScreenElement) => element.style("--collapsible-panel-height");
const classes = (element: ScreenElement) => String(element.attribute("class")).split(" ");

/** Lynx lays the panel's content out: at its full size, whatever the panel's own. */
function layOut(element: ScreenElement, { height = 40, top = 0 } = {}) {
	return fireEvent.layout(element.children[0]!, { left: 0, top, width: 200, height });
}

/** A collapsible whose panel is open and still. */
async function opened(props: Record<string, unknown> = {}) {
	await render(CollapsibleDemo, { props });
	await userEvent.tap(trigger());
	await layOut(panel());
	await expect.poll(() => height(panel())).toBe("auto");
}

describe("Collapsible.Panel", () => {
	it("opens from its starting style to the size of its content, then to auto", async () => {
		await render(CollapsibleDemo);
		expect(screen.queryByTestId("panel")).toBeNull();
		await userEvent.tap(trigger());
		expect(classes(panel())).toContain("ui-starting-style");
		startTransition(panel());
		await layOut(panel());
		await expect.poll(() => classes(panel())).not.toContain("ui-starting-style");
		expect(height(panel())).toBe("40px");
		expect(panel().style("--collapsible-panel-width")).toBe("200px");
		await fireEvent(panel(), "transitionend");
		await expect.poll(() => height(panel())).toBe("auto");
	});

	it("closes from the size of its content, and unmounts when its transition ends", async () => {
		await opened();
		await layOut(panel(), { height: 60 });
		const closing = panel();
		startTransition(closing);
		await userEvent.tap(trigger());
		expect(height(closing)).toBe("60px");
		await expect.poll(() => classes(closing)).toContain("ui-ending-style");
		await new Promise((resolve) => setTimeout(resolve, 60));
		expect(closing).toBeOnTheScreen();
		await fireEvent(closing, "transitionend");
		await expect.poll(() => screen.queryByTestId("panel")).toBeNull();
	});

	it("keeps its size when its content only moves", async () => {
		await opened();
		startTransition(panel());
		await userEvent.tap(trigger());
		await layOut(panel(), { height: 39.8, top: 12 });
		expect(height(panel())).toBe("40px");
	});

	it("is out of the layout while closed with keepMounted, and opens to the size it had", async () => {
		await opened({ keepMounted: true });
		const kept = panel();
		await userEvent.tap(trigger());
		await expect.poll(() => kept.style("display")).toBe("none");
		await layOut(kept, { height: 0 });
		startTransition(kept);
		await userEvent.tap(trigger());
		expect(kept.style("display")).toBeUndefined();
		expect(height(kept)).toBe("40px");
	});

	it("doesn't play its opening keyframes when it is open from the start", async () => {
		await render(CollapsibleDemo, { props: { defaultOpen: true } });
		expect(panel().style("animation-name")).toBe("none");
		const closing = panel();
		await userEvent.tap(trigger());
		expect(closing.style("animation-name")).toBeUndefined();
	});
});
