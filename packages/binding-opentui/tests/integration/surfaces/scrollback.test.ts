import { getLinkId, parseColor, Renderable, TextAttributes, TextRenderable } from "@opentui/core";
import type { BoxRenderable, CliRenderer, OptimizedBuffer } from "@opentui/core";
import { createTestRenderer } from "@opentui/core/testing";
import type { TestRendererSetup } from "@opentui/core/testing";
import { expect, it, onTestFinished, vi } from "vitest";

import { render, writeToScrollback } from "../../../src/index.ts";

interface Commit {
	snapshot: OptimizedBuffer;
	rowColumns: number;
	startOnNewLine: boolean;
	trailingNewline: boolean;
}

async function splitFooter(width = 40): Promise<TestRendererSetup> {
	const setup = await createTestRenderer({
		width,
		height: 10,
		screenMode: "split-footer",
		footerHeight: 4,
		externalOutputMode: "capture-stdout",
		consoleMode: "disabled",
	});
	onTestFinished(() => setup.dispose());
	return setup;
}

/** What was written since the last call. */
function commits(renderer: CliRenderer): Commit[] {
	// Boundary: only OpenTUI's private queue has the styles of what it writes.
	const queue = (renderer as unknown as { externalOutputQueue: { claim(): Commit[] } })
		.externalOutputQueue;
	const claimed = queue.claim();
	onTestFinished(() => {
		for (const { snapshot } of claimed) {
			snapshot.destroy();
		}
	});
	return claimed;
}

function rows({ snapshot }: Commit): string[] {
	const text = new TextDecoder().decode(snapshot.getRealCharBytes(true));
	return text
		.trimEnd()
		.split("\n")
		.map((row) => row.trimEnd());
}

it("writes a component with its styles, links and props", async () => {
	const { renderer } = await splitFooter();
	writeToScrollback(
		renderer,
		svelte`
			<script>let { word } = $props();</script>
			<text><b fg="red">Alert</b> <a href="https://example.com/docs">{word}</a></text>
		`,
		{ props: { word: "Docs" }, width: 20 },
	);
	const [commit] = commits(renderer);
	expect(rows(commit!)).toEqual(["Alert Docs"]);
	const spans = commit!.snapshot.getSpanLines().flatMap((line) => line.spans);
	const alert = spans.find((span) => span.text.includes("Alert"))!;
	expect(alert.fg.equals(parseColor("red"))).toBe(true);
	expect(alert.attributes & TextAttributes.BOLD).toBe(TextAttributes.BOLD);
	const hasLink = commit!.snapshot.withBuffers((buffers) =>
		buffers.attributes.some((attributes) => getLinkId(attributes) > 0),
	);
	expect(hasLink).toBe(true);
});

it("tells the component the size it is drawn on, once the height is measured", async () => {
	const { renderer } = await splitFooter();
	const Size = svelte`
		<script>
			import { useRenderer, useTerminal } from "@sohedra/svelte-opentui";
			const renderer = useRenderer();
			const terminal = useTerminal();
		</script>
		<text>{renderer.width}x{renderer.height}<br />{terminal.width}x{terminal.height}</text>
	`;
	writeToScrollback(renderer, Size, { width: 12 });
	const [commit] = commits(renderer);
	expect(commit!.snapshot.height).toBe(2);
	expect(rows(commit!)).toEqual(["12x2", "12x2"]);
});

it("draws a renderable once, without another lifecycle pass after the measuring", async () => {
	const { renderer } = await splitFooter();
	let updates = 0;
	class Probe extends TextRenderable {
		protected override onUpdate(): void {
			this.content = String(++updates);
		}
	}
	const probe = (parent: { renderable: BoxRenderable }): void => {
		const child = new Probe(parent.renderable.ctx, { content: "0" });
		child.onLifecyclePass = () => void passes++;
		parent.renderable.add(child);
	};
	let passes = 0;
	let paints = 0;
	const paint = (): void => void paints++;
	writeToScrollback(
		renderer,
		svelte`
			<script>let { probe, paint } = $props();</script>
			<box renderBefore={paint} {@attach probe} />
		`,
		{ width: 1, props: { probe, paint } },
	);
	expect(rows(commits(renderer)[0]!)).toEqual(["1"]);
	// It is measured twice: the height it is first told is the terminal's.
	expect([updates, passes, paints]).toEqual([1, 2, 1]);
});

it("passes the options on, and unmounts the component without a warning", async () => {
	const { renderer } = await splitFooter();
	const warn = vi.spyOn(console, "warn");
	const log: string[] = [];
	writeToScrollback(
		renderer,
		svelte`
			<script>
				let { log } = $props();
				let label = $state("first");
				$effect(() => {
					log.push("effect");
					label = "output";
					return () => log.push("cleanup");
				});
			</script>
			<box>loose {label}<text>text</text></box>
		`,
		{ props: { log }, width: 20, rowColumns: 7, startOnNewLine: false, trailingNewline: false },
	);
	expect(log).toEqual(["effect", "cleanup"]);
	const [commit] = commits(renderer);
	expect(rows(commit!)).toEqual(["loose output", "text"]);
	expect(commit).toMatchObject({ rowColumns: 7, startOnNewLine: false, trailingNewline: false });
	await Promise.resolve();
	expect(warn).not.toHaveBeenCalled();
	warn.mockRestore();
});

it.each([{ width: Number.NaN }, { height: Number.POSITIVE_INFINITY }])(
	"refuses the size %o before the component runs",
	async (size) => {
		const { renderer } = await splitFooter();
		const ran = vi.fn();
		const Runs = svelte`<script>import { untrack } from "svelte"; let { ran } = $props(); untrack(() => ran());</script>`;
		expect(() => writeToScrollback(renderer, Runs, { props: { ran }, ...size })).toThrow(
			expect.objectContaining({ code: "scrollback_size" }),
		);
		expect(ran).not.toHaveBeenCalled();
		expect(commits(renderer)).toEqual([]);
	},
);

it.each(["start", "effect"])(
	"leaves nothing behind when the component throws in its %s",
	async (at) => {
		const { renderer } = await splitFooter();
		const registered = new Set(Renderable.renderablesByNumber.keys());
		const log: string[] = [];
		const Throws = svelte`
		<script>
			let { log, at } = $props();
			$effect.pre(() => () => log.push("destroyed"));
			$effect(() => { throw new Error("failed"); });
			const fail = () => { if (at === "start") throw new Error("failed"); };
		</script>
		<box><text>partial</text>{fail()}</box>
	`;
		expect(() => writeToScrollback(renderer, Throws, { props: { log, at } })).toThrow("failed");
		await Promise.resolve();
		expect(log).toEqual(["destroyed"]);
		expect(new Set(Renderable.renderablesByNumber.keys())).toEqual(registered);
		expect(commits(renderer)).toEqual([]);
		writeToScrollback(renderer, svelte`<text>next</text>`, { width: 4 });
		expect(rows(commits(renderer)[0]!)).toEqual(["next"]);
	},
);

it.each([
	{ when: "the height is given", options: { height: 3 }, height: 3 },
	// Each measurement adds a line, so it stops at the limit and keeps every line.
	{ when: "the height never settles", options: {}, height: 9 },
])("draws $height rows when $when", async ({ options, height }) => {
	const { renderer } = await splitFooter();
	const Lines = svelte`
		<script>
			import { useRenderer } from "@sohedra/svelte-opentui";
			const renderer = useRenderer();
			const lines = $derived(Array.from({ length: renderer.height + 1 }, (_, line) => "line " + line));
		</script>
		<text>{lines.join("\n")}</text>
	`;
	writeToScrollback(renderer, Lines, { width: 10, ...options });
	const [commit] = commits(renderer);
	expect(commit!.snapshot.height).toBe(height);
	expect(rows(commit!).at(-1)).toBe("line " + (height - 1));
});

it("continues the row the last output ended in", async () => {
	const { renderer } = await splitFooter(20);
	const options = { width: 20, startOnNewLine: false, trailingNewline: false };
	writeToScrollback(renderer, svelte`<text>12345678901234567</text>`, options);
	writeToScrollback(renderer, svelte`<text>{" located"}</text>`, options);
	const [, second] = commits(renderer);
	expect(second!.snapshot.height).toBe(2);
	expect(rows(second!).at(-1)).toContain("located");
});

it("can be written from an effect of an app, whose own effects go on", async () => {
	const { renderer } = await splitFooter();
	const app = await render(
		svelte`
			<script>
				import { getAllContexts, setContext } from "svelte";
				import { useRenderer, writeToScrollback } from "@sohedra/svelte-opentui";
				import Child from "./fixtures/reads-context.svelte";
				setContext("value", "from the app");
				const renderer = useRenderer();
				const context = getAllContexts();
				let after = $state("no");
				$effect(() => writeToScrollback(renderer, Child, { context }));
				$effect(() => { after = "yes"; });
				export const last = () => after;
			</script>
		`,
		{ renderer },
	);
	expect(commits(renderer).map(rows)).toEqual([["from the app"]]);
	const { last } = app.exports as { last(): string };
	expect(last()).toBe("yes");
});

it("writes a component that uses every hook, with the first values of a timeline", async () => {
	const { renderer } = await splitFooter();
	const Hooks = svelte`
		<script>
			import { onAnimationTick, onKey, onPaste, onSelection, useTimeline } from "@sohedra/svelte-opentui";
			const bar = $state({ x: 1 });
			for (const each of [1, 2]) {
				useTimeline({ duration: 100 }).add(bar, { x: 5, duration: 100 });
			}
			onAnimationTick(10, () => {});
			onKey(() => {});
			onPaste(() => {});
			onSelection(() => {});
		</script>
		<text>x{bar.x}</text>
	`;
	writeToScrollback(renderer, Hooks);
	expect(commits(renderer).map(rows)).toEqual([["x1"]]);
});

it("tells the component the theme and the focus of the app's terminal, where it is known", async () => {
	const { renderer } = await splitFooter();
	const Terminal = svelte`
		<script>
			import { useTerminal } from "@sohedra/svelte-opentui";
			const terminal = useTerminal();
		</script>
		<text>{JSON.stringify([terminal.themeMode, terminal.hasFocus])}</text>
	`;
	writeToScrollback(renderer, Terminal);
	const terminal = [
		"\x1b[I",
		"\x1b[?997;1n",
		"\x1b]10;rgb:ffff/ffff/ffff\x07\x1b]11;rgb:0000/0000/0000\x07",
	];
	for (const report of terminal) {
		renderer.stdin.emit("data", Buffer.from(report));
	}
	await vi.waitFor(() => expect(renderer.themeMode).toBe("dark"));
	writeToScrollback(renderer, Terminal);
	expect(commits(renderer).flatMap(rows)).toEqual(["[null,null]", '["dark",true]']);
});

it("says why a component in it can't ask the renderer for the terminal", async () => {
	const { renderer } = await splitFooter();
	const Titles = svelte`
		<script>
			import { useRenderer } from "@sohedra/svelte-opentui";
			useRenderer().setTerminalTitle("title");
		</script>
		<text>title</text>
	`;
	expect(() => writeToScrollback(renderer, Titles)).toThrow(
		expect.objectContaining({ code: "scrollback_renderer" }),
	);
});
