// Slider.Track: the positioned box the indicator and the thumbs are placed in.

import { describe, expect, it } from "vitest";
import { render } from "vitest-browser-svelte";

import SliderDemo from "./fixtures/slider-demo.svelte";

describe("Slider.Track", () => {
	it("is the positioned box the indicator and thumbs are placed in", async () => {
		const screen = await render(SliderDemo, { defaultValue: 30 });
		const track = screen.getByTestId("thumb").element().parentElement!;
		expect(track.style.position).toBe("relative");
	});
});
