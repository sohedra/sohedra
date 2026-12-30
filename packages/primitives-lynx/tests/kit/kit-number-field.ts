import { fireEvent, render, type Rendered } from "@sohedra/svelte-lynx/testing";
import type { ComponentProps } from "svelte";

import NumberFieldInForm from "../components/number-field/fixtures/number-field-in-form.svelte";
import NumberFieldPage, {
	type NumberPageApi,
} from "../components/number-field/fixtures/number-field-page.svelte";
import { startDesktop, startPhone, type Desktop, type Phone } from "./kit-focus.js";
import { byId } from "./kit-screen.js";
import { later } from "./kit-time.js";

export { byId, classesOf, isShown, tap } from "./kit-screen.js";

export type NumberPageProps = Partial<ComponentProps<typeof NumberFieldPage>>;
export type NumberFormProps = Partial<ComponentProps<typeof NumberFieldInForm>>;

interface DrawnNumberField {
	/** What the app was told: changes as `6 increment-press`, commits as `done 6 increment-press`. */
	readonly log: string[];
	readonly api: Required<NumberPageApi>;
	readonly rerender: Rendered<NumberPageProps>["rerender"];
	unmount(): void;
}

async function renderPage(props: NumberPageProps, platform: "Android" | "iOS" | "macOS") {
	const log: string[] = [];
	const api: NumberPageApi = {};
	const page = await render(NumberFieldPage, {
		systemInfo: { platform },
		props: { log, api, ...props },
	});
	return { log, api: api as Required<NumberPageApi>, ...page };
}

/** The app's amount on a phone. */
export async function drawPhone(
	props: NumberPageProps = {},
	platform: "Android" | "iOS" = "Android",
): Promise<DrawnNumberField & { readonly phone: Phone }> {
	return { ...(await renderPage(props, platform)), phone: startPhone() };
}

/** The same on a desktop, with the focus on its input. */
export async function drawDesktop(
	props: NumberPageProps = {},
): Promise<DrawnNumberField & { readonly desktop: Desktop }> {
	const page = await renderPage(props, "macOS");
	const desktop = startDesktop();
	if (props.hasInput !== false) {
		await desktop.focus(byId("input"));
	}
	return { ...page, desktop };
}

/** The app's amount in a field of a form. */
export async function drawForm(
	props: NumberFormProps = {},
	platform: "Android" | "macOS" = "Android",
) {
	const log: string[] = [];
	const page = await render(NumberFieldInForm, {
		systemInfo: { platform },
		props: { log, ...props },
	});
	return { log, ...page };
}

/** The app's value, and what the input shows. */
export const value = (): string => byId("value").text;
export const shown = (): string => byId("input").text;
/** What the field says of itself, such as "touched dirty". */
export const fieldState = (): string => byId("state").text;

const enter = (text: string, inputType: "normal" | "paste") =>
	fireEvent(byId("input"), "input", {
		value: text,
		selectionStart: text.length,
		selectionEnd: text.length,
		inputType,
	});
/** The user adds `text`, a letter at a time, and stays in the field. */
export async function type(text: string): Promise<void> {
	for (const character of text) {
		await enter(shown() + character, "normal");
	}
}
/** The user changes the text to `text` with one key. */
export const edit = (text: string): Promise<void> => enter(text, "normal");
/** Lynx tells of the text that the field has now, with what was pasted in it. */
export const paste = (text: string): Promise<void> => enter(text, "paste");
/** The user leaves the field. */
export const leave = (): Promise<void> =>
	fireEvent(byId("input"), "blur", { value: byId("input").text });

/** A finger that holds a stepper for `ms`. */
export async function hold(id: string, ms: number): Promise<void> {
	await fireEvent(byId(id), "touchstart");
	await later(ms);
}
/** It goes up, which Lynx also takes for a tap if it was still. */
export async function letGo(id: string): Promise<void> {
	await fireEvent(byId(id), "touchend");
	await fireEvent(byId(id), "tap");
}
