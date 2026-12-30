import { fireEvent, render } from "@sohedra/svelte-lynx/testing";
import type { ComponentProps } from "svelte";

import AccordionPage from "../components/accordion/fixtures/accordion-page.svelte";
import { startDesktop } from "./kit-focus.js";
import { byId, isShown } from "./kit-screen.js";

export { byId, classesOf, isShown, tap } from "./kit-screen.js";

export type AccordionPageProps = Partial<ComponentProps<typeof AccordionPage>>;

/** The app's page of questions on a phone. */
export async function drawPhone(
	props: AccordionPageProps = {},
	platform: "Android" | "iOS" | "macOS" = "Android",
) {
	const log: string[] = [];
	const page = await render(AccordionPage, { systemInfo: { platform }, props: { log, ...props } });
	for (const name of answered()) {
		await layOutContent(`${name}-panel`);
	}
	return { log, ...page };
}

/** The same on a desktop, with the focus on the first question. */
export async function drawDesktop(props: AccordionPageProps = {}) {
	const page = await drawPhone(props, "macOS");
	const desktop = startDesktop();
	await desktop.focus(byId("shipping-trigger"));
	return { ...page, desktop };
}

/** The questions whose answer is on the screen. */
export const answered = (): string[] =>
	["shipping", "returns", "sizes"].filter((name) => isShown(`${name}-panel`));

/** Lynx lays the content of a panel out: at its full size, whatever the panel's own. */
export function layOutContent(
	id: string,
	{ height = 40, width = 200, top = 0 } = {},
): Promise<void> {
	return fireEvent.layout(byId(id).children[0]!, { left: 0, top, width, height });
}
