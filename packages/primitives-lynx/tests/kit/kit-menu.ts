import {
	fireEvent,
	render,
	userEvent,
	type Rendered,
	type ScreenElement,
} from "@sohedra/svelte-lynx/testing";
import type { ComponentProps } from "svelte";

import MenuPage, { type MenuPageApi } from "../components/menu/fixtures/menu-page.svelte";
import { startDesktop, startPhone, type Desktop, type Phone } from "./kit-focus.js";
import { byId } from "./kit-screen.js";
import { later } from "./kit-time.js";

export { byId, classesOf, goBack, isShown, overlayOf, tap } from "./kit-screen.js";

export type MenuPageProps = Partial<ComponentProps<typeof MenuPage>>;

const classesOn = (element: ScreenElement): string[] =>
	String(element.attribute("class")).split(" ");
const nameOf = (element: ScreenElement): string => String(element.attribute("data-testid"));
function shown(element: ScreenElement): ScreenElement[] {
	if (element.style("display") === "none") return [];
	return [element, ...element.children.flatMap((child) => shown(child))];
}
/** What the screen shows with a class, the page first and then each layer over it. */
function classed(className: string): ScreenElement[] {
	let root = byId("page");
	while (root.parent) {
		root = root.parent;
	}
	return shown(root).filter((element) => classesOn(element).includes(className));
}

/** The names of the items shown in all open menus, or of those with a class. */
export const items = (className = "item"): string[] =>
	classed("item")
		.filter((element) => classesOn(element).includes(className))
		.map((element) => nameOf(element));
export const highlighted = (): string[] => items("ui-highlighted");
export const checked = (): string[] => items("ui-checked");
/** The popups on the screen: the menu's is `popup`, a submenu's has its trigger's name before that. */
export const popups = (): string[] => classed("popup").map((element) => nameOf(element));

/** Lynx lays the items out, one under another, as it also does once the app has moved one. */
export async function layOutItems(): Promise<void> {
	for (const [index, name] of items().entries()) {
		await fireEvent.layout(byId(name), { left: 0, top: index * 44, width: 200, height: 44 });
	}
}

interface DrawnMenu {
	/** What the app was told. */
	readonly log: string[];
	/** What the app's other code reaches. */
	readonly api: Required<MenuPageApi>;
	readonly rerender: Rendered<MenuPageProps>["rerender"];
	unmount(): void;
}

async function renderMenu(props: MenuPageProps, platform: "Android" | "iOS" | "macOS") {
	const log: string[] = [];
	const api: MenuPageApi = {};
	const page = await render(MenuPage, { systemInfo: { platform }, props: { log, api, ...props } });
	return { log, api: api as Required<MenuPageApi>, ...page };
}

/** The app's file menu on a phone. */
export async function drawPhone(
	props: MenuPageProps = {},
	platform: "Android" | "iOS" = "Android",
): Promise<DrawnMenu & { readonly phone: Phone }> {
	return { ...(await renderMenu(props, platform)), phone: startPhone() };
}

/** The same on a desktop, with the focus on its trigger. */
export async function drawDesktop(
	props: MenuPageProps = {},
): Promise<DrawnMenu & { readonly desktop: Desktop }> {
	const page = await renderMenu(props, "macOS");
	const desktop = startDesktop();
	await desktop.focus(byId("trigger"));
	await later();
	return { ...page, desktop };
}

/** What covers the rest of the app while a modal menu is open, and so takes a tap outside it. */
export const cover = (): ScreenElement | undefined =>
	byId("portal").children.find(
		(element) =>
			element.attribute("event-through") === false &&
			element.attribute("data-testid") === undefined,
	);
/** Taps outside a modal menu. */
export const tapOutside = (): Promise<void> => userEvent.tap(cover()!);
