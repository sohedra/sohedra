import type { ComponentProps } from "svelte";

import ComboboxApp from "../components/combobox/fixtures/combobox-app.svelte";
import { drawScreen, type DrawnScreen, type ScreenOptions } from "./kit-screen.svelte.js";

export type AppProps = ComponentProps<typeof ComboboxApp>;

/** What a test reads of the popup that `screen` draws: its items mark themselves with `›` and `✓`. */
export function readList<Props, Exports>(screen: DrawnScreen<Props, Exports>) {
	const { act, boxOf, linesOf, mouse } = screen;
	const nameOf = (line: string) => line.replace(/[›✓]/g, "").replace(/ +/g, " ").trim();
	const listed = () => linesOf("popup");
	const marked = (mark: string) =>
		(linesOf("list") ?? []).filter((line) => line.includes(mark)).map((line) => nameOf(line));
	/** The cell `dx` into `id`'s box. */
	const cellOf = (id: string, dx: number) => {
		const [x, y] = boxOf(id);
		return [x + dx, y] as const;
	};
	return {
		/** The lines of the open popup; `null` while it is closed. */
		listed,
		/** The names in the list, without their marks; `null` while it is closed. */
		names: () => linesOf("list")?.map((line) => nameOf(line)) ?? null,
		/** The names of the items marked as highlighted on the screen. */
		highlighted: () => marked("›"),
		/** The names of the items marked as chosen on the screen. */
		chosen: () => marked("✓"),
		/** What the input shows. */
		text: () => screen.textIn("input"),
		/** The main button goes down on `id`, and stays down. */
		hold: (id: string, dx = 1) => act(() => mouse.pressDown(...cellOf(id, dx))),
		/** The held button is let go on `id`. */
		letGo: (id: string, dx = 1) => act(() => mouse.release(...cellOf(id, dx))),
	};
}

/** The app's combobox, closed unless `props` say otherwise. */
export async function drawCombobox(props: AppProps = {}, options?: ScreenOptions) {
	const screen = await drawScreen(ComboboxApp, props, options);
	const { log } = screen;
	return {
		...screen,
		...readList(screen),
		/** Runs `run`, and returns what the app was told meanwhile. */
		told: async (run: () => unknown) => {
			log.length = 0;
			await run();
			return [...log];
		},
	};
}
