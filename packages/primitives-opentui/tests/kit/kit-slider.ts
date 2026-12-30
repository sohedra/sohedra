import type { ComponentProps } from "svelte";

import SliderApp from "../components/slider/fixtures/slider-app.svelte";
import { drawEntry } from "./kit-entry.js";

export type AppProps = ComponentProps<typeof SliderApp>;

/** The app's form with a slider of eleven cells, from 0 to 100: a cell is 10. */
export async function drawSlider(props: AppProps = {}) {
	const slider = await drawEntry(SliderApp, props, { width: 60, height: 26 });
	const { setup, boxOf, linesOf, hold, moveTo, letGo } = slider;
	/** The character in the cell at `x` and `y`, and whether the indicator's blue is behind it. */
	const cell = (x: number, y: number) => {
		let at = 0;
		for (const { text, width, bg } of setup.captureSpans().lines[y]!.spans) {
			if (x < at + width) {
				return { mark: text[x - at]!, isFilled: bg.toInts()[2] === 255 };
			}
			at += width;
		}
		return { mark: " ", isFilled: false };
	};
	/** The control's cells, from left to right or from top to bottom. */
	const cells = () => {
		const [x, y, width, height] = boxOf("control");
		return Array.from({ length: Math.max(width, height) }, (_, i) =>
			width > 1 ? cell(x + i, y) : cell(x, y + i),
		);
	};
	return {
		...slider,
		/** The control as it is drawn: a mark for each thumb, `=` for the indicator, `.` for the track. */
		bar: () =>
			cells()
				.map(({ mark, isFilled }) => (mark !== " " ? mark : isFilled ? "=" : "."))
				.join(""),
		/** How many cells the indicator fills, those under a thumb too. */
		filled: () => cells().filter(({ isFilled }) => isFilled).length,
		/** What Slider.Value says. */
		shown: () => linesOf("shown")?.join(""),
		/** Presses the control's cell `from`, goes to each of `cells`, and keeps the button down. */
		dragTo: async (from: number, ...cells: number[]) => {
			await hold("control", { dx: from });
			for (const dx of cells) {
				await moveTo("control", { dx });
			}
		},
		release: (dx = 0) => letGo("control", { dx }),
	};
}
