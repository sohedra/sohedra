import { render, type Rendered } from "@sohedra/svelte-lynx/testing";
import type { ComponentProps } from "svelte";

import AppAutocomplete, {
	type AppAutocompleteApi,
} from "../components/autocomplete/fixtures/app-autocomplete.svelte";
import { startDesktop, startPhone, type Desktop, type Phone } from "./kit-focus.js";
import { byId } from "./kit-screen.js";
import { later } from "./kit-time.js";

export {
	byId,
	classesOf,
	confirm,
	fieldState,
	highlighted,
	isShown,
	items,
	tap,
	type,
	typed,
} from "./kit-combobox.js";

export type AutocompletePageProps = Partial<ComponentProps<typeof AppAutocomplete>>;

interface DrawnAutocomplete {
	/** What the app was told. */
	readonly log: string[];
	/** What the app calls on the autocomplete. */
	readonly api: Required<AppAutocompleteApi>;
	readonly rerender: Rendered<AutocompletePageProps>["rerender"];
	unmount(): void;
}

async function renderAutocomplete(props: AutocompletePageProps, platform: "Android" | "macOS") {
	const log: string[] = [];
	const api: AppAutocompleteApi = {};
	const page = await render(AppAutocomplete, {
		systemInfo: { platform },
		props: { log, api, ...props },
	});
	return { log, api: api as Required<AppAutocompleteApi>, ...page };
}

/** The app's tag field on a phone. */
export async function drawPhone(
	props: AutocompletePageProps = {},
): Promise<DrawnAutocomplete & { readonly phone: Phone }> {
	return { ...(await renderAutocomplete(props, "Android")), phone: startPhone() };
}

/** The same on a desktop, with the focus on its input, or on its trigger where the popup has the input. */
export async function drawDesktop(
	props: AutocompletePageProps = {},
): Promise<DrawnAutocomplete & { readonly desktop: Desktop }> {
	const page = await renderAutocomplete(props, "macOS");
	const desktop = startDesktop();
	await desktop.focus(byId(props.isInside ? "trigger" : "input"));
	await later();
	return { ...page, desktop };
}
