import { flushSync } from "svelte";

import { compiled } from "./compile.ts";
import type { SourceFiles } from "./compile.ts";
import { TestEngine } from "./engine.ts";
import type { TestElement } from "./engine.ts";
import { reactiveProps } from "./props.svelte.ts";
import { joinThreads } from "./threads.ts";
import type { Threads } from "./threads.ts";

const IMPORT = `import { DefaultScrollGesture, ExclusiveGesture, FlingGesture, fontScale, globalProps, host, initData, innerHeight, innerWidth, keyboard, LongPressGesture, mainThreadRef, mount, NativeGesture, page, PanGesture, RaceGesture, runOnBackground, runOnMainThread, SimultaneousGesture, TapGesture, unmount } from "@sohedra/svelte-lynx";`;
const PROPS = "let { a = 0, b = 0, user = null, rows = [], shown = true, log } = $props();";

/** A patch as the background sent it. */
export interface Patch {
	readonly run: number;
	readonly ops: readonly unknown[];
	readonly dataUpdated?: boolean;
	readonly notStarted?: boolean;
}

export interface AppPageSetup {
	/** The props of the main thread's copy, when they differ. */
	readonly mainProps?: Record<string, unknown>;
	/** What `<script module>` holds. */
	readonly module?: string;
	/** Components the page imports, as `./<name>`. */
	readonly files?: SourceFiles;
	/** Leaves the background's page to `threads.startBackground`. */
	readonly startsLate?: boolean;
	readonly initData?: Record<string, unknown>;
	/** How many of the first patches throw as they are sent. */
	readonly failsToSend?: number;
}

/**
 * An app of one page, built as the binding's build does and run on both threads. Its script has every
 * name an app imports from the binding, and the props `PROPS` unless it takes its own.
 */
export class AppPage {
	readonly engine: TestEngine = new TestEngine();
	readonly threads: Threads;
	/** Every patch the background sent. */
	readonly patches: Patch[] = [];
	/** The background's props: `update` changes them. */
	readonly props: Record<string, unknown>;

	constructor(
		markup: string,
		script = "",
		props: Record<string, unknown> = {},
		setup: AppPageSetup = {},
	) {
		const { mainProps = props, module, files, failsToSend = 0, ...how } = setup;
		const ownProps = script.includes("$props()") ? "" : PROPS;
		const scripts =
			module === undefined
				? `<script>\n${IMPORT}\n${ownProps}\n${script}\n</script>`
				: `<script module>\n${IMPORT}\n${module}\n</script>\n<script>\n${ownProps}\n${script}\n</script>`;
		const sources = { ...files, "Page.svelte": `${scripts}\n\n${markup}` };
		this.props = reactiveProps({ ...props });
		this.threads = joinThreads({
			...how,
			engine: this.engine,
			App: compiled(sources, "client", { asBuilt: true }),
			props: this.props,
			ServerApp: compiled(sources, "server", { asBuilt: true }),
			serverProps: mainProps,
			send: (params, deliver) => {
				// Boundary: the background's page wrote the patch as JSON.
				this.patches.push(JSON.parse(params.data) as Patch);
				if (this.patches.length <= failsToSend) throw new Error("not sent");
				deliver(params);
			},
		});
	}

	/** Has the engine render the page, and the background send its first patch. */
	start(): this {
		this.threads.renderPage();
		flushSync();
		this.threads.sendNow();
		return this;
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

	/** Has the background take the page over, and lets both threads answer. */
	async takenOver(): Promise<void> {
		this.threads.releaseToBackground();
		await this.answered();
	}

	/** Lets each thread's calls reach the other, and their answers come back. */
	async answered(): Promise<void> {
		for (let turns = 0; turns < 3; turns++) {
			flushSync();
			this.threads.sendNow();
			await turn();
		}
	}

	/** What the user sees in the field. */
	text(id: string): string | undefined {
		return this.byId(id).field?.text;
	}

	/** What main-thread functions wrote on the element. */
	title(id: string): unknown {
		return this.byId(id).attributes.get("title");
	}

	/** Puts `count` rows of the page's list on screen, from the `first`. */
	async scrollTo(first: number, count: number): Promise<void> {
		this.engine.find(({ tag }) => tag === "list")?.list?.scrollTo(first, count);
		this.engine.__FlushElementTree(this.engine.page, {});
		this.threads.runFrame();
		await this.answered();
	}

	/** Each text on screen, in order. */
	texts(): string[] {
		return [...this.engine.markup().matchAll(/<text[^>]*>([^<]*)/g)].map(([, text]) => text ?? "");
	}

	get errors(): string[] {
		const { background, mainThread } = this.threads.reported;
		return [...background, ...mainThread].map(String);
	}
}

/** An app's page with both threads running. */
export function pageOf(...app: ConstructorParameters<typeof AppPage>): AppPage {
	return new AppPage(...app).start();
}

/** An app's page before the background has it: its first frame is drawn and takes taps. */
export function drawnPage(...app: ConstructorParameters<typeof AppPage>): AppPage {
	const page = new AppPage(...app);
	page.threads.holdToBackground();
	page.threads.renderPage();
	return page;
}

/** Lets what waits for a promise run. */
export const turn = (): Promise<void> => new Promise((resolve) => setTimeout(resolve, 0));
