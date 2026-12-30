import { fireEvent, render } from "@sohedra/svelte-lynx/testing";
import type { ComponentProps } from "svelte";

import FieldPage, { type FieldPageApi } from "../components/field/fixtures/field-page.svelte";
import { startDesktop, startPhone } from "./kit-focus.js";
import { byId, classesOf, isShown } from "./kit-screen.js";

export { byId, classesOf, isShown, tap } from "./kit-screen.js";

export type FieldPageProps = Partial<ComponentProps<typeof FieldPage>>;

async function renderField(props: FieldPageProps, platform: "Android" | "iOS" | "macOS") {
	const log: string[] = [];
	const api: FieldPageApi = {};
	const page = await render(FieldPage, { systemInfo: { platform }, props: { log, api, ...props } });
	return { log, api: api as Required<FieldPageApi>, ...page };
}

/** The app's field on a phone. */
export async function drawPhone(
	props: FieldPageProps = {},
	platform: "Android" | "iOS" = "Android",
) {
	return { ...(await renderField(props, platform)), phone: startPhone() };
}

/** The app's field on a desktop. */
export async function drawDesktop(props: FieldPageProps = {}) {
	return { ...(await renderField(props, "macOS")), desktop: startDesktop() };
}

/** What the field says of itself, as its app shows it. */
export const fieldState = (): string => byId("state").text;
/** The error's words, or `null` while there is none. */
export const errorText = (id = "error"): string | null => (isShown(id) ? byId(id).text : null);
/** Those of `ids` that have the class `name`. */
export const having = (name: string, ids: readonly string[]): string[] =>
	ids.filter((id) => classesOf(id).includes(name));

/** The user goes into a text field. */
export const enter = (id = "input"): Promise<void> =>
	fireEvent(byId(id), "focus", { value: byId(id).text });
/** The text in the field is `text` now, and the user still in it, as `userEvent.type` doesn't leave them. */
export const write = (text: string, id = "input"): Promise<void> =>
	fireEvent(byId(id), "input", { value: text });
/** The user goes out of a text field that shows `text`. */
export const leave = (text: string, id = "input"): Promise<void> =>
	fireEvent(byId(id), "blur", { value: text });
/** The keyboard's confirm key, in a text field that shows `text`. */
export const confirm = (text: string, id = "input"): Promise<void> =>
	fireEvent(byId(id), "confirm", { value: text });
