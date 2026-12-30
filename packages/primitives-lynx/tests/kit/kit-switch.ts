import { render } from "@sohedra/svelte-lynx/testing";
import type { ComponentProps } from "svelte";

import SwitchPage from "../components/switch/fixtures/switch-page.svelte";
import { startDesktop } from "./kit-focus.js";
import { byId } from "./kit-screen.js";

export type SwitchPageProps = Partial<ComponentProps<typeof SwitchPage>>;

async function renderSwitch(props: SwitchPageProps, platform: "Android" | "macOS") {
	const log: string[] = [];
	const page = await render(SwitchPage, { systemInfo: { platform }, props: { log, ...props } });
	return { log, ...page };
}

/** The app's switch on a phone. */
export const drawPhone = (props: SwitchPageProps = {}) => renderSwitch(props, "Android");

/** The app's switch on a desktop. */
export async function drawDesktop(props: SwitchPageProps = {}) {
	return { ...(await renderSwitch(props, "macOS")), desktop: startDesktop() };
}

/** What the switch shows. */
export const shown = (): string => byId("thumb").text;
