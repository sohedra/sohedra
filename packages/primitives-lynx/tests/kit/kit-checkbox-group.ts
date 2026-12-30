import { render } from "@sohedra/svelte-lynx/testing";
import type { ComponentProps } from "svelte";

import CheckboxGroupPage, {
	type GroupPageApi,
} from "../components/checkbox-group/fixtures/checkbox-group-page.svelte";
import { isOn, traits } from "./kit-checkbox.js";
import { startDesktop, startPhone } from "./kit-focus.js";
import { byId, classesOf, isShown } from "./kit-screen.js";

export type CheckboxGroupPageProps = Partial<ComponentProps<typeof CheckboxGroupPage>>;

async function renderGroup(props: CheckboxGroupPageProps, platform: "Android" | "macOS") {
	const log: string[] = [];
	const api: GroupPageApi = {};
	const page = await render(CheckboxGroupPage, {
		systemInfo: { platform },
		props: { log, api, ...props },
	});
	return { log, api: api as Required<GroupPageApi>, ...page };
}

/** The app's checkboxes on a phone. */
export async function drawPhone(props: CheckboxGroupPageProps = {}) {
	return { ...(await renderGroup(props, "Android")), phone: startPhone() };
}

/** The app's checkboxes on a desktop. */
export async function drawDesktop(props: CheckboxGroupPageProps = {}) {
	return { ...(await renderGroup(props, "macOS")), desktop: startDesktop() };
}

/** The value that the app holds. */
export const value = (): string => byId("value").text;
/** The toppings that show as ticked. */
export const ticked = (): string[] =>
	["ham", "olives", "corn"].filter((id) => isShown(id) && isOn(id));
/** What the checkbox for all of them shows, to the eye and to a screen reader. */
export const all = (): [string, unknown] => [
	classesOf("all").includes("ui-indeterminate") ? "some" : isOn("all") ? "all" : "none",
	traits("all"),
];
