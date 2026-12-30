import {
	fireEvent,
	hostApp,
	render,
	type Rendered,
	type ScreenElement,
} from "@sohedra/svelte-lynx/testing";
import type { ComponentProps } from "svelte";
import { afterEach, beforeEach, vi } from "vitest";

import DrawerPage, { type DrawerPageApi } from "../components/drawer/fixtures/drawer-page.svelte";
import { startDesktop, startPhone, type Desktop, type Phone } from "./kit-focus.js";
import { byId } from "./kit-screen.js";
import { startLayout } from "./kit-slider.js";

export { byId, classesOf, goBack, isShown, overlayOf, tap } from "./kit-screen.js";

export type DrawerPageProps = Partial<ComponentProps<typeof DrawerPage>>;

/** Holds the clock too: how fast a finger was decides as much as how far. */
export function holdClock(): void {
	beforeEach(() => void vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout", "Date"] }));
	afterEach(() => void vi.useRealTimers());
}

/** Lynx tells the size of the element `id`. */
export const layOut = (id: string, width: number, height: number): Promise<void> =>
	fireEvent.layout(byId(id), { left: 0, top: 0, width, height });
/** Lynx lays the open drawer out: a sheet of 400 by 400 on a screen of 400 by 800. */
export async function layOutSheet(popup = { width: 400, height: 400 }): Promise<void> {
	await layOut("viewport", 400, 800);
	await layOut("popup", popup.width, popup.height);
}

interface DrawnDrawer {
	/** What the app was told. */
	readonly log: string[];
	/** What the app's other code reaches. */
	readonly api: Required<DrawerPageApi>;
	readonly rerender: Rendered<DrawerPageProps>["rerender"];
	unmount(): void;
}

async function renderDrawer(props: DrawerPageProps, platform: "Android" | "iOS" | "macOS") {
	const log: string[] = [];
	const api: DrawerPageApi = {};
	const page = await render(DrawerPage, {
		systemInfo: { platform },
		props: { log, api, ...props },
	});
	startLayout();
	return { log, api: api as Required<DrawerPageApi>, ...page };
}

/** The app's share sheet on a phone. */
export async function drawPhone(
	props: DrawerPageProps = {},
	platform: "Android" | "iOS" = "Android",
): Promise<DrawnDrawer & { readonly phone: Phone }> {
	return { ...(await renderDrawer(props, platform)), phone: startPhone() };
}

/** The same on a desktop. */
export async function drawDesktop(
	props: DrawerPageProps = {},
): Promise<DrawnDrawer & { readonly desktop: Desktop }> {
	return { ...(await renderDrawer(props, "macOS")), desktop: startDesktop() };
}

/** The sheet, open and laid out, on a phone. */
export async function drawSheet(
	props: DrawerPageProps = {},
	size?: { width: number; height: number },
): Promise<DrawnDrawer> {
	const page = await renderDrawer({ defaultOpen: true, ...props }, "Android");
	await layOutSheet(size);
	// The list in it is too short to scroll, until a test says otherwise.
	hostApp.answer("getScrollInfo", () => ({ scrollX: 0, scrollY: 0, scrollRange: 0 }));
	return page;
}

type Move = readonly [x: number, y: number];

/** A finger that stays with the element it went down on. Its places count from there. */
export interface Finger {
	/** Moves to a place, in `ms`. */
	to(x: number, y: number, ms?: number): Promise<void>;
	/** Goes up where it is, after it rested there for `ms`. */
	up(ms?: number): Promise<void>;
	/** A scroller takes it over, which Lynx tells as the touch's end. */
	lost(): Promise<void>;
}

/** Puts a finger down on `element`. */
export async function putFinger(element: ScreenElement): Promise<Finger> {
	let at = { x: 200, y: 400 };
	const down = at;
	await fireEvent(element, "touchstart", at);
	return {
		async to(x, y, ms = 16) {
			vi.advanceTimersByTime(ms);
			at = { x: down.x + x, y: down.y + y };
			await fireEvent(element, "touchmove", at);
		},
		async up(ms = 0) {
			vi.advanceTimersByTime(ms);
			await fireEvent(element, "touchend", at);
		},
		lost: () => fireEvent(element, "touchcancel", at),
	};
}

/** Drags a finger from the grip over `moves`, too slowly to fling, and lets it go. */
export async function drag(...moves: readonly Move[]): Promise<void> {
	const finger = await putFinger(byId("grip"));
	// The drag counts from the first move.
	await finger.to(0, 0);
	for (const [x, y] of moves) {
		await finger.to(x, y, 2000);
	}
	await finger.up(2000);
}
/** Flings from the grip by `x` and `y`, in 40 ms. */
export async function fling(x: number, y: number): Promise<void> {
	const finger = await putFinger(byId("grip"));
	await finger.to(0, 0);
	await finger.to(x, y, 40);
	await finger.up();
}

/** A CSS variable that the element `id` sets. */
export const variable = (name: string, id = "popup"): string | undefined => byId(id).style(name);
/** How far the popup is from its place, along both axes. */
export const moved = (id = "popup"): (string | undefined)[] => [
	variable("--drawer-swipe-movement-x", id),
	variable("--drawer-swipe-movement-y", id),
];
