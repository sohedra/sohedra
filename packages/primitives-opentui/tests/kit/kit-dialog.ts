import type { ComponentProps } from "svelte";

import DialogApp from "../components/dialog/fixtures/dialog-app.svelte";
import { drawScreen, type KeyName, type ScreenOptions } from "./kit-screen.svelte.js";

export type DialogAppProps = ComponentProps<typeof DialogApp>;

/** The app's dialog, closed unless `props` say otherwise. */
export async function drawDialog(
	props: DialogAppProps = {},
	options: ScreenOptions = { width: 50, height: 16 },
) {
	const dialog = await drawScreen(DialogApp, props, options);
	const { act, click, focus, press, linesOf, log, mouse } = dialog;
	return {
		...dialog,
		isOpen: () => linesOf("popup") !== null,
		/** Presses the cell at `x`, `y`. */
		clickAt: (x: number, y: number, button?: Parameters<typeof mouse.click>[2]) =>
			act(() => mouse.click(x, y, button)),
		/** Opens the dialog by a click, and forgets what was told. */
		openByMouse: async () => {
			await click("trigger");
			log.length = 0;
		},
		/** Opens the dialog with `key` on its trigger, and forgets what was told. */
		openByKey: async (key: KeyName = "Enter") => {
			await focus("trigger");
			await press(key);
			log.length = 0;
		},
	};
}
