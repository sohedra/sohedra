import { render, userEvent } from "@sohedra/svelte-lynx/testing";
import type { ComponentProps } from "svelte";

import type { FormActions, FormSubmitEventDetails } from "../../src/index.js";
import FormPage from "../components/form/fixtures/form-page.svelte";
import { startDesktop, startPhone } from "./kit-focus.js";
import { byId, tap } from "./kit-screen.js";

export type FormPageProps = Partial<ComponentProps<typeof FormPage>>;

async function renderForm(props: FormPageProps, platform: "Android" | "macOS") {
	const log: string[] = [];
	const details: FormSubmitEventDetails[] = [];
	const api: Partial<FormActions> = {};
	const page = await render(FormPage, {
		systemInfo: { platform },
		props: { log, api, details, ...props },
	});
	return { log, details, api: api as FormActions, ...page };
}

/** The app's form on a phone. */
export async function drawPhone(props: FormPageProps = {}) {
	return { ...(await renderForm(props, "Android")), phone: startPhone() };
}

/** The app's form on a desktop. */
export async function drawDesktop(props: FormPageProps = {}) {
	return { ...(await renderForm(props, "macOS")), desktop: startDesktop() };
}

/** Gives every field a value that the form takes, and forgets what the app was told of it. */
export async function fill(log: string[]): Promise<void> {
	await userEvent.type(byId("name"), "Ada");
	await tap("terms");
	log.length = 0;
}
