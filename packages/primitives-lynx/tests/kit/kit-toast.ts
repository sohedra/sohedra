import { fireEvent, render, type ScreenElement } from "@sohedra/svelte-lynx/testing";
import { type ComponentProps, flushSync } from "svelte";
import { afterEach, beforeEach, vi } from "vitest";

import { lynxFocusRecord } from "../../src/foundation/kernel/kernel-platform.js";
import { Toast } from "../../src/index.js";
import type { ToastOptions } from "../components/toast/fixtures/toast-cards.svelte";
import ToastPage from "../components/toast/fixtures/toast-page.svelte";
import { startDesktop, startPhone, type Place } from "./kit-focus.js";
import { byId } from "./kit-screen.js";
import { later } from "./kit-time.js";

export { byId, classesOf, isShown, tap } from "./kit-screen.js";

export type ToastPageProps = Partial<ComponentProps<typeof ToastPage>>;

/** Holds the page's clock in a file's tests: `later` moves it on. */
export function holdClock(): void {
	beforeEach(() => void vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout", "Date"] }));
	afterEach(() => {
		vi.useRealTimers();
		// It lives as long as the app, and so past one test's page.
		lynxFocusRecord.moved({ element: null, visible: false });
	});
}

async function renderPage(props: ToastPageProps, platform: "Android" | "iOS" | "macOS") {
	const log: string[] = [];
	const manager = Toast.createToastManager();
	const page = await render(ToastPage, {
		systemInfo: { platform },
		props: { log, manager, ...props },
	});
	return {
		log,
		manager,
		/** The app shows a toast, by its name. */
		async add(id: string, options: ToastOptions = {}): Promise<void> {
			manager.add({ id, title: id, ...options });
			await settled();
		},
		...page,
	};
}

/** The app's page on a phone, with toasts that its code adds. */
export async function drawPhone(
	props: ToastPageProps = {},
	platform: "Android" | "iOS" = "Android",
) {
	return { ...(await renderPage(props, platform)), phone: startPhone() };
}
/** The same on a desktop. */
export async function drawDesktop(props: ToastPageProps = {}) {
	return { ...(await renderPage(props, "macOS")), desktop: startDesktop() };
}

const nameOf = (element: ScreenElement) => String(element.attribute("data-testid"));
/** The toasts on the page, the newest first: also those on their way out, and those past the limit. */
export const cards = (): ScreenElement[] =>
	byId("viewport").children.filter(({ tag }) => tag === "view");
export const toasts = (): string[] => cards().map((card) => nameOf(card));

/** Lynx draws what the app's code changed. */
export async function drawn(): Promise<void> {
	flushSync();
	await later(1);
}
/** Then it lays each new toast out, 48 high. */
export async function settled(): Promise<void> {
	await drawn();
	const box = { left: 16, top: 700, width: 300, height: 48 };
	for (const card of cards().filter((card) => card.style("--toast-height") === undefined)) {
		const [first] = card.children;
		await fireEvent.layout(card, box);
		if (first && nameOf(first).endsWith(" content")) {
			await fireEvent.layout(first, box);
		}
	}
	await later(1);
}

/** Drags a finger from where it went down on `id` through `points`, each counted from there. */
export async function drag(id: string, points: readonly (readonly [number, number])[]) {
	const at = ([x, y]: readonly [number, number]): Place => ({ x: 100 + x, y: 700 + y });
	await fireEvent(byId(id), "touchstart", at([0, 0]));
	for (const point of points) {
		await fireEvent(byId(id), "touchmove", at(point));
	}
}
/** Lets the finger go where it is. */
export const letGo = (id: string, type: "touchend" | "touchcancel" = "touchend"): Promise<void> =>
	fireEvent(byId(id), type);
