import type { ComponentProps } from "svelte";

import RadioGroupApp from "../components/radio-group/fixtures/radio-group-app.svelte";
import { drawScreen } from "./kit-screen.svelte.js";

/** The app's sizes, and what a test reads of them. */
export async function drawRadios(props: ComponentProps<typeof RadioGroupApp> = {}) {
	const screen = await drawScreen(RadioGroupApp, props);
	const { act, app, boxOf, focus, linesOf, log, mouse, setup } = screen;
	return {
		...screen,
		/** The labels of the chosen radios on the screen. */
		chosen: () => {
			const sizes = screen.props.sizes ?? ["small", "medium", "large"].map((label) => ({ label }));
			return sizes
				.map(({ label }) => label)
				.filter((label) => linesOf(`${label} says`)![0]!.startsWith("on"));
		},
		fieldSays: () => linesOf("field says")![0],
		/** Gives the focus to `id`, and waits until the group knows where it went. */
		goTo: async (id: string) => {
			await focus(id);
			await act(() => new Promise((resolve) => setTimeout(resolve, 10)));
		},
		/** Submits the form: the size it gave the app, or `"held back"`. */
		submit: async (): Promise<unknown> => {
			log.length = 0;
			await act(app.submit);
			const [sent] = log;
			return sent
				? (JSON.parse(sent.slice("submit:".length)) as { size?: unknown }).size
				: "held back";
		},
		/** All that the terminal sends at once. */
		send: (raw: string) => act(() => setup.renderer.stdin.emit("data", Buffer.from(raw))),
		/** A press on `id` that ends outside the group. */
		dragOff: (id: string) => {
			const [x, y] = boxOf(id);
			return act(() => mouse.drag(x, y, 39, 19));
		},
	};
}
