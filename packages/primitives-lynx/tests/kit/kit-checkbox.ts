import { render } from "@sohedra/svelte-lynx/testing";
import type { ComponentProps } from "svelte";

import CheckboxPage from "../components/checkbox/fixtures/checkbox-page.svelte";
import { startDesktop } from "./kit-focus.js";
import { byId, classesOf } from "./kit-screen.js";

export type CheckboxPageProps = Partial<ComponentProps<typeof CheckboxPage>>;

async function renderCheckbox(props: CheckboxPageProps, platform: "Android" | "iOS" | "macOS") {
	const log: string[] = [];
	const page = await render(CheckboxPage, { systemInfo: { platform }, props: { log, ...props } });
	return { log, ...page };
}

/** The app's checkbox on a phone. */
export const drawPhone = (props: CheckboxPageProps = {}, platform: "Android" | "iOS" = "Android") =>
	renderCheckbox(props, platform);

/** The app's checkbox on a desktop. */
export async function drawDesktop(props: CheckboxPageProps = {}) {
	return { ...(await renderCheckbox(props, "macOS")), desktop: startDesktop() };
}

/** Whether a checked control says that it is on. */
export const isOn = (id = "checkbox"): boolean => classesOf(id).includes("ui-checked");
/** What a screen reader is told of a control. */
export const traits = (id = "checkbox"): unknown => byId(id).attribute("accessibility-traits");
