import { render, userEvent, type Rendered, type ScreenElement } from "@sohedra/svelte-lynx/testing";
import type { ComponentProps } from "svelte";

import DialogPage, { type DialogPageApi } from "../components/dialog/fixtures/dialog-page.svelte";
import { startDesktop, startPhone, type Desktop, type Phone } from "./kit-focus.js";
import { byId } from "./kit-screen.js";
import { later } from "./kit-time.js";

export { byId, classesOf, goBack, isShown, overlayOf, tap } from "./kit-screen.js";

export type DialogPageProps = Partial<ComponentProps<typeof DialogPage>>;

interface DrawnDialog {
	/** What the app was told. */
	readonly log: string[];
	/** What the app's other code reaches. */
	readonly api: Required<DialogPageApi>;
	readonly rerender: Rendered<DialogPageProps>["rerender"];
	unmount(): void;
}

async function renderDialog(props: DialogPageProps, platform: "Android" | "iOS" | "macOS") {
	const log: string[] = [];
	const api: DialogPageApi = {};
	const page = await render(DialogPage, {
		systemInfo: { platform },
		props: { log, api, ...props },
	});
	return { log, api: api as Required<DialogPageApi>, ...page };
}

/** The app's rename dialog on a phone. */
export async function drawPhone(
	props: DialogPageProps = {},
	platform: "Android" | "iOS" = "Android",
): Promise<DrawnDialog & { readonly phone: Phone }> {
	return { ...(await renderDialog(props, platform)), phone: startPhone() };
}

/** The same on a desktop, with the focus on its trigger. */
export async function drawDesktop(
	props: DialogPageProps = {},
): Promise<DrawnDialog & { readonly desktop: Desktop }> {
	const page = await renderDialog(props, "macOS");
	const desktop = startDesktop();
	await desktop.focus(byId("trigger"));
	await later();
	return { ...page, desktop };
}

/** What covers the app below a modal popup in the layer of `portal`, though the app draws no backdrop. */
export const cover = (portal = "portal"): ScreenElement | undefined =>
	byId(portal).children.find(
		(element) =>
			element.attribute("event-through") === false &&
			element.attribute("data-testid") === undefined,
	);
/** Taps what covers the app. */
export const tapCover = (portal?: string): Promise<void> => userEvent.tap(cover(portal)!);
