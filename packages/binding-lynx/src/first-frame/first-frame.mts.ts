import type { Component } from "svelte";
import { render } from "svelte/server";

import { ROOT_ID } from "../elements/ops.ts";
import { drawnOps, readMarkup } from "./markup.ts";

/** The first frame of `component`, the app's server copy: what Svelte's server renders of it. */
export function drawFirstFrame(
	component: Component<Record<string, unknown>>,
	props: Record<string, unknown>,
): { readonly ops: readonly unknown[]; readonly markup: string } {
	const markup = renderedMarkup(component, props);
	return { ops: drawnOps(readMarkup(markup, ROOT_ID + 1).root), markup };
}

/** The component's markup; empty when it awaits something outside a `pending` snippet's boundary. */
function renderedMarkup(
	component: Component<Record<string, unknown>>,
	props: Record<string, unknown>,
): string {
	try {
		return render(component, { props, transformError: failedWith }).body;
	} catch (error) {
		if (isAwait(error)) return "";
		throw error;
	}
}

/** What a `<svelte:boundary>` gives its `failed` snippet. An `await` in it hasn't failed. */
function failedWith(error: unknown): unknown {
	if (isAwait(error)) throw error;
	return error;
}

/** Whether Svelte threw because the app awaits, which a frame drawn at once can't wait for. */
function isAwait(error: unknown): boolean {
	return error instanceof Error && error.message.includes("await_invalid");
}
