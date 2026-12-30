import { fireEvent, render } from "@sohedra/svelte-lynx/testing";
import type { ComponentProps } from "svelte";

import ContextMenuPage, {
	type ContextMenuPageApi,
} from "../components/context-menu/fixtures/context-menu-page.svelte";
import { startDesktop, startPhone, type Place } from "./kit-focus.js";
import { byId, isShown } from "./kit-screen.js";
import { later } from "./kit-time.js";

export { byId, classesOf, goBack, isShown, tap } from "./kit-screen.js";

export type ContextMenuPageProps = Partial<ComponentProps<typeof ContextMenuPage>>;

const PAGE = { left: 0, top: 0, width: 390, height: 844 };
const PHOTO = { left: 20, top: 100, width: 300, height: 400 };
const LIKE = { left: 20, top: 100, width: 60, height: 44 };

async function renderPage(
	props: ContextMenuPageProps,
	platform: "Android" | "iOS" | "macOS" | "windows",
) {
	const log: string[] = [];
	const api: ContextMenuPageApi = {};
	const page = await render(ContextMenuPage, {
		systemInfo: { platform },
		props: { log, api, ...props },
	});
	await fireEvent.layout(byId("page"), PAGE);
	if (isShown("photo")) {
		await fireEvent.layout(byId("photo"), PHOTO);
		await fireEvent.layout(byId("like"), LIKE);
	}
	return { log, api: api as Required<ContextMenuPageApi>, ...page };
}

/** The app's photo on a phone. */
export async function drawPhone(
	props: ContextMenuPageProps = {},
	platform: "Android" | "iOS" = "Android",
) {
	return { ...(await renderPage(props, platform)), phone: startPhone() };
}
/** The same on a desktop. */
export async function drawDesktop(
	props: ContextMenuPageProps = {},
	platform: "macOS" | "windows" = "macOS",
) {
	return { ...(await renderPage(props, platform)), desktop: startDesktop() };
}

/** Rests a finger on `id`, at a place of the page, until the menu opens under it. */
export async function longPress(id = "photo", at: Place = { x: 100, y: 200 }): Promise<void> {
	await fireEvent(byId(id), "touchstart", at);
	await later(500);
	await fireEvent(byId(id), "longpress", at);
	await fireEvent(byId(id), "touchend", at);
}

/** The right button at a place of the page, where `id` is. */
const rightAt = ({ x, y }: Place) => ({ button: 2, pageX: x, pageY: y, clientX: x, clientY: y });
export const rightDown = (id: string, at: Place): Promise<void> =>
	fireEvent(byId(id), "mousedown", { ...rightAt(at), buttons: 2 });
export const rightUp = (id: string, at: Place): Promise<void> =>
	fireEvent(byId(id), "mouseup", { ...rightAt(at), buttons: 0 });
export async function rightClick(id = "photo", at: Place = { x: 100, y: 200 }): Promise<void> {
	await rightDown(id, at);
	await rightUp(isShown("popup") ? "Copy" : id, at);
}

/** Lynx lays the open menu out, 160 by 120, and the page places it. */
export async function layOutMenu(): Promise<void> {
	if (isShown("arrow")) {
		await fireEvent.layout(byId("arrow"), { left: 0, top: 0, width: 12, height: 12 });
	}
	await fireEvent.layout(byId("positioner"), { left: 0, top: 0, width: 160, height: 120 });
	await later();
}
/** Where the menu's top left corner is. */
export const corner = () => [byId("positioner").style("left"), byId("positioner").style("top")];
