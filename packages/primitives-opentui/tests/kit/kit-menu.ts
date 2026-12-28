import type { ComponentProps } from "svelte";

import MenuApp from "../components/menu/fixtures/menu-app.svelte";
import { drawScreen, type KeyName } from "./kit-screen.svelte.js";

export type AppProps = ComponentProps<typeof MenuApp>;

/** Longer than a press on a trigger must be held to choose the item it ends on. */
const HELD_MS = 250;

/** The app's filterable menu, with what a test reads of its search. */
export async function drawSearch(
	{ filter = {}, ...props }: AppProps = {},
	size?: { width?: number; height?: number },
) {
	const menu = await drawMenu({ filter, ...props }, size);
	const { log, names } = menu;
	return {
		...menu,
		/** The names in the list, without their marks. */
		found: () => names("list"),
		/** What the app was told of the text: the text and why. */
		queries: () => log.filter((entry) => /^"[^"]*":/.test(entry)),
		/** What the app was told but of the text. */
		others: () => log.filter((entry) => !/^"[^"]*":/.test(entry)),
	};
}

/**
 * The app's menu, closed unless `props` say otherwise. The popup of the submenu "Share" is `popup Share`, and
 * each item is `item <its label>`.
 */
export async function drawMenu(props: AppProps = {}, size?: { width?: number; height?: number }) {
	const menu = await drawScreen(MenuApp, props, size);
	const { act, boxOf, click, focus, press, linesOf, log, mouse, setup } = menu;
	const listed = (popup = "popup") => linesOf(popup);
	const nameOf = (line: string) => line.replace(/[›✓▸▾]/g, "").trim();
	const marked = (mark: string, popup?: string) =>
		(listed(popup) ?? []).filter((line) => line.includes(mark)).map((line) => nameOf(line));
	/** The cell `dx` into `id`'s box. */
	const cellOf = (id: string, dx: number) => {
		const [x, y] = boxOf(id);
		return [x + dx, y] as const;
	};
	return {
		...menu,
		/** The lines of the popup, or of another; `null` while it is closed. */
		listed,
		/** The names in the popup, or in another, without their marks. */
		names: (popup?: string) => (listed(popup) ?? []).map((line) => nameOf(line)),
		/** The names of the items marked as highlighted in the popup, or in another. */
		highlighted: (popup?: string) => marked("›", popup),
		/** The names of the items marked as ticked in the popup, or in another. */
		ticked: (popup?: string) => marked("✓", popup),
		/** Opens the menu by a click, the mouse still on the trigger, and forgets what was told. */
		openByMouse: async () => {
			await click("trigger");
			log.length = 0;
		},
		/** Opens the menu with `key` on its trigger, and forgets what was told. */
		openByKey: async (key: KeyName = "Enter") => {
			await focus("trigger");
			await press(key);
			log.length = 0;
		},
		/** The main button goes down on `id`, and stays down. */
		hold: (id: string, dx = 1) => act(() => mouse.pressDown(...cellOf(id, dx))),
		/** The held button is let go on `id`. */
		letGo: (id: string, dx = 1) => act(() => mouse.release(...cellOf(id, dx))),
		/** Waits as long as a press must be held, or `ms`, and draws. */
		wait: (ms = HELD_MS) => act(() => new Promise((resolve) => setTimeout(resolve, ms))),
		/** All that the terminal sends at once. */
		send: (raw: string) => act(() => setup.renderer.stdin.emit("data", Buffer.from(raw))),
	};
}
