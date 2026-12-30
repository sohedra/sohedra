import {
	fireEvent,
	hostApp,
	render,
	type Rendered,
	type ScreenElement,
} from "@sohedra/svelte-lynx/testing";
import type { ComponentProps } from "svelte";

import SliderInForm from "../components/slider/fixtures/slider-in-form.svelte";
import SliderPage from "../components/slider/fixtures/slider-page.svelte";
import { startDesktop, startPhone, type Desktop, type Phone, type Place } from "./kit-focus.js";
import { byId } from "./kit-screen.js";

export { byId, classesOf, isShown, tap } from "./kit-screen.js";

export type SliderPageProps = Partial<ComponentProps<typeof SliderPage>>;
export type SliderFormProps = Partial<ComponentProps<typeof SliderInForm>>;

/** Where the control starts on the page, along either axis, how long it is and its thumbs are. */
const START = 100;
const LENGTH = 200;
const THUMB = 20;

const box = (left: number, top: number, width: number, height: number) => ({
	left,
	top,
	width,
	height,
	right: left + width,
	bottom: top + height,
});

/** Where Lynx draws a thumb: at its style's part of the control, moved back by part of itself. */
function boxOfThumb(thumb: ScreenElement) {
	const side = ["left", "right", "bottom"].find((name) => thumb.style(name) !== undefined)!;
	// A vertical one has a `left` too, in the middle of the control.
	const start = thumb.style("bottom") === undefined ? side : "bottom";
	const along = (Number.parseFloat(thumb.style(start)!) / 100) * LENGTH;
	const [, ...moves] = thumb.style("transform")!.split(/[(,]/);
	const back = Math.abs(Number.parseFloat(moves[start === "bottom" ? 1 : 0]!)) / 100;
	const near = along - back * THUMB;
	const from = START + (start === "left" ? near : LENGTH - near - THUMB);
	return start === "bottom" ? box(START, from, THUMB, THUMB) : box(from, START, THUMB, THUMB);
}

/** Lynx lays the slider out as its styles say. */
export function startLayout(): void {
	hostApp.answer("boundingClientRect", (_params, element) =>
		String(element.attribute("data-testid")).startsWith("thumb")
			? boxOfThumb(element)
			: box(START, START, LENGTH, LENGTH),
	);
}

interface DrawnSlider {
	/** What the app was told: changes as `25 drag 0`, commits as `done 25 drag`. */
	readonly log: string[];
	readonly rerender: Rendered<SliderPageProps>["rerender"];
	unmount(): void;
}

async function renderPage(props: SliderPageProps, platform: "Android" | "macOS") {
	const log: string[] = [];
	const page = await render(SliderPage, { systemInfo: { platform }, props: { log, ...props } });
	startLayout();
	return { log, ...page };
}

/** The app's volume on a phone. */
export async function drawPhone(
	props: SliderPageProps = {},
): Promise<DrawnSlider & { readonly phone: Phone }> {
	return { ...(await renderPage(props, "Android")), phone: startPhone() };
}

/** The same on a desktop, with the focus on its first thumb. */
export async function drawDesktop(
	props: SliderPageProps = {},
): Promise<DrawnSlider & { readonly desktop: Desktop }> {
	const page = await renderPage(props, "macOS");
	const desktop = startDesktop();
	await desktop.focus(byId("thumb-0"));
	return { ...page, desktop };
}

/** The app's volume in a field of a form. */
export async function drawForm(
	props: SliderFormProps = {},
	platform: "Android" | "macOS" = "Android",
) {
	const log: string[] = [];
	const page = await render(SliderInForm, { systemInfo: { platform }, props: { log, ...props } });
	startLayout();
	return { log, ...page };
}

/** What the slider shows, and the app's value. */
export const shown = (): string => byId("shown").text;
export const value = (): string => byId("value").text;
/** What the field says of itself, such as "touched dirty". */
export const fieldState = (): string => byId("state").text;

/** The place `percent` of the way from the control's left, or from its top. */
export const at = (percent: number): Place => ({
	x: START + (percent / 100) * LENGTH,
	y: START + (percent / 100) * LENGTH,
});

/** A finger on the element `id` at a place along the control. It stays that element's wherever it goes. */
export const finger = (
	event: "touchstart" | "touchmove" | "touchend" | "touchcancel",
	percent: number,
	id = "control",
): Promise<void> => fireEvent(byId(id), event, at(percent));

/** A finger that goes down at the first place, over the next ones, and up at the last. */
export async function swipe(places: readonly number[], id = "control"): Promise<void> {
	const [first, ...rest] = places;
	await finger("touchstart", first!, id);
	for (const place of rest) {
		await finger("touchmove", place, id);
	}
	await finger("touchend", places.at(-1)!, id);
}
