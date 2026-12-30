import type { ComponentProps } from "svelte";

import ToggleGroupApp from "../components/toggle-group/fixtures/toggle-group-app.svelte";
import { drawEntry } from "./kit-entry.js";

/** The app's toggles, `Left`, `Center` and `Right` unless a test gives it others. */
export async function drawToggles(props: ComponentProps<typeof ToggleGroupApp> = {}) {
	const group = await drawEntry(ToggleGroupApp, props);
	return {
		...group,
		/** The names of the toggles that are marked as on. */
		on: () =>
			(group.props.toggles?.map(({ name }) => name) ?? ["Left", "Center", "Right"]).filter((name) =>
				group.linesOf(name)![0]!.startsWith("*"),
			),
	};
}
