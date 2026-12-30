import type { ComponentProps } from "svelte";

import CheckboxGroupApp from "../components/checkbox-group/fixtures/checkbox-group-app.svelte";
import { drawScreen } from "./kit-screen.svelte.js";

/** The app's toppings, and what a test reads of them. */
export async function drawGroup(props: ComponentProps<typeof CheckboxGroupApp> = {}) {
	const screen = await drawScreen(CheckboxGroupApp, props);
	const { act, app, click, linesOf, log } = screen;
	return {
		...screen,
		/** The labels of the ticked toppings on the screen. */
		ticked: () =>
			["ham", "olives", "corn"].filter((label) => linesOf(`${label} mark`)?.[0]?.startsWith("x")),
		/** What the checkbox for all of them shows. */
		all: () => linesOf("all")?.[0],
		fieldSays: () => linesOf("field says")![0],
		/** Clicks each of `ids`, and returns what the app was told of the value. */
		choose: async (...ids: string[]) => {
			log.length = 0;
			for (const id of ids) {
				await click(id, 0);
			}
			return [...log];
		},
		/** Submits the form: the toppings it gave the app, or `null` when it was kept from it. */
		submit: async (): Promise<unknown> => {
			log.length = 0;
			await act(app.submit);
			const [sent] = log;
			return sent
				? (JSON.parse(sent.slice("submit:".length)) as { toppings: unknown }).toppings
				: null;
		},
	};
}
