// Where an edge-aligned thumb sits as its layout changes: measured again when the control resizes,
// when the value moves and when min and max meet, in place before the frame paints, and with no
// resize observer left behind once the slider unmounts.

import { describe, expect, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import { userEvent } from "vitest/browser";

import { nextFrame } from "../../kit/kit-frames.js";
import SliderEdge from "./fixtures/slider-edge.svelte";

/** Two frames: the resize observers' first callbacks have run. */
async function frames() {
	await nextFrame();
	await nextFrame();
}

/** The fixture's control and thumb, and the thumb's distance from each end of the control. */
async function setup(props: Record<string, unknown> = {}) {
	const screen = await render(SliderEdge, { defaultValue: 0, ...props });
	const control = screen.getByTestId("control").element();
	const thumb = screen.getByTestId("thumb").element();
	const startGap = () => thumb.getBoundingClientRect().left - control.getBoundingClientRect().left;
	const endGap = () => control.getBoundingClientRect().right - thumb.getBoundingClientRect().right;
	return { screen, control, thumb, startGap, endGap };
}

/**
 * The thumb as the next resize of `control` finds it. Observers run in the order they were made
 * before the frame paints, so this one, made after the slider's, sees what paints.
 */
function thumbOnNextResize(control: Element, thumb: HTMLElement | SVGElement) {
	return new Promise<{ startGap: number; visibility: string }>((resolve) => {
		const observer = new ResizeObserver(() => {
			const rect = control.getBoundingClientRect();
			if (rect.width === 0) {
				return;
			}
			observer.disconnect();
			resolve({
				startGap: thumb.getBoundingClientRect().left - rect.left,
				visibility: thumb.style.visibility,
			});
		});
		observer.observe(control);
	});
}

describe("Slider", () => {
	describe("with thumbAlignment edge", () => {
		it("measures the thumb again when the control resizes", async () => {
			const { screen, control, startGap } = await setup();
			await vi.waitFor(() => expect(startGap()).toBeCloseTo(0));

			await screen.rerender({ width: 600 });

			expect(control.getBoundingClientRect().width).toBe(600);
			await vi.waitFor(() => expect(startGap()).toBeCloseTo(0));
		});

		it("measures the thumb again when the value changes", async () => {
			const { screen, startGap, endGap } = await setup();
			await vi.waitFor(() => expect(startGap()).toBeCloseTo(0));
			await frames();

			const slider = screen.getByRole("slider");
			slider.element().focus();
			await userEvent.keyboard("{End}");

			await expect.element(slider).toHaveAttribute("aria-valuenow", "100");
			await vi.waitFor(() => expect(endGap()).toBeCloseTo(0));
		});

		it("hides the thumb when min and max become equal", async () => {
			const { screen, thumb } = await setup({ defaultValue: undefined, value: 0, max: 100 });
			await vi.waitFor(() => expect(thumb.style.visibility).toBe(""));
			const warn = vi.spyOn(console, "warn").mockImplementation(() => {});

			await screen.rerender({ max: 0 });

			await vi.waitFor(() => expect(thumb.style.visibility).toBe("hidden"));
			expect(warn).toHaveBeenCalledWith(
				expect.stringContaining("`max` must be greater than `min`"),
			);
		});

		it("disconnects every resize observer of the control once the slider unmounts", async () => {
			const observed = new Map<ResizeObserver, Element[]>();
			const disconnected = new Set<ResizeObserver>();
			const { observe, disconnect } = ResizeObserver.prototype;
			vi.spyOn(ResizeObserver.prototype, "observe").mockImplementation(function (
				this: ResizeObserver,
				target: Element,
				options?: ResizeObserverOptions,
			) {
				observed.set(this, [...(observed.get(this) ?? []), target]);
				observe.call(this, target, options);
			});
			vi.spyOn(ResizeObserver.prototype, "disconnect").mockImplementation(function (
				this: ResizeObserver,
			) {
				disconnected.add(this);
				disconnect.call(this);
			});
			const { screen, control } = await setup();
			await frames();

			await screen.unmount();

			const ofControl = [...observed].filter(([, targets]) => targets.includes(control));
			expect(ofControl.length).toBeGreaterThan(0);
			expect(ofControl.filter(([observer]) => !disconnected.has(observer))).toEqual([]);
		});

		describe("places the thumb before the next frame paints", () => {
			it("after the control resizes", async () => {
				const { control, thumb, startGap } = await setup();
				await vi.waitFor(() => expect(startGap()).toBe(0));
				await frames();
				const painted = thumbOnNextResize(control, thumb);

				control.parentElement!.style.width = "600px";
				await frames();

				expect(await painted).toEqual({ startGap: 0, visibility: "" });
			});

			it("after the slider is shown again", async () => {
				const { screen, control, thumb, startGap } = await setup();
				await vi.waitFor(() => expect(startGap()).toBe(0));
				await frames();
				const wrapper = screen.getByTestId("wrapper").element();

				wrapper.style.display = "none";
				await frames();
				expect(control.getBoundingClientRect().width).toBe(0);

				const painted = thumbOnNextResize(control, thumb);
				wrapper.style.display = "";
				await frames();

				expect(await painted).toEqual({ startGap: 0, visibility: "" });
			});
		});
	});
});
