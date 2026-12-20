import { flushSync } from "svelte";

import { compiled } from "./kit-compile.ts";
import type { SourceFiles } from "./kit-compile.ts";
import { TestEngine } from "./kit-engine.ts";
import type { TestElement } from "./kit-engine.ts";
import { reactiveProps } from "./kit-props.svelte.ts";
import { joinThreads } from "./kit-threads.ts";
import type { Threads } from "./kit-threads.ts";

/** A page on both threads, built from `files` as the binding's build does. */
export class FunctionsPage {
	readonly engine: TestEngine = new TestEngine();
	readonly threads: Threads;
	private readonly props: Record<string, unknown>;
	/** How many patches the background sent. */
	patches = 0;

	constructor(
		files: SourceFiles,
		props: Record<string, unknown>,
		mainProps: Record<string, unknown> = props,
		startsLate = false,
	) {
		this.props = reactiveProps({ ...props });
		this.threads = joinThreads({
			engine: this.engine,
			App: compiled(files, "client", { asBuilt: true }),
			props: this.props,
			ServerApp: compiled(files, "server", { asBuilt: true }),
			serverProps: mainProps,
			startsLate,
			send: (params, deliver) => {
				this.patches++;
				deliver(params);
			},
		});
	}

	/** Changes props and sends what that changed. */
	update(changes: Record<string, unknown>): void {
		Object.assign(this.props, changes);
		flushSync();
		this.threads.sendNow();
	}

	byId(id: string): TestElement {
		const found = this.engine.find((element) => element.id === id);
		if (found === undefined) throw new Error(`No element has the id ${id}.`);
		return found;
	}

	/** Taps the element; the background gets its handlers' names once the main thread's have run. */
	tap(id: string): void {
		for (const { handlerName, data } of this.engine.deliver(this.byId(id), "tap", {})) {
			this.threads.publishEvent(handlerName, data);
		}
	}

	/** The user leaves `text` in the field; the background hears of it with `heard`. */
	type(id: string, text: string, caret?: number): void {
		this.engine.type(this.byId(id), text, caret);
	}

	/** The background gets the events of fields and animations so far. */
	heard(): void {
		for (const { handlerName, data } of this.engine.ownEvents.splice(0)) {
			this.threads.publishEvent(handlerName, data);
		}
	}

	/** What the user sees in the field. */
	text(id: string): string | undefined {
		return this.byId(id).field?.text;
	}

	/** What the functions wrote on the element. */
	title(id: string): unknown {
		return this.byId(id).attributes.get("title");
	}

	get errors(): string[] {
		const { background, mainThread } = this.threads.reported;
		return [...background, ...mainThread].map(String);
	}
}

export const DATA: string =
	"let { a = 0, b = 0, user = null, rows = [], shown = true, log } = $props();";

/** A page with both threads running; `script` comes after the props. */
export function pageOf(
	markup: string,
	script = "",
	props: Record<string, unknown> = {},
	mainProps?: Record<string, unknown>,
): FunctionsPage {
	const files = { "Page.svelte": `<script>\n${DATA}\n${script}\n</script>\n\n${markup}` };
	const page = new FunctionsPage(files, props, mainProps);
	page.threads.renderPage();
	flushSync();
	page.threads.sendNow();
	return page;
}

export const IMPORT: string = `import { mainThreadRef, runOnBackground, runOnMainThread } from "@sohedra/lynx-next";`;

/** A page as `pageOf` makes it, whose script has the binding's functions. */
export function callsPage(
	markup: string,
	script = "",
	props: Record<string, unknown> = {},
	mainProps?: Record<string, unknown>,
): FunctionsPage {
	return pageOf(markup, `${IMPORT}\n${script}`, props, mainProps);
}

/** The page before the background has it: its first frame is drawn and takes taps. */
export function drawnPage(
	markup: string,
	script: string,
	props: Record<string, unknown> = {},
	mainProps?: Record<string, unknown>,
): FunctionsPage {
	const page = new FunctionsPage(
		{ "Page.svelte": `<script>\n${IMPORT}\n${DATA}\n${script}\n</script>\n\n${markup}` },
		props,
		mainProps,
	);
	page.threads.holdToBackground();
	page.threads.renderPage();
	return page;
}

/** Has the background take the page over, and lets both threads answer. */
export async function takenOver(page: FunctionsPage): Promise<void> {
	page.threads.releaseToBackground();
	await answered(page);
}

/** Lets each thread's calls reach the other, and their answers come back. */
export async function answered(page: FunctionsPage): Promise<void> {
	for (let turns = 0; turns < 3; turns++) {
		flushSync();
		page.threads.sendNow();
		await turn();
	}
}

/** Lets what waits for a promise run. */
export const turn = (): Promise<void> => new Promise((resolve) => setTimeout(resolve, 0));
