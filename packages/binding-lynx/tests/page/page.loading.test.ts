import { afterEach, describe, expect, it } from "@rstest/core";
import { flushSync } from "svelte";
import type { Component } from "svelte";

import { compiled, inAsyncMode } from "../kit/kit-compile.ts";
import { TestEngine } from "../kit/kit-engine.ts";
import { endThreads, joinThreads } from "../kit/kit-threads.ts";

afterEach(endThreads);

const Late = compiled({ "Page.svelte": "<text>late</text>" }, "client");

/** An `import()` that ends as the test says. */
class Import {
	private readonly loaded: Promise<{ readonly default: Component }>;
	private resolve: ((module: { readonly default: Component }) => void) | undefined;
	private reject: ((error: Error) => void) | undefined;

	constructor() {
		this.loaded = new Promise((resolve, reject) => {
			this.resolve = resolve;
			this.reject = reject;
		});
	}

	load(): Promise<{ readonly default: Component }> {
		return this.loaded;
	}

	arrive(): void {
		this.resolve?.({ default: Late });
	}

	fail(error: Error): void {
		this.reject?.(error);
	}
}

/** The page's text on screen: first as the main thread alone drew it, then at each call. */
function loadingPage(markup: string, load: Import["load"]) {
	const files = { "Page.svelte": `<script>const { load } = $props();</script>${markup}` };
	const engine = new TestEngine();
	const threads = joinThreads({
		engine,
		App: compiled(files, "client", { async: true }),
		ServerApp: compiled(files, "server", { async: true }),
		props: { load },
		// The main thread's `import()` never settles.
		serverProps: { load: () => new Promise(() => {}) },
	});
	const text = (): string => {
		flushSync();
		threads.sendNow();
		return engine.markup().replaceAll(/<[^>]*>/g, "");
	};
	threads.holdToBackground();
	threads.renderPage();
	const firstFrame = text();
	threads.releaseToBackground();
	return { firstFrame, text, threads };
}

const AWAIT_BLOCK = `
	{#await load()}<text>loading</text>
	{:then { default: Late }}<Late />
	{:catch error}<text>{error.message}</text>{/await}
`;
const BOUNDARY = `
	<svelte:boundary>
		{const Late = $derived((await load()).default)}
		<Late />
		{#snippet pending()}<text>loading</text>{/snippet}
		{#snippet failed(error)}<text>{error.message}</text>{/snippet}
	</svelte:boundary>
`;

describe.each([
	["{#await}", AWAIT_BLOCK],
	["a boundary with pending and failed", BOUNDARY],
])("A lazy component in %s", (_, markup) => {
	it("shows the loading state from the first frame, then the component", async () => {
		await inAsyncMode(async () => {
			const late = new Import();
			const { firstFrame, text, threads } = loadingPage(markup, () => late.load());
			expect(firstFrame).toBe("loading");
			expect(text()).toBe("loading");

			late.arrive();
			await expect.poll(text).toBe("late");
			expect(threads.reported).toEqual({ background: [], mainThread: [] });
			endThreads();
		});
	});

	it("shows why the component didn't load", async () => {
		await inAsyncMode(async () => {
			const late = new Import();
			const { text, threads } = loadingPage(markup, () => late.load());
			late.fail(new Error("no bundle"));
			await expect.poll(text).toBe("no bundle");
			expect(threads.reported).toEqual({ background: [], mainThread: [] });
			endThreads();
		});
	});
});

it("A boundary's failed snippet can load the component again", async () => {
	await inAsyncMode(async () => {
		const tries = [new Import(), new Import()];
		let count = 0;
		const { text } = loadingPage(
			BOUNDARY.replace("failed(error)", "failed(error, reset)").replace(
				"{error.message}",
				"{error.message}{void setTimeout(reset, 0)}",
			),
			() => tries[count++]!.load(),
		);
		tries[0]?.fail(new Error("no bundle"));
		await expect.poll(() => count).toBe(2);
		tries[1]?.arrive();
		await expect.poll(text).toBe("late");
		endThreads();
	});
});
