import { fireEvent, render, type ScreenElement } from "@sohedra/svelte-lynx/testing";
import type { ComponentProps } from "svelte";

import CodePage from "../components/otp-field/fixtures/code-page.svelte";
import { startDesktop, startPhone } from "./kit-focus.js";
import { byId } from "./kit-screen.js";

export { byId, classesOf, isShown, tap } from "./kit-screen.js";

export type CodePageProps = Partial<ComponentProps<typeof CodePage>>;

async function renderCode(props: CodePageProps, platform: "Android" | "iOS" | "macOS") {
	const log: string[] = [];
	const page = await render(CodePage, { systemInfo: { platform }, props: { log, ...props } });
	return { log, ...page };
}
/** The app's code in a form on a phone, with what the app was told in `log`. */
export async function drawPhone(
	props: CodePageProps = {},
	platform: "Android" | "iOS" = "Android",
) {
	return { ...(await renderCode(props, platform)), phone: startPhone() };
}
/** The same on a desktop, with the focus in the code. */
export async function drawDesktop(props: CodePageProps = {}) {
	const page = await renderCode(props, "macOS");
	const desktop = startDesktop();
	await desktop.focus(field());
	return { ...page, desktop };
}

/** The one text field over the slots. */
export const field = (): ScreenElement => byId("root").children.at(-1)!;
/** The slots, which `screen` leaves out: the text field speaks for them. */
export const slots = (): ScreenElement[] =>
	byId("root").children.filter((each) => String(each.attribute("class")).includes("slot"));
/** What the slots show, with `_` for an empty one. */
export const shown = (): string =>
	slots()
		.map((slot) => slot.text || "_")
		.join("");
/** The place of the slot that takes the next character, or -1. */
export const active = (): number =>
	slots().findIndex((slot) => String(slot.attribute("class")).includes("ui-active"));
export const value = (): string => byId("value").text;
/** What the field says of itself, such as "touched dirty". */
export const fieldState = (): string => byId("state").text;

/** Lynx tells of the text that the field has now. */
export const enter = (text: string, inputType: "normal" | "paste" = "normal"): Promise<void> =>
	fireEvent(field(), "input", {
		value: text,
		selectionStart: text.length,
		selectionEnd: text.length,
		inputType,
	});
/** The user adds `text` where the caret is, after the code: typed, or pasted as one. */
export async function type(text: string): Promise<void> {
	for (const character of text) {
		await enter(field().text + character);
	}
}
export const paste = (text: string): Promise<void> => enter(field().text + text, "paste");
export const deleteLast = (): Promise<void> => enter(field().text.slice(0, -1));
