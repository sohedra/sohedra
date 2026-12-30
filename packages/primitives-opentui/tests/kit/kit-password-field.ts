import type { ComponentProps } from "svelte";

import PasswordFieldApp from "../components/password-field/fixtures/password-field-app.svelte";
import { drawEntry } from "./kit-entry.js";

export type AppProps = ComponentProps<typeof PasswordFieldApp>;

/** The app's sign-in form with a password in it: `input` and `toggle`. */
export async function drawPasswordField(props: AppProps = {}) {
	const field = await drawEntry(PasswordFieldApp, props);
	const { screen, boxOf, linesOf, setup } = field;
	return {
		...field,
		/** What is drawn in the text field. */
		shown: () => {
			const [x, y, width] = boxOf("input");
			return screen()
				[y]!.slice(x, x + width)
				.trimEnd();
		},
		/** What the toggle says it does. */
		toggleSays: () => linesOf("toggle")?.join(""),
		/** The colors of the first cell of the text field: the text's and the one behind it. */
		colors: () => {
			const [x, y] = boxOf("input");
			let at = 0;
			for (const { width, fg, bg } of setup.captureSpans().lines[y]!.spans) {
				at += width;
				if (at > x) {
					return [fg.toInts(), bg.toInts()];
				}
			}
			return [];
		},
		/** The text selected on the screen. */
		selected: () => setup.renderer.getSelection()?.getSelectedText() ?? "",
	};
}
