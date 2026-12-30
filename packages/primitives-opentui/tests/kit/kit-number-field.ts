import type { ComponentProps } from "svelte";

import NumberFieldApp from "../components/number-field/fixtures/number-field-app.svelte";
import { drawEntry } from "./kit-entry.js";

export type AppProps = ComponentProps<typeof NumberFieldApp>;

/** The app's form with an amount in it: `less`, `input`, `more` and the `area` to drag. */
export async function drawNumberField(props: AppProps = {}) {
	const field = await drawEntry(NumberFieldApp, props);
	const { act, focus, find, click, linesOf, textIn, caretIn, selectAllIn, paste, type } = field;
	return {
		...field,
		text: () => textIn("input"),
		/** The value the app holds. */
		value: () => linesOf("value")?.join(""),
		caret: () => caretIn("input"),
		/** Focuses the text field and types `text` over what is in it. */
		enter: async (text: string) => {
			await focus("input");
			await selectAllIn("input");
			await type(text);
		},
		/** Focuses the text field and pastes `text` over what is in it. */
		pasteOver: async (text: string) => {
			await focus("input");
			await selectAllIn("input");
			await paste(text);
		},
		/** Focus goes to the note below. */
		leave: () => focus("note"),
		/** Whether each stepper says that it does nothing now. */
		locked: () => [linesOf("less")![0] === ".", linesOf("more")![0] === "."],
		/** Clicks `id` with the keys in `held`. */
		clickWith: async (id: "less" | "more", held: { shift?: boolean; alt?: boolean }) => {
			const { x, y } = find(id)!;
			await act(() => field.mouse.click(x, y, 0, { modifiers: held }));
		},
		stepBy: async (id: "less" | "more", times = 1) => {
			for (let i = 0; i < times; i++) {
				await click(id);
			}
		},
	};
}
