import { fireEvent, render } from "@sohedra/svelte-lynx/testing";
import type { ComponentProps } from "svelte";

import ToolbarPage from "../components/toolbar/fixtures/toolbar-page.svelte";
import ToolbarRendered from "../components/toolbar/fixtures/toolbar-rendered.svelte";
import { type Desktop, startDesktop } from "./kit-focus.js";
import { byId } from "./kit-screen.js";
import { later } from "./kit-time.js";

export type ToolbarPageProps = Partial<ComponentProps<typeof ToolbarPage>>;
export type ToolbarRenderedProps = Partial<ComponentProps<typeof ToolbarRendered>>;

const onPhone = { systemInfo: { platform: "iOS" } } as const;
const onDesktop = { systemInfo: { platform: "macOS" } } as const;

/** The app's toolbar on a phone. */
export async function drawPhone(props: ToolbarPageProps = {}) {
	const log: string[] = [];
	return { log, ...(await render(ToolbarPage, { ...onPhone, props: { log, ...props } })) };
}

/** The same on a desktop, with the focus on the item called `focused`. */
export async function drawDesktop(props: ToolbarPageProps = {}, focused = "undo") {
	const log: string[] = [];
	const page = await render(ToolbarPage, { ...onDesktop, props: { log, ...props } });
	const desktop = startDesktop();
	await desktop.focus(byId(focused));
	return { log, desktop, ...page };
}

/** A toolbar whose buttons are other components, on a phone and on a desktop. */
export async function drawRenderedPhone(props: ToolbarRenderedProps = {}) {
	const log: string[] = [];
	return { log, ...(await render(ToolbarRendered, { ...onPhone, props: { log, ...props } })) };
}
export async function drawRenderedDesktop(props: ToolbarRenderedProps = {}, focused = "bold") {
	const log: string[] = [];
	const page = await render(ToolbarRendered, { ...onDesktop, props: { log, ...props } });
	const desktop = startDesktop();
	await desktop.focus(byId(focused));
	return { log, desktop, ...page };
}

/** A desktop says so where the caret of the toolbar's field is, or what is selected in it. */
export const select = (start: number, end = start): Promise<void> =>
	fireEvent(byId("size"), "selectionchange", { start, end });

/** Presses `key` so many `times`, and gives what has the focus after each. */
export async function walk(desktop: Desktop, key: string, times: number) {
	const path: (string | null)[] = [];
	for (let step = 0; step < times; step++) {
		await desktop.press(key);
		await later();
		path.push(desktop.focused);
	}
	return path;
}
