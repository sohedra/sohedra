import type { ComponentProps } from "svelte";

import TabsApp, { type AppTab } from "../components/tabs/fixtures/tabs-app.svelte";
import { drawEntry } from "./kit-entry.js";

export type { AppTab };

/** The app's tabs, `Home`, `Files` and `Log` unless a test gives it others. */
export async function drawTabs(props: ComponentProps<typeof TabsApp> = {}) {
	const tabs = await drawEntry(TabsApp, props);
	const names = () => tabs.props.tabs?.map(({ name }) => name) ?? ["Home", "Files", "Log"];
	return {
		...tabs,
		/** The names of the tabs that are marked as active. */
		active: () => names().filter((name) => tabs.linesOf(`tab ${name}`)?.[0]?.startsWith("*")),
		/** The names of the tabs whose panels are on the screen. */
		panels: () => names().filter((name) => tabs.linesOf(`panel ${name}`)?.[0] === `${name} panel`),
	};
}
