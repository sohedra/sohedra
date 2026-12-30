import { fireEvent, render } from "@sohedra/svelte-lynx/testing";
import type { ComponentProps } from "svelte";

import PasswordPage from "../components/password-field/fixtures/password-page.svelte";
import { startDesktop, startPhone } from "./kit-focus.js";
import { byId } from "./kit-screen.js";

export { byId, classesOf, isShown, tap } from "./kit-screen.js";

export type PasswordPageProps = Partial<ComponentProps<typeof PasswordPage>>;

async function renderPassword(props: PasswordPageProps, platform: "Android" | "macOS") {
	const log: string[] = [];
	const page = await render(PasswordPage, { systemInfo: { platform }, props: { log, ...props } });
	return { log, ...page };
}
/** The app's password in a form on a phone, with what the app was told in `log`. */
export async function drawPhone(props: PasswordPageProps = {}) {
	return { ...(await renderPassword(props, "Android")), phone: startPhone() };
}
/** The same on a desktop, with the focus on its input. */
export async function drawDesktop(props: PasswordPageProps = {}) {
	const page = await renderPassword(props, "macOS");
	const desktop = startDesktop();
	await desktop.focus(byId("input"));
	return { ...page, desktop };
}

/** Whether the password shows as it is: Lynx draws the text of its `password` type as dots. */
export const isRevealed = (): boolean => byId("input").attribute("type") === "text";
export const password = (): string => byId("input").text;
/** What the field says of itself, such as "touched dirty". */
export const fieldState = (): string => byId("state").text;
/** The user changes the text to `text`, and stays in the field. */
export const edit = (text: string): Promise<void> =>
	fireEvent(byId("input"), "input", {
		value: text,
		selectionStart: text.length,
		selectionEnd: text.length,
	});
