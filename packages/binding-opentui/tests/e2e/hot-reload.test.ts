import { spawn } from "node:child_process";
import path from "node:path";
import { setTimeout as sleep } from "node:timers/promises";

import { describe, expect, it, onTestFinished } from "vitest";

import { withSwap } from "../../src/build/component-swap.ts";
import { appFolder, writeFiles } from "../helpers/app-folder.ts";
import { BUN, environment, NODE, packageFolder } from "../helpers/processes.ts";
import type { Runtime } from "../helpers/processes.ts";

const DEV_SERVER = path.join(packageFolder, "tests/e2e/fixtures/dev-server.ts");
const VITE: Runtime = { ...NODE, name: "Vite's dev server", args: NODE.args.slice(0, 2) };
const BUN_HOT: Runtime = { ...BUN, name: "Bun --hot", args: ["--hot", ...BUN.args] };

/** Vite takes two changes of a file within 50 ms for one, and drops the second. */
const BETWEEN_SAVES = 100;
/** Shorter than a test's own limit, whose message doesn't say what the app wrote. */
const PATIENCE = 20_000;

const installed = (...hosts: Runtime[]): Runtime[] =>
	hosts.filter(({ command }) => command !== null);

interface RunningApp {
	/** Writes files of the app, as an editor does. */
	save(files: Record<string, string>): void;
	/**
	 * Waits until it writes what `pattern` matches, after what the call before waited for. A save can
	 * follow at once.
	 */
	writes(pattern: RegExp | string): Promise<string>;
}

/** Starts an app's `main.ts` with hot reload on. */
function startApp(host: Runtime, files: Record<string, string>): RunningApp {
	const folder = appFolder({
		"package.json": JSON.stringify({ type: "module" }),
		"svelte.config.js": "export default { compilerOptions: { hmr: true } };",
		...files,
	});
	const entry = host === VITE ? [DEV_SERVER, folder] : ["main.ts"];
	const running = spawn(host.command!, [...host.args, ...entry], {
		cwd: folder,
		env: environment,
		stdio: ["pipe", "pipe", "pipe"],
	});
	onTestFinished(() => void running.kill("SIGKILL"));
	let written = "";
	let savedAt = 0;
	let wake = (): void => {};
	const add = (data: Buffer): void => {
		written += data.toString();
		wake();
	};
	running.stdout.on("data", add);
	running.stderr.on("data", add);
	running.on("exit", () => wake());
	/** Where the first match of `pattern` ends in what was written; null while there is none. */
	const endOf = (pattern: RegExp | string): number | null => {
		const found = typeof pattern === "string" ? pattern : (pattern.exec(written)?.[0] ?? null);
		if (found === null || !written.includes(found)) return null;
		return written.indexOf(found) + found.length;
	};
	return {
		save(changed) {
			writeFiles(folder, changed);
			savedAt = Date.now();
		},
		async writes(pattern) {
			const deadline = Date.now() + PATIENCE;
			for (;;) {
				const end = endOf(pattern);
				if (end !== null) {
					await sleep(savedAt + BETWEEN_SAVES - Date.now());
					const until = written.slice(0, end);
					written = written.slice(end);
					return until;
				}
				if (running.exitCode !== null) throw new Error(`It ended:\n${written}`);
				const left = deadline - Date.now();
				if (left <= 0) throw new Error(`It never wrote ${String(pattern)}, but:\n${written}`);
				await new Promise<void>((resolve) => {
					const timer = setTimeout(resolve, left);
					wake = () => {
						clearTimeout(timer);
						resolve();
					};
				});
			}
		},
	};
}

/** An app that writes each new frame on a line, and does something else first when `before` says so. */
const mainWith = (before: string): string => `
	import { createTestRenderer } from "@opentui/core/testing";
	import { render } from "@sohedra/svelte-opentui";
	import App from "./App.svelte";
	${before}

	const { renderer, renderOnce, captureCharFrame } = await createTestRenderer({ width: 20, height: 9 });
	await render(App, { renderer });
	let shown = "";
	const timer = setInterval(async () => {
		if (renderer.isDestroyed) return clearInterval(timer);
		await renderOnce();
		const lines = captureCharFrame().split("\\n").map((line) => line.trimEnd());
		const frame = lines.filter(Boolean).join("|");
		if (frame !== shown) process.stdout.write(frame + "\\n");
		shown = frame;
	}, 10);
`;

const child = (text: string, script = ""): string =>
	`<script>let { name } = $props(); ${script}</script>\n<text>${text}</text>`;

const FILES = {
	"main.ts": mainWith(""),
	"App.svelte": `
		<script>
			import Child from "./Child.svelte";
			import Other from "./Other.svelte";
			const id = String(Math.random()).slice(2, 8);
		</script>
		<text>id {id}</text>
		<Child name="child" />
		<Other />
	`,
	"Child.svelte": child("{name} one"),
	"Other.svelte": "<text>other one</text>",
};

describe.each(installed(NODE, BUN, BUN_HOT, VITE))("on $name", (host) => {
	it("a component whose file changed is swapped, and the rest keeps its state", async () => {
		const app = startApp(host, FILES);
		const id = /id \d+/.exec(await app.writes(/id \d+\|child one\|other one\n/))![0];

		app.save({ "Child.svelte": child("{name} two</b>") });
		const mistake = await app.writes("Child.svelte:2:");
		expect(mistake).toContain("attempted to close an element that was not open");
		// Bun shows the lines around the place an error was made: here the author's, not ours.
		expect(mistake).not.toContain("new Error(");

		app.save({ "Child.svelte": child("{name} three") });
		await app.writes(`${id}|child three|other one\n`);
		app.save({ "Child.svelte": child("{name} four") });
		await app.writes(`${id}|child four|other one\n`);
	}, 30_000);

	it("a version that throws while it starts is taken back", async () => {
		const app = startApp(host, FILES);
		await app.writes("|child one|other one\n");
		const mistakes = [
			child("{name.a.b}"),
			child("{#if name}{name.a.b}{/if}"),
			child("bad", "$effect(() => void name.a.b);"),
			child("bad", "$effect.pre(() => void name.a.b);"),
			child("bad", 'import { onMount } from "svelte"; onMount(() => name.a.b);'),
		];
		for (const [index, mistake] of mistakes.entries()) {
			app.save({ "Child.svelte": mistake });
			// One error for each mistake: the version before threw none of its own.
			expect((await app.writes("TypeError")).match(/TypeError/g)).toHaveLength(1);
			// The version before is on the screen still, and so is what comes after it.
			app.save({ "Other.svelte": `<text>other ${index}</text>` });
			await app.writes(new RegExp(`child \\w+\\|other ${index}\n`));
			app.save({ "Child.svelte": child(`{name} good${index}`) });
			await app.writes(`|child good${index}|other ${index}\n`);
		}
	}, 30_000);

	it("an error long after a swap is the app's own", async () => {
		const other = `
			<script>
				$effect(() => () => process.stderr.write("the app ends\\n"));
			</script>
			<text>other one</text>
		`;
		const app = startApp(host, { ...FILES, "Other.svelte": other });
		await app.writes("|child one|other one\n");
		const later = `
			let count = $state(0);
			$effect(() => {
				const timer = setTimeout(() => count++, 100);
				return () => clearTimeout(timer);
			});
			$effect(() => {
				if (count > 0) throw new Error("later");
			});
		`;
		app.save({ "Child.svelte": child("{name} two", later) });
		await app.writes("|child two|other one\n");
		await app.writes("the app ends");
		expect(await app.writes(/rror: later/)).not.toContain("|child one|");
	}, 30_000);
});

describe.each(installed(BUN_HOT, VITE))(
	"on $name, a change in a file that is no component",
	(host) => {
		// Written past OpenTUI, which has the output and the console of a real terminal's app.
		const App = (text: string): string => `
		<script>
			import { writeSync } from "node:fs";
			let { name } = $props();
			$effect(() => {
				writeSync(2, name + " shows ${text}\\n");
				return () => writeSync(2, name + " ends ${text}\\n");
			});
		</script>
		<text>${text}</text>
	`;
		const main = (word: string, renderer: string): string => `
		import { createCliRenderer } from "@opentui/core";
		import { createTestRenderer } from "@opentui/core/testing";
		import { writeSync } from "node:fs";
		import { render } from "@sohedra/svelte-opentui";
		import App from "./App.svelte";

		const other = await createTestRenderer({ width: 20, height: 9 });
		await render(App, { renderer: other.renderer, props: { name: "second" } });
		await render(App, { renderer: ${renderer}, props: { name: "first" } });
		writeSync(2, "both run ${word}\\n");
	`;

		it.each(["{}", "await createCliRenderer()"])(
			"runs the program again on the terminal of the one before, with renderer: %s",
			async (renderer) => {
				const app = startApp(host, { "main.ts": main("one", renderer), "App.svelte": App("a") });
				// The second app of a program leaves the first alone.
				expect(await app.writes("both run one")).not.toContain("ends");

				app.save({ "main.ts": main("two", renderer) });
				const again = await app.writes("both run two");
				expect(again.match(/(first|second) (ends|shows) a/g)?.toSorted()).toEqual([
					"first ends a",
					"first shows a",
					"second ends a",
					"second shows a",
				]);
				expect(again.indexOf("first ends")).toBeLessThan(again.indexOf("first shows"));

				app.save({ "App.svelte": App("b") });
				await app.writes("first shows b");
			},
			30_000,
		);
	},
);

describe.each(installed(NODE, BUN))("on $name", (host) => {
	it("a change in a file that is no component asks for a restart", async () => {
		const app = startApp(host, {
			...FILES,
			"main.ts": mainWith('import "./lib/word.ts"; import "./state.svelte.ts";'),
			"lib/word.ts": 'export const word: string = "one";',
			"state.svelte.ts": "export const shared = $state({ text: 'one' });",
		});
		await app.writes("|child one|other one\n");
		app.save({ "lib/word.ts": 'export const word: string = "two";' });
		await app.writes("word.ts changed, but the running app still has the version before.");
		app.save({ "state.svelte.ts": "export const shared = $state({ text: 'two' });" });
		await app.writes("state.svelte.ts changed, but");
		app.save({ "Child.svelte": child("{name} two") });
		expect(await app.writes("|child two|other one\n")).not.toContain("changed, but");
	}, 30_000);

	it("a component that failed is tried again when a file it imports is mended", async () => {
		const app = startApp(host, FILES);
		await app.writes("|child one|other one\n");
		const using = (file: string): string =>
			child("{name} {value}", `import { value } from "${file}";`);

		app.save({ "lib/New.svelte": "<text>bad</b>" });
		app.save({ "Child.svelte": child("{name} <New />", 'import New from "./lib/New.svelte";') });
		await app.writes("New.svelte:1:");
		app.save({ "lib/New.svelte": "<b>new</b>" });
		await app.writes("|child new|other one\n");

		app.save({
			"lib/a.svelte.ts": "export const value = $state(;",
			"Child.svelte": using("./lib/a.svelte.ts"),
		});
		await app.writes(/a\.svelte\.ts:1/);
		app.save({ "lib/a.svelte.ts": "export const value: string = 'mended';" });
		expect(await app.writes("|child mended|other one\n")).not.toContain("Start the app again");

		app.save({ "lib/b.ts": "export const value = ;", "Child.svelte": using("./lib/b.ts") });
		await app.writes(/export const value = ;/);
		app.save({ "lib/b.ts": "export const value: string = 'too';" });
		expect(await app.writes("|child too|other one\n")).not.toContain("Start the app again");
	}, 30_000);

	it("what a <script module> exports asks for a restart when it changed", async () => {
		const withLabel = (label: string, text: string): string =>
			`<script module>export const label = "${label}"; export const f = () => {};</script><text>${text}</text>`;
		const app = startApp(host, {
			...FILES,
			"main.ts": mainWith('import { label } from "./Other.svelte"; console.log(label);'),
			"Other.svelte": withLabel("a", "other one"),
		});
		await app.writes("|child one|other one\n");
		app.save({ "Other.svelte": withLabel("a", "other two") });
		await app.writes("|child one|other two\n");
		app.save({ "Other.svelte": withLabel("b", "other three") });
		const told = await app.writes(/Other\.svelte changed what its <script module> exports/);
		expect(told.match(/changed what/g)).toHaveLength(1);
	}, 30_000);
});

it("says so when Svelte's code for hot reload is not what the binding knows", () => {
	expect(() => withSwap("export default App;")).toThrow(
		expect.objectContaining({ code: "hot_reload_code" }),
	);
});
