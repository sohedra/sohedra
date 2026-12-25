import { spawn } from "node:child_process";
import type { ChildProcess } from "node:child_process";
import { once } from "node:events";
import path from "node:path";

import { expect, it, onTestFinished } from "vitest";

import { withHotReload } from "../../src/build/hot-reload.ts";
import { appFolder, writeFiles } from "../helpers/app-folder.ts";
import { BUN, environment, NODE, packageFolder } from "../helpers/processes.ts";
import type { Runtime } from "../helpers/processes.ts";

const child = (text: string): string =>
	`<script>let { name } = $props();</script>\n<text>${text}</text>`;

const FILES = {
	"package.json": JSON.stringify({ type: "module" }),
	"main.ts": `
		import { createTestRenderer } from "@opentui/core/testing";
		import { render } from "@sohedra/opentui";
		import App from "./App.svelte";

		const setup = await createTestRenderer({ width: 20, height: 5 });
		await render(App, { renderer: setup.renderer });
		let shown = "";
		setInterval(async () => {
			await setup.renderOnce();
			const lines = setup.captureCharFrame().split("\\n").map((line) => line.trimEnd());
			const frame = lines.filter(Boolean).join("|");
			if (frame !== shown) console.log(frame);
			shown = frame;
		}, 10);
	`,
	"App.svelte": `
		<script>
			import Child from "./Child.svelte";
			import { word } from "./lib/word.ts";
			import { shared } from "./state.svelte.ts";
			let mounts = $state(0);
			$effect.pre(() => {
				mounts = Math.random();
			});
		</script>
		<text>{mounts}</text>
		<Child name="child" />
		<text>{shared.text}{word}</text>
	`,
	"Child.svelte": child("{name} one"),
	"lib/word.ts": 'export const word: string = "";',
	"state.svelte.ts": "export const shared = $state({ text: 'end' });",
};

const HMR = "export default { compilerOptions: { hmr: true } };";

const VITE: Runtime = {
	name: "Vite's dev server",
	command: NODE.command,
	args: [...NODE.args.slice(0, 2), path.join(packageFolder, "tests/e2e/fixtures/dev-server.ts")],
};

const WITH_HMR = { ...FILES, "svelte.config.js": HMR };

const HOSTS = [
	{ host: NODE, folder: appFolder(WITH_HMR), entry: "main.ts" },
	{ host: BUN, folder: appFolder(WITH_HMR), entry: "main.ts" },
	{
		host: { ...BUN, name: "Bun --hot", args: ["--hot", ...BUN.args] },
		folder: appFolder(FILES),
		entry: "main.ts",
	},
	{ host: VITE, folder: appFolder(FILES), entry: "." },
];

/** A child that imports another component, from a folder of its own. */
const PARENT = `
	<script>
		import New from "./new/New.svelte";
		let { name } = $props();
	</script>
	<text>{name} five</text>
	<New />
`;

/** Waits until the process has written `text`, and returns all it wrote. */
async function output(running: ChildProcess, written: string[], text: string): Promise<string> {
	while (!written.join("").includes(text)) {
		if (running.exitCode !== null) throw new Error(`It ended:\n${written.join("")}`);
		await Promise.race([once(running.stdout!, "data"), once(running.stderr!, "data")]);
	}
	return written.join("");
}

it.each(HOSTS.filter(({ host }) => host.command !== null))(
	"$host.name swaps a component whose file changed, and keeps the rest",
	async ({ host, folder, entry }) => {
		const running = spawn(host.command!, [...host.args, entry], { cwd: folder, env: environment });
		onTestFinished(() => void running.kill("SIGKILL"));
		const written: string[] = [];
		running.stdout.on("data", (data: Buffer) => written.push(data.toString()));
		running.stderr.on("data", (data: Buffer) => written.push(data.toString()));

		const first = await output(running, written, "child one|end\n");
		const [parent] = /0\.\d+/.exec(first)!;

		writeFiles(folder, { "Child.svelte": child("{name} two</b>") });
		const mistake = await output(running, written, "Child.svelte:2:");
		expect(mistake).toContain("attempted to close an element that was not open");
		// Bun shows the lines around the place an error was made: here the author's, not ours.
		expect(mistake).not.toContain("new Error(");

		writeFiles(folder, { "Child.svelte": child("{name} three") });
		await output(running, written, `${parent}|child three|end\n`);

		writeFiles(folder, { "Child.svelte": child("{name} four") });
		await output(running, written, `${parent}|child four|end\n`);

		// The rest is ours to do on Node.js and Bun; Vite does its own.
		if (host === VITE) return;
		writeFiles(folder, { "new/New.svelte": "<text>bad</b>", "Child.svelte": PARENT });
		await output(running, written, "New.svelte:1:");
		writeFiles(folder, { "new/New.svelte": "<text>new</text>" });
		await output(running, written, `${parent}|child five|new|end\n`);

		const throwing = "<script>const list = undefined; list.at(0);</script>";
		writeFiles(folder, { "Child.svelte": throwing });
		await output(running, written, "TypeError");
		writeFiles(folder, { "Child.svelte": child("{name} six") });
		await output(running, written, `${parent}|child six|end\n`);

		writeFiles(folder, { "state.svelte.ts": "export const shared = $state({ text: 'done' });" });
		await output(running, written, "state.svelte.ts changed");

		writeFiles(folder, { "lib/word.ts": 'export const word: string = "new";' });
		await output(running, written, "word.ts changed");
		writeFiles(folder, { "Child.svelte": child("{name} seven") });
		// Bun has run the app again, which ends hot reload.
		const isRunAgain = host.args.includes("--hot");
		const seven = isRunAgain ? "Child.svelte changed" : `${parent}|child seven|end\n`;
		await output(running, written, seven);
	},
	30_000,
);

it("says so when Svelte's code for hot reload is not what the loaders know", () => {
	expect(() => withHotReload("export default App;", "App.svelte")).toThrow(
		expect.objectContaining({ code: "hot_reload_code" }),
	);
});
