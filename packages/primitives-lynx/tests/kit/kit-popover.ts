import {
	fireEvent,
	render,
	userEvent,
	type Box,
	type ScreenElement,
} from "@sohedra/svelte-lynx/testing";
import type { ComponentProps } from "svelte";

import PopoverPage, {
	type PopoverPageApi,
} from "../components/popover/fixtures/popover-page.svelte";
import { startDesktop, startPhone } from "./kit-focus.js";
import { byId, tap } from "./kit-screen.js";
import { later } from "./kit-time.js";

export { byId, classesOf, goBack, isShown, overlayOf, tap } from "./kit-screen.js";

export type PopoverPageProps = Partial<ComponentProps<typeof PopoverPage>>;

async function renderPopover(props: PopoverPageProps, platform: "Android" | "iOS" | "macOS") {
	const log: string[] = [];
	const api: PopoverPageApi = {};
	const page = await render(PopoverPage, {
		systemInfo: { platform },
		props: { log, api, ...props },
	});
	return { log, api: api as Required<PopoverPageApi>, ...page };
}

/** The app's page on a phone, with a popover to share a file. */
export async function drawPhone(
	props: PopoverPageProps = {},
	platform: "Android" | "iOS" = "Android",
) {
	return { ...(await renderPopover(props, platform)), phone: startPhone() };
}

/** The same on a desktop, with the focus on the popover's trigger. */
export async function drawDesktop(props: PopoverPageProps = {}) {
	const page = await renderPopover(props, "macOS");
	const desktop = startDesktop();
	await desktop.focus(byId("trigger"));
	await later();
	return { ...page, desktop };
}

/** What covers the rest of the app while a modal popover is open. */
export const cover = (): ScreenElement | undefined =>
	byId("portal").children.find(
		(element) =>
			element.attribute("event-through") === false &&
			element.attribute("data-testid") === undefined,
	);
/** Taps beside the popup, on the page or on what covers it. */
export const tapOutside = (): Promise<void> => userEvent.tap(cover() ?? byId("page"));

export const PAGE: Box = { left: 0, top: 0, width: 390, height: 844 };
export const TRIGGER: Box = { left: 100, top: 300, width: 160, height: 48 };
export const POPUP: Box = { left: 0, top: 0, width: 200, height: 120 };

/** Opens the popover on a page of 390 by 844, once Lynx laid out its trigger and its popup. */
export async function place(
	props: PopoverPageProps = {},
	{ trigger = TRIGGER, popup = POPUP }: { trigger?: Box; popup?: Box } = {},
	platform?: "Android" | "iOS",
) {
	const drawn = await drawPhone(props, platform);
	await fireEvent.layout(byId("page"), PAGE);
	await fireEvent.layout(byId("trigger"), trigger);
	await fireEvent.layout(byId("save"), { left: 20, top: 500, width: 100, height: 40 });
	await tap("trigger");
	await fireEvent.layout(byId("arrow"), { left: 0, top: 0, width: 12, height: 12 });
	await fireEvent.layout(byId("positioner"), popup);
	return drawn;
}
/** Where the popup's top left corner is. */
export const corner = () => [byId("positioner").style("left"), byId("positioner").style("top")];
