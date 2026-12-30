import { fireEvent, render, type Box } from "@sohedra/svelte-lynx/testing";
import type { ComponentProps } from "svelte";

import type { TabsRootChangeEventDetails } from "../../src/index.js";
import TabsPage from "../components/tabs/fixtures/tabs-page.svelte";
import { startDesktop, startPhone } from "./kit-focus.js";
import { byId, classesOf, isShown } from "./kit-screen.js";
import { later } from "./kit-time.js";

export type TabsPageProps = Partial<ComponentProps<typeof TabsPage>>;

const NAMES = ["home", "news", "mail", "help", "more"];

async function renderTabs(props: TabsPageProps, platform: "Android" | "iOS" | "macOS") {
	const log: string[] = [];
	const details: TabsRootChangeEventDetails[] = [];
	const page = await render(TabsPage, {
		systemInfo: { platform },
		props: { log, details, ...props },
	});
	return { log, details, ...page };
}

/** The app's tabs on a phone: home, news, which is off, mail and help. */
export async function drawPhone(props: TabsPageProps = {}, platform: "Android" | "iOS" = "iOS") {
	return { ...(await renderTabs(props, platform)), phone: startPhone() };
}

/** The same on a desktop, with the focus on the tab called `focused`. */
export async function drawDesktop(props: TabsPageProps = {}, focused = "home") {
	const page = await renderTabs(props, "macOS");
	const desktop = startDesktop();
	await desktop.focus(byId(focused));
	await later();
	return { ...page, desktop };
}

/** The tabs that show as active. */
export const active = (): string[] =>
	NAMES.filter((name) => isShown(name) && classesOf(name).includes("ui-active"));
/** The tabs whose panel the user sees. */
export const panels = (): string[] => NAMES.filter((name) => isShown(`${name} panel`));
/** The direction that `id` says the last change went in. */
export const directionOf = (id: string): string | undefined =>
	classesOf(id)
		.find((name) => name.startsWith("ui-activation-direction-"))
		?.replace("ui-activation-direction-", "");

/** Lynx lays out the list and the tabs in it, side by side, `width` wide each. */
export async function layOut(list: Box, width = 100, names = NAMES.slice(0, 4)): Promise<void> {
	await fireEvent.layout(byId("list"), list);
	for (const [index, name] of names.entries()) {
		await fireEvent.layout(byId(name), { ...list, left: list.left + index * width, width });
	}
}
