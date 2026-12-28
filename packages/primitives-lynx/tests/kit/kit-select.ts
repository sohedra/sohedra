import {
	fireEvent,
	render,
	screen,
	userEvent,
	type Rendered,
	type ScreenElement,
} from "@sohedra/svelte-lynx/testing";
import type { ComponentProps } from "svelte";

import SelectFilterable from "../components/select/fixtures/select-filterable.svelte";
import SelectInField from "../components/select/fixtures/select-in-field.svelte";
import SelectInPopup from "../components/select/fixtures/select-in-popup.svelte";
import SelectOwned, {
	type OwnedSelectApi,
} from "../components/select/fixtures/select-owned.svelte";
import SelectPage, { type PageApi } from "../components/select/fixtures/select-page.svelte";
import { startDesktop, startPhone, typeIn, type Desktop, type Phone } from "./kit-focus.js";
import { later } from "./kit-time.js";

export type SelectPageProps = Partial<ComponentProps<typeof SelectPage>>;

export const byId = (id: string): ScreenElement => screen.getByTestId(id);
export const tap = (id: string): Promise<void> => userEvent.tap(byId(id));
export const isShown = (id: string): boolean => screen.queryAllByTestId(id).length > 0;
export const classesOf = (id: string): string[] => String(byId(id).attribute("class")).split(" ");

const all = (element: ScreenElement): ScreenElement[] => [
	element,
	...element.children.flatMap((child) => all(child)),
];
/** Lynx lays the items out, one under another, as it also does once the app has moved one. */
export async function layOutItems(): Promise<void> {
	for (const [index, label] of items().entries()) {
		await fireEvent.layout(byId(label), { left: 0, top: index * 44, width: 300, height: 44 });
	}
}
/** The labels of the items shown, or of those with a class, in their order. */
export function items(className = "item"): string[] {
	if (!isShown("popup")) return [];
	return all(byId("popup"))
		.map((element) => ({
			label: String(element.attribute("data-testid")),
			classes: String(element.attribute("class")).split(" "),
		}))
		.filter(({ classes }) => classes.includes("item") && classes.includes(className))
		.map(({ label }) => label);
}
export const selected = (): string[] => items("ui-selected");
export const highlighted = (): string[] => items("ui-highlighted");

interface DrawnSelect {
	/** What the app was told. */
	readonly log: string[];
	/** What the app calls on the select. */
	readonly api: Required<PageApi>;
	readonly rerender: Rendered<SelectPageProps>["rerender"];
	unmount(): void;
}

async function renderSelect(props: SelectPageProps, platform: "Android" | "iOS" | "macOS") {
	const log: string[] = [];
	const api: PageApi = {};
	const page = await render(SelectPage, {
		systemInfo: { platform },
		props: { log, api, ...props },
	});
	return { log, api: api as Required<PageApi>, ...page };
}

/** The app's select on a phone. */
export async function drawPhone(
	props: SelectPageProps = {},
	platform: "Android" | "iOS" = "Android",
): Promise<DrawnSelect & { readonly phone: Phone }> {
	return { ...(await renderSelect(props, platform)), phone: startPhone() };
}

/** The app's select on a desktop, with the focus on its trigger. */
export async function drawDesktop(
	props: SelectPageProps = {},
): Promise<DrawnSelect & { readonly desktop: Desktop }> {
	const page = await renderSelect(props, "macOS");
	const desktop = startDesktop();
	await desktop.focus(byId("trigger"));
	await later();
	return { ...page, desktop };
}

/** The overlay a popup is drawn in, which a phone's Back asks to close. */
export function overlayOf(id: string): ScreenElement {
	let at: ScreenElement | null = byId(id);
	while (at && at.tag !== "overlay") {
		at = at.parent;
	}
	return at!;
}

/** Android's Back, which only the overlay on top hears. */
export const goBack = (id = "popup"): Promise<void> => fireEvent(overlayOf(id), "requestclose");

/**
 * What covers the rest of the app while a modal select is open, and so takes a tap outside its popup, on
 * its trigger too.
 */
export const cover = (): ScreenElement | undefined =>
	byId("portal").children.find(
		(element) =>
			element.attribute("event-through") === false &&
			element.attribute("data-testid") === undefined,
	);
/** Taps outside the popup of a modal select. */
export const tapOutside = (): Promise<void> => userEvent.tap(cover()!);

/** A select whose app keeps `open` and the value itself. */
export async function drawOwned(
	props: Partial<ComponentProps<typeof SelectOwned>> = {},
	platform: "Android" | "macOS" = "Android",
) {
	const log: string[] = [];
	const api: OwnedSelectApi = {};
	const page = await render(SelectOwned, {
		systemInfo: { platform },
		props: { log, api, ...props },
	});
	return { log, api: api as Required<OwnedSelectApi>, ...page };
}

/** The app's select in a panel over a page, which is open. */
export async function drawInPanel(
	props: Partial<ComponentProps<typeof SelectInPopup>> = {},
	platform: "Android" | "iOS" | "macOS" = "Android",
) {
	const log: string[] = [];
	const page = await render(SelectInPopup, {
		systemInfo: { platform },
		props: { log, ...props },
	});
	await tap("panel-trigger");
	return { log, ...page };
}

export type FilterableProps = Partial<ComponentProps<typeof SelectFilterable>>;

/** The app's country select with a search field, on a phone. */
export async function drawFilterable(
	props: FilterableProps = {},
	platform: "Android" | "iOS" | "macOS" = "Android",
) {
	const log: string[] = [];
	const page = await render(SelectFilterable, {
		systemInfo: { platform },
		props: { log, ...props },
	});
	return { log, ...page };
}
/** The same on a desktop, with the focus on its trigger. */
export async function drawFilterableDesktop(props: FilterableProps = {}) {
	const page = await drawFilterable(props, "macOS");
	const desktop = startDesktop();
	await desktop.focus(byId("trigger"));
	await later();
	return { ...page, desktop };
}
/** The user has `text` in the search field, typed a letter at a time after what they keep of the old one. */
export async function search(text: string): Promise<void> {
	const field = byId("input");
	if (!text.startsWith(field.text)) {
		await userEvent.clear(field);
	}
	await typeIn(field, text.slice(field.text.length));
}
/** What the search field shows. */
export const searched = (): string => byId("input").text;

export type SelectFieldProps = Partial<ComponentProps<typeof SelectInField>>;

/** The app's select in a field of a form. */
export async function drawField(
	props: SelectFieldProps = {},
	platform: "Android" | "macOS" = "Android",
) {
	const log: string[] = [];
	const page = await render(SelectInField, { systemInfo: { platform }, props: { log, ...props } });
	return { log, ...page };
}
/** What the field says of itself, such as "touched dirty". */
export const fieldState = (): string => byId("state").text;
