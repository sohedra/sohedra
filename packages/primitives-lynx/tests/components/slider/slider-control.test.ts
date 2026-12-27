// Slider.Control on Lynx: a finger that presses, slides and lets go, before the control is measured too.
import { fireEvent, render, screen } from "@sohedra/svelte-lynx/testing";
import { describe, expect, it, vi } from "vitest";

import type { SliderRootProps } from "../../../src/index.js";
import SliderDemo from "./fixtures/slider-demo.svelte";

const byId = (id: string) => screen.getByTestId(id);
const values = () => byId("value").text;

/** The finger, at `place` along a control that goes from 100 to 300 on both axes. */
async function finger(
	event: "touchstart" | "touchmove" | "touchend" | "touchcancel",
	place: number,
) {
	await fireEvent.layout(byId("finger"), { left: place, top: place, width: 0, height: 0 });
	await fireEvent(byId("finger"), event);
}

/** The demo with its control laid out, and its thumbs, 20 long, centered at `thumbs`. */
type DemoProps = SliderRootProps & { direction?: "rtl"; validate?: () => null };
async function draw(props: DemoProps, thumbs: readonly number[] = [100]) {
	const onValueChange = vi.fn();
	const onValueCommitted = vi.fn();
	const all: DemoProps = { onValueChange, onValueCommitted, ...props };
	const page = await render(SliderDemo, { props: all });
	await fireEvent.layout(byId("control"), { left: 100, top: 100, width: 200, height: 200 });
	for (const [index, center] of thumbs.entries()) {
		const box = { left: center - 10, top: center - 10, width: 20, height: 20 };
		await fireEvent.layout(byId(`thumb-${index}`), box);
	}
	return { page, onValueChange, onValueCommitted };
}

describe("Slider.Control", () => {
	it("jumps to a press, follows the finger and commits once it is let go", async () => {
		const { onValueChange, onValueCommitted } = await draw({});
		await finger("touchstart", 150);
		expect(values()).toBe("25");
		expect(onValueChange.mock.lastCall![1]).toMatchObject({ reason: "track-press" });
		expect(byId("root").attribute("class")).toContain("ui-dragging");
		await finger("touchmove", 200);
		expect(values()).toBe("50");
		expect(onValueChange.mock.lastCall![1]).toMatchObject({ reason: "drag", activeThumbIndex: 0 });
		await finger("touchmove", 1000);
		expect(values()).toBe("100");
		expect(onValueCommitted).not.toHaveBeenCalled();
		await finger("touchend", 1000);
		expect(onValueCommitted).toHaveBeenCalledExactlyOnceWith(100, expect.anything());
		expect(byId("root").attribute("class")).not.toContain("ui-dragging");
	});

	it("keeps the thumb where it was grabbed", async () => {
		await draw({ defaultValue: 50 }, [200]);
		await fireEvent.layout(byId("thumb-0"), { left: 190, top: 190, width: 20, height: 20 });
		await fireEvent(byId("thumb-0"), "touchstart");
		expect(values()).toBe("50");
		// The finger is 0 from the center: 10 to the right is 5 more.
		await finger("touchmove", 210);
		expect(values()).toBe("55");
	});

	it("does what the finger did while the control was measured", async () => {
		const { onValueCommitted } = await draw({});
		// Lynx answers only once the test waits: all of this comes before it.
		const place = (at: number) =>
			fireEvent.layout(byId("finger"), { left: at, top: at, width: 0, height: 0 });
		await Promise.all([
			place(150),
			fireEvent(byId("finger"), "touchstart"),
			place(250),
			fireEvent(byId("finger"), "touchmove"),
			fireEvent(byId("finger"), "touchend"),
		]);
		expect(values()).toBe("75");
		expect(onValueCommitted).toHaveBeenCalledExactlyOnceWith(75, expect.anything());
	});

	it("ends once, though two fingers went up while it was measured", async () => {
		const validate = vi.fn(() => null);
		await draw({ validate });
		const up = () => fireEvent(byId("finger"), "touchend");
		await fireEvent.layout(byId("finger"), { left: 150, top: 150, width: 0, height: 0 });
		await Promise.all([fireEvent(byId("finger"), "touchstart"), up(), up()]);
		await vi.waitFor(() => expect(validate).toHaveBeenCalledOnce());
		expect(validate).toHaveBeenCalledWith(25, expect.anything());
	});

	it("moves the thumb closest to the press, which pushes the other along", async () => {
		await draw({ defaultValue: [20, 60] }, [140, 220]);
		await finger("touchstart", 210);
		expect(values()).toBe("20 – 55");
		await finger("touchmove", 120);
		await finger("touchend", 120);
		expect(values()).toBe("10 – 10");
	});

	it("takes the thumb used last of two that lie on each other", async () => {
		await draw({ defaultValue: [20, 60] }, [140, 220]);
		await finger("touchstart", 145);
		await finger("touchmove", 220);
		await finger("touchend", 220);
		expect(values()).toBe("60 – 60");
		await fireEvent.layout(byId("thumb-0"), { left: 210, top: 210, width: 20, height: 20 });
		// The other thumb is the one Lynx says was touched: it is drawn over the first.
		await fireEvent(byId("thumb-1"), "touchstart");
		await finger("touchmove", 180);
		expect(values()).toBe("40 – 60");
	});

	it("runs from the bottom up when it is vertical", async () => {
		await draw({ orientation: "vertical" });
		await finger("touchstart", 150);
		expect(values()).toBe("75");
	});

	it("runs from the right in right-to-left text", async () => {
		await draw({ direction: "rtl" });
		await finger("touchstart", 150);
		expect(values()).toBe("75");
	});

	it("ends at a disable, without a commit, and takes no press then", async () => {
		const { page, onValueCommitted } = await draw({});
		await finger("touchstart", 150);
		await page.rerender({ disabled: true });
		expect(byId("root").attribute("class")).not.toContain("ui-dragging");
		expect(byId("root").attribute("class")).not.toContain("ui-focused");
		await finger("touchmove", 250);
		await finger("touchend", 250);
		await finger("touchstart", 250);
		expect(values()).toBe("25");
		expect(onValueCommitted).not.toHaveBeenCalled();
		await page.rerender({ disabled: false });
		await finger("touchstart", 200);
		expect(values()).toBe("50");
	});

	it("leaves the value alone when a change is canceled", async () => {
		const onValueChange = (_value: unknown, details: { cancel(): void }) => details.cancel();
		const { onValueCommitted } = await draw({ onValueChange, defaultValue: 10 });
		await finger("touchstart", 150);
		await finger("touchmove", 250);
		await finger("touchend", 250);
		expect(values()).toBe("10");
		expect(onValueCommitted).not.toHaveBeenCalled();
	});

	it("keeps a slide along its axis from a scroll-view", async () => {
		await draw({ orientation: "vertical" });
		expect(byId("control").attribute("consume-slide-event")).toEqual([
			[45, 135],
			[-135, -45],
		]);
	});
});
