import { render } from "@sohedra/svelte-lynx/testing";
import type { ComponentProps } from "svelte";

import RadioGroupPage from "../components/radio-group/fixtures/radio-group-page.svelte";
import { isOn } from "./kit-checkbox.js";
import { startDesktop, startPhone } from "./kit-focus.js";
import { byId, isShown } from "./kit-screen.js";
import { later } from "./kit-time.js";

export type RadioGroupPageProps = Partial<ComponentProps<typeof RadioGroupPage>>;

async function renderGroup(props: RadioGroupPageProps, platform: "Android" | "macOS") {
	const log: string[] = [];
	const page = await render(RadioGroupPage, { systemInfo: { platform }, props: { log, ...props } });
	return { log, ...page };
}

/** The app's radios on a phone. */
export async function drawPhone(props: RadioGroupPageProps = {}) {
	return { ...(await renderGroup(props, "Android")), phone: startPhone() };
}

/** The app's radios on a desktop, with the focus on the one called `focused`. */
export async function drawDesktop(props: RadioGroupPageProps = {}, focused = "small") {
	const page = await renderGroup(props, "macOS");
	const desktop = startDesktop();
	await desktop.focus(byId(focused));
	await later();
	return { ...page, desktop };
}

/** The radios that show as chosen. */
export const chosen = (): string[] =>
	["small", "medium", "large"].filter((id) => isShown(id) && isOn(id));
/** The value that the app holds. */
export const value = (): string => byId("value").text;
