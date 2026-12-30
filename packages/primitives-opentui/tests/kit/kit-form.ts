import type { ComponentProps } from "svelte";

import FormApp, { type Entry } from "../components/form/fixtures/form-app.svelte";
import { drawScreen } from "./kit-screen.svelte.js";

type FormAppProps = ComponentProps<typeof FormApp>;

/** The app's form with `entries`, and what a test reads of its fields. */
export async function drawForm(entries: Entry[], props: Omit<FormAppProps, "entries"> = {}) {
	const screen = await drawScreen(FormApp, { entries, ...props }, { width: 60 });
	const { act, app, log, linesOf, focus, type } = screen;
	return {
		...screen,
		/** What the field `id` says of itself. */
		says: (id: string) => linesOf(`${id} says`)![0]!.split(" "),
		errorOf: (id: string) => linesOf(`${id} error`)?.join("|") ?? null,
		/** Types `text` in the field `id`. */
		write: async (id: string, text: string) => {
			await focus(id);
			await type(text);
		},
		/** Submits the form: the values it gave the app, or `null` when it was kept from it. */
		submit: async (): Promise<unknown> => {
			log.length = 0;
			await act(app.submit);
			return log.length === 0 ? null : (JSON.parse(log[0]!) as unknown);
		},
	};
}
