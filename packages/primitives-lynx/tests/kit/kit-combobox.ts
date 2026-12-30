import {
	fireEvent,
	render,
	userEvent,
	type Rendered,
	type ScreenElement,
} from "@sohedra/svelte-lynx/testing";
import type { ComponentProps } from "svelte";

import ComboboxInField from "../components/combobox/fixtures/combobox-in-field.svelte";
import ComboboxPage, { type PageApi } from "../components/combobox/fixtures/combobox-page.svelte";
import { startDesktop, startPhone, typeIn, type Desktop, type Phone } from "./kit-focus.js";
import { byId } from "./kit-screen.js";
import { later } from "./kit-time.js";

export { byId, classesOf, goBack, isShown, overlayOf, tap } from "./kit-screen.js";

export type ComboboxPageProps = Partial<ComponentProps<typeof ComboboxPage>>;

const classesOn = (element: ScreenElement): string[] =>
	String(element.attribute("class")).split(" ");
function shown(element: ScreenElement): ScreenElement[] {
	if (element.style("display") === "none") return [];
	return [element, ...element.children.flatMap((child) => shown(child))];
}
/** The names of what the screen shows with all of these classes. */
function classed(...classes: string[]): string[] {
	let root = byId("page");
	while (root.parent) {
		root = root.parent;
	}
	return shown(root)
		.filter((element) => classes.every((name) => classesOn(element).includes(name)))
		.map((element) => String(element.attribute("data-testid")));
}
/** The names of the items shown, in their order. */
export const items = (): string[] => classed("item");
export const highlighted = (): string[] => classed("item", "ui-highlighted");
export const selected = (): string[] => classed("item", "ui-selected");
/** The values that have a chip, in their order. */
export const chips = (): string[] => classed("chip").map((name) => name.replace("chip ", ""));
/** The text in the input. */
export const typed = (): string => byId("input").text;

/** Lynx lays the items out, one under another, as it also does once the app has moved one. */
export async function layOutItems(): Promise<void> {
	for (const [index, name] of items().entries()) {
		await fireEvent.layout(byId(name), { left: 0, top: index * 44, width: 300, height: 44 });
	}
}

interface DrawnCombobox {
	/** What the app was told. */
	readonly log: string[];
	/** What the app calls on the combobox. */
	readonly api: Required<PageApi>;
	readonly rerender: Rendered<ComboboxPageProps>["rerender"];
	unmount(): void;
}

async function renderCombobox(props: ComboboxPageProps, platform: "Android" | "iOS" | "macOS") {
	const log: string[] = [];
	const api: PageApi = {};
	const page = await render(ComboboxPage, {
		systemInfo: { platform },
		props: { log, api, ...props },
	});
	return { log, api: api as Required<PageApi>, ...page };
}

/** The app's city field on a phone. */
export async function drawPhone(
	props: ComboboxPageProps = {},
	platform: "Android" | "iOS" = "Android",
): Promise<DrawnCombobox & { readonly phone: Phone }> {
	return { ...(await renderCombobox(props, platform)), phone: startPhone() };
}

/** The same on a desktop, with the focus on its input, or on its trigger where the popup has the input. */
export async function drawDesktop(
	props: ComboboxPageProps = {},
): Promise<DrawnCombobox & { readonly desktop: Desktop }> {
	const page = await renderCombobox(props, "macOS");
	const desktop = startDesktop();
	await desktop.focus(byId(props.isInside || props.hasInput === "open" ? "trigger" : "input"));
	await later();
	return { ...page, desktop };
}

/** The user has `text` in the input: goes on from the old one a letter at a time, or empties it first. */
export async function type(text: string): Promise<void> {
	const field = byId("input");
	if (!text.startsWith(field.text)) {
		await userEvent.clear(field);
	}
	await typeIn(field, text.slice(field.text.length));
}
/** The keyboard's confirm key. */
export const confirm = (): Promise<void> =>
	fireEvent(byId("input"), "confirm", { value: byId("input").text });

/** What covers the rest of the app while a modal combobox is open, and so takes a tap outside it. */
export const cover = (): ScreenElement | undefined =>
	byId("portal").children.find(
		(element) =>
			element.attribute("event-through") === false &&
			element.attribute("data-testid") === undefined,
	);

export type ComboboxFieldProps = Partial<ComponentProps<typeof ComboboxInField>>;

/** The app's combobox in a field of a form. */
export async function drawField(
	props: ComboboxFieldProps = {},
	platform: "Android" | "macOS" = "Android",
) {
	const log: string[] = [];
	const page = await render(ComboboxInField, {
		systemInfo: { platform },
		props: { log, ...props },
	});
	return { log, ...page };
}
/** What the field says of itself, such as "touched dirty". */
export const fieldState = (): string => byId("state").text;
