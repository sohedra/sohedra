import type { ComponentProps } from "svelte";

import ToolbarApp from "../components/toolbar/fixtures/toolbar-app.svelte";
import { drawEntry } from "./kit-entry.js";
import type { KeyName } from "./kit-screen.svelte.js";

/** The app's toolbar: `Undo`, `Redo`, `Bold` in a group, a separator, two toggles, a link and a text field. */
export async function drawToolbar(props: ComponentProps<typeof ToolbarApp> = {}) {
	const toolbar = await drawEntry(ToolbarApp, props, { width: 60, height: 20 });
	return {
		...toolbar,
		/** Where the focus goes from `from` as `key` is pressed `times` times. */
		visit: async (from: string, key: KeyName, times: number) => {
			await toolbar.focus(from);
			const visited: (string | null)[] = [];
			for (let i = 0; i < times; i++) {
				await toolbar.press(key);
				visited.push(toolbar.focused());
			}
			return visited;
		},
	};
}
