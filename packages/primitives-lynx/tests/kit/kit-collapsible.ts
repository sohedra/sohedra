import { fireEvent, render } from "@sohedra/svelte-lynx/testing";
import type { ComponentProps } from "svelte";

import CollapsiblePage from "../components/collapsible/fixtures/collapsible-page.svelte";
import { startDesktop } from "./kit-focus.js";
import { byId, isShown } from "./kit-screen.js";

export { byId, classesOf, isShown, tap } from "./kit-screen.js";

export type CollapsiblePageProps = Partial<ComponentProps<typeof CollapsiblePage>>;

/** Lynx lays the content of the panel out: at its full size, whatever the panel's own. */
export function layOutContent({ height = 40, width = 200, top = 0 } = {}): Promise<void> {
	return fireEvent.layout(byId("panel").children[0]!, { left: 0, top, width, height });
}

/** The app's page on a phone, with details to open, 40 high. */
export async function drawPhone(
	props: CollapsiblePageProps = {},
	platform: "Android" | "iOS" | "macOS" = "Android",
) {
	const log: string[] = [];
	const page = await render(CollapsiblePage, {
		systemInfo: { platform },
		props: { log, ...props },
	});
	if (isShown("panel")) {
		await layOutContent();
	}
	return { log, ...page };
}

/** The same on a desktop, with the focus on the trigger. */
export async function drawDesktop(props: CollapsiblePageProps = {}) {
	const page = await drawPhone(props, "macOS");
	const desktop = startDesktop();
	await desktop.focus(byId("trigger"));
	return { ...page, desktop };
}
