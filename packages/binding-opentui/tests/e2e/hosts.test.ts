import { readFileSync } from "node:fs";
import { SourceMap } from "node:module";
import type { SourceMapPayload } from "node:module";
import path from "node:path";

import { describe, expect, it } from "vitest";

import { appFolder, writeFiles } from "../helpers/app-folder.ts";
import { BUN, NODE, packageFolder, run } from "../helpers/processes.ts";

const PRINT_FRAME = `
	await setup.renderOnce();
	const lines = setup.captureCharFrame().split("\\n").map((line) => line.trimEnd());
	console.log(lines.filter(Boolean).join("|"));
	await app.unmount();
	await setup.dispose();
`;

const app = appFolder({
	"package.json": JSON.stringify({
		type: "module",
		dependencies: { "@opentui/core": "*", "@sohedra/svelte-opentui": "*", badge: "*" },
	}),
	"src/App.svelte": `
		<script lang="ts">
			import { Badge } from "badge";
			import Dot from "badge/parts/Dot";
			import { counter } from "./counter.svelte.ts?v=2";
			let { Extra }: { Extra: any } = $props();
		</script>
		<text>
			count
			{counter.count}
		</text>
		<Badge label="new"><Dot /></Badge>
		<Extra name="app" />
	`,
	"src/counter.svelte.ts": "export const counter: { count: number } = $state({ count: 1 });",
	"src/main.ts": `
		import { createTestRenderer } from "@opentui/core/testing";
		import { render } from "@sohedra/svelte-opentui";
		import App from "./App.svelte";

		const setup = await createTestRenderer({ width: 20, height: 5 });
		const plugin = process.argv[2] ? await import(process.argv[2]) : null;
		const props = { Extra: plugin?.default };
		const app = await render(App, { renderer: setup.renderer, props });
		${PRINT_FRAME}
	`,
	"src/host.ts": `
		import "@sohedra/svelte-opentui/bun";
		import { shareRuntimeModules } from "@sohedra/svelte-opentui/runtime-modules";

		shareRuntimeModules();
		await import("./main.ts");
	`,
	"src/share.ts": `
		import { shareRuntimeModules } from "@sohedra/svelte-opentui/runtime-modules";

		shareRuntimeModules({ extra: { added: true } });
		if (!(await import("extra")).added) throw new Error("extra is not shared");
		await import("./main.ts");
	`,
	"src/highlight.ts": `
		import { createTestRenderer } from "@opentui/core/testing";
		import { render } from "@sohedra/svelte-opentui";
		import Code from "./Code.svelte";

		const setup = await createTestRenderer({ width: 20, height: 5 });
		const app = await render(Code, { renderer: setup.renderer });
		const isRed = () => setup.captureSpans().lines[0].spans.some(({ fg }) => fg.toString() === "rgba(1.00, 0.00, 0.00, 1.00)");
		const end = Date.now() + 10_000;
		while (!isRed() && Date.now() < end) {
			await new Promise((resolve) => setTimeout(resolve, 10));
			await setup.renderOnce();
		}
		console.log(isRed() ? "colored" : "plain");
		await app.unmount();
		await setup.dispose();
		process.exit();
	`,
	"src/Code.svelte": `
		<script>
			import { RGBA, SyntaxStyle } from "@opentui/core";
			import { useRenderer } from "@sohedra/svelte-opentui";

			const red = { fg: RGBA.fromHex("#ff0000") };
			const syntaxStyle = SyntaxStyle.fromStyles({ keyword: red }, useRenderer().nativeScene);
		</script>
		<code content="const a = 1;" filetype="javascript" {syntaxStyle} width={20} height={1} />
	`,
	"build.ts": `
		import { opentui } from "@sohedra/svelte-opentui/bun";

		await Bun.build({
			entrypoints: ["src/host.ts"],
			compile: { outfile: "dist/app" },
			plugins: [opentui()],
		});
	`,
	"vite.config.ts": `
		import { opentui } from "@sohedra/svelte-opentui/vite";

		export default { plugins: [opentui()], build: { ssr: "src/main.ts" } };
	`,
});

// A package as svelte-package makes it, with a component in Svelte 4's syntax and with CSS.
writeFiles(path.join(app, "node_modules/badge"), {
	"package.json": JSON.stringify({
		name: "badge",
		type: "module",
		exports: { ".": { svelte: "./index.js" }, "./parts/*": { svelte: "./parts/*.svelte" } },
		peerDependencies: { svelte: "*" },
	}),
	"index.js": 'export { default as Badge } from "./Badge.svelte";',
	"Badge.svelte": `
		<script>
			export let label;
			$: shown = label.toUpperCase();
		</script>
		<box class="badge" class:wide={true}><text>[{shown}<slot />]</text></box>
		<style>
			.badge { color: red; }
		</style>
	`,
	"parts/Dot.svelte": "<b>.</b>",
});

const COPY = JSON.stringify({
	type: "module",
	exports: { ".": "./index.js", "./*": "./index.js" },
});

// What an app loads from another folder, with copies of its own of what the app has.
const plugin = appFolder({
	"package.json": JSON.stringify({ type: "module" }),
	"plugin/index.ts": 'export { default } from "./Clock.svelte";',
	"plugin/Clock.svelte": `
		<script lang="ts">
			import { CliRenderer } from "@opentui/core";
			import { useRenderer } from "@sohedra/svelte-opentui";
			import { onMount } from "svelte";
			let { name }: { name: string } = $props();
			const renderer = useRenderer();
			const width = renderer instanceof CliRenderer ? renderer.width : "none";
			let isMounted = $state(false);
			onMount(() => {
				isMounted = true;
			});
		</script>
		<text>clock {name} {width} {isMounted}</text>
	`,
	"plugin/node_modules/svelte/package.json": COPY,
	"plugin/node_modules/svelte/index.js": 'throw new Error("a second Svelte");',
	"plugin/node_modules/@opentui/core/package.json": COPY,
	"plugin/node_modules/@opentui/core/index.js": "export class CliRenderer {}",
	"plugin/node_modules/@sohedra/svelte-opentui/package.json": COPY,
	"plugin/node_modules/@sohedra/svelte-opentui/index.js": 'throw new Error("a second binding");',
});
const pluginFile = path.join(plugin, "plugin/index.ts");

const FRAME = "count 1|[NEW.]\n";
const FRAME_WITH_PLUGIN = "count 1|[NEW.]|clock app 20 true\n";

describe("an app with a Svelte package and a plugin from another folder", () => {
	// Started in another folder, where nothing says which packages and options the app has.
	const main = path.join(app, "src/main.ts");

	it("runs from its files on Node.js", () => {
		const result = run(NODE.command!, [...NODE.args, main, pluginFile], { cwd: plugin });
		expect(result).toEqual({ status: 0, stdout: FRAME_WITH_PLUGIN, errors: [] });
	}, 30_000);

	it.runIf(BUN.command)(
		"runs from its files on Bun",
		() => {
			const result = run(BUN.command!, [...BUN.args, main, pluginFile], { cwd: plugin });
			expect(result).toEqual({ status: 0, stdout: FRAME_WITH_PLUGIN, errors: [] });
		},
		30_000,
	);

	it.each([NODE, BUN].filter(({ command }) => command !== null))(
		"runs from its files on $name with the entry of a bundle, which shares the modules",
		({ command, args }) => {
			const result = run(command!, [...args, "src/share.ts", pluginFile], { cwd: app });
			expect(result).toEqual({ status: 0, stdout: FRAME_WITH_PLUGIN, errors: [] });
		},
		30_000,
	);

	it.each([NODE, BUN].filter(({ command }) => command !== null))(
		"has the syntax colors of OpenTUI's worker on $name",
		({ command, args }) => {
			const result = run(command!, [...args, "src/highlight.ts"], { cwd: app });
			expect(result).toEqual({ status: 0, stdout: "colored\n", errors: [] });
		},
		30_000,
	);

	it.runIf(BUN.command)(
		"runs as an executable that Bun compiled",
		() => {
			const build = run(BUN.command!, ["build.ts"], { cwd: app });
			expect(build).toMatchObject({ status: 0, errors: [] });
			const result = run(path.join(app, "dist/app"), [pluginFile], { cwd: plugin });
			expect(result).toEqual({ status: 0, stdout: FRAME_WITH_PLUGIN, errors: [] });
		},
		30_000,
	);

	it("runs as a bundle that Vite built", () => {
		// Without Node's notice that `stripTypeScriptTypes` is experimental.
		const vite = ["--disable-warning=ExperimentalWarning", "node_modules/vite/bin/vite.js"];
		const build = run(NODE.command!, [...vite, "build"], { cwd: app });
		expect(build).toMatchObject({ status: 0, errors: [] });
		// No loader: the bundle has all it needs but OpenTUI's core.
		const flags = NODE.args.slice(0, 2);
		const result = run(NODE.command!, [...flags, "dist/main.js"], { cwd: app });
		expect(result).toEqual({ status: 0, stdout: FRAME, errors: [] });
	}, 30_000);
});

it("an installed app with the loader in its bundle reads no config of the current folder", () => {
	const project = appFolder({
		"package.json": JSON.stringify({
			name: "another-terminal-app",
			type: "module",
			dependencies: { "@sohedra/svelte-opentui": "*" },
		}),
		"svelte.config.js": 'throw new Error("the config of another project");',
	});
	writeFiles(app, {
		"src/cli.ts": `
			import "@sohedra/svelte-opentui/node";
			import { shareRuntimeModules } from "@sohedra/svelte-opentui/runtime-modules";

			shareRuntimeModules();
			await import("./main.ts");
		`,
		"cli.config.ts": `
			import { opentui } from "@sohedra/svelte-opentui/vite";

			const outDir = ${JSON.stringify(path.join(project, "node_modules/cli/dist"))};
			export default { plugins: [opentui()], build: { ssr: "src/cli.ts", outDir } };
		`,
	});
	writeFiles(project, {
		"node_modules/cli/package.json": JSON.stringify({ name: "cli", type: "module" }),
	});
	const vite = ["--disable-warning=ExperimentalWarning", "node_modules/vite/bin/vite.js"];
	const build = run(NODE.command!, [...vite, "build", "--config", "cli.config.ts"], { cwd: app });
	expect(build).toMatchObject({ status: 0 });
	const args = [...NODE.args.slice(0, 2), "node_modules/cli/dist/cli.js", pluginFile];
	const result = run(NODE.command!, args, { cwd: project });
	expect(result).toEqual({ status: 0, stdout: FRAME_WITH_PLUGIN, errors: [] });
}, 30_000);

it("shareRuntimeModules() on Node.js adds to what an earlier call shared", () => {
	writeFiles(app, {
		"share.ts": `
			import { shareRuntimeModules } from "@sohedra/svelte-opentui/runtime-modules";

			shareRuntimeModules({ one: { a: 1 } });
			shareRuntimeModules({ two: { b: 2 } });
			const names = ["one", "two"];
			const [{ a }, { b }] = await Promise.all(names.map((name) => import(name)));
			console.log(a, b);
		`,
	});
	const result = run(NODE.command!, [...NODE.args, "share.ts"], { cwd: app });
	expect(result).toEqual({ status: 0, stdout: "1 2\n", errors: [] });
}, 30_000);

describe("a mistake of the build", () => {
	it("in `vite build` without build.ssr says what to set", () => {
		writeFiles(app, {
			"browser.config.ts": `
				import { opentui } from "@sohedra/svelte-opentui/vite";

				export default { plugins: [opentui()] };
			`,
		});
		const args = ["node_modules/vite/bin/vite.js", "build", "--config", "browser.config.ts"];
		const { status, errors } = run(NODE.command!, args, { cwd: app });
		expect(status).toBe(1);
		expect(errors.join("\n")).toContain('build: { ssr: "src/main.ts" }');
	}, 30_000);
});

it.runIf(BUN.command)(
	"a bundle of Bun.build has its mode, the options it was given, and OpenTUI's core outside",
	() => {
		writeFiles(app, {
			"src/mode.ts": `
				import { RGBA } from "@opentui/core";
				import { choice } from "choice";
				import { isBrowser, mode } from "./mode.svelte.ts";

				console.log(mode, isBrowser, choice, WORD, typeof RGBA);
			`,
			"src/mode.svelte.ts": `
				export const mode: string = process.env.NODE_ENV;
				export const isBrowser: boolean = process.browser === true;
			`,
			"build-mode.ts": `
				import { opentui } from "@sohedra/svelte-opentui/bun";

				await Bun.build({
					entrypoints: ["src/mode.ts"],
					outdir: "dist",
					plugins: [opentui()],
					conditions: "mine",
					define: { WORD: '"defined"' },
				});
			`,
			"node_modules/choice/package.json": JSON.stringify({
				exports: { mine: "./mine.js", default: "./other.js" },
			}),
			"node_modules/choice/mine.js": 'export const choice = "mine";',
			"node_modules/choice/other.js": 'export const choice = "other";',
		});
		const build = run(BUN.command!, ["build-mode.ts"], { cwd: app });
		expect(build).toMatchObject({ status: 0, errors: [] });
		const result = run(BUN.command!, ["dist/mode.js"], { cwd: app });
		const stdout = "production false mine defined function\n";
		expect(result).toEqual({ status: 0, stdout, errors: [] });
		const bundle = readFileSync(path.join(app, "dist/mode.js"), "utf8");
		expect(bundle).toMatch(/from ?"@opentui\/core"/);
	},
	30_000,
);

it.runIf(BUN.command)(
	"the map of a rune module on Bun leads to its file, not into another",
	() => {
		const compile = path.join(packageFolder, "src/build/compile.ts");
		writeFiles(app, {
			"map.ts": `
			import { compileFile } from ${JSON.stringify(compile)};

			const source = "type A = number;\\nexport const a: A = 1;";
			const { code, map } = compileFile(source, { filename: "/app/a.svelte.ts" });
			console.log(JSON.stringify({ lines: code.split("\\n").length, map }));
		`,
		});
		const { stdout } = run(BUN.command!, ["map.ts"], { cwd: app });
		const { lines, map } = JSON.parse(stdout) as { lines: number; map: SourceMapPayload };
		expect(map.sourcesContent).toEqual(["type A = number;\nexport const a: A = 1;"]);
		for (let line = 0; line < lines; line++) {
			const place = new SourceMap(map).findEntry(line, 0);
			expect(place).toMatchObject({ generatedLine: line, originalLine: 0, originalColumn: 0 });
		}
	},
	30_000,
);

it.each([NODE, BUN].filter(({ command }) => command !== null))(
	"a mistake in the TypeScript of a rune module has its file on $name",
	({ name, command, args }) => {
		writeFiles(app, {
			"src/bad.ts": 'import "./bad.svelte.ts";',
			"src/bad.svelte.ts": "export let a = $state<number>(;",
		});
		const { errors } = run(command!, [...args, "src/bad.ts"], { cwd: app });
		// Node.js knows only the line.
		const place = name === "Bun" ? "1:31" : "1";
		expect(errors).toContain(`  at ${path.join(app, "src/bad.svelte.ts")}:${place}`);
	},
	30_000,
);

describe("in development", () => {
	const files = {
		"package.json": JSON.stringify({ type: "module", main: "main.ts" }),
		"svelte.config.js": `
			export default {
				compilerOptions: {
					experimental: { async: true },
					warningFilter: ({ code }) => code !== "non_reactive_update",
				},
			};
		`,
		"main.ts": `
			import { createTestRenderer } from "@opentui/core/testing";
			import { render } from "@sohedra/svelte-opentui";
			import App from "./App.svelte";

			const setup = await createTestRenderer({ width: 20, height: 5 });
			let trace = "";
			const show = (error: Error) => (trace = /App\\.svelte:\\d+:\\d+/.exec(error.stack!)![0]);
			const app = await render(App, { renderer: setup.renderer, props: { show } });
			${PRINT_FRAME}
			if (!process.versions.bun && process.env.NODE_ENV !== "production") console.log(trace);
		`,
		"App.svelte": [
			"<script>",
			"	let { size = 1, show } = $props();",
			"	let plain = 1;",
			"	const once = size;",
			'	const text = await Promise.resolve("awaited");',
			"</script>",
			"<text>",
			"	{text}",
			"	{plain} {once}",
			"</text>",
			"<text onMouseDown={() => (plain = 2)}>b{show(new Error()) && ''}</text>",
		].join("\n"),
	};
	const folder = appFolder(files);

	it.each([NODE, BUN].filter(({ command }) => command !== null))(
		"$name reads svelte.config.js, and shows places in the file as written",
		({ name, command, args }) => {
			const result = run(command!, [...args, "main.ts"], { cwd: folder });
			// Bun ignores the source map of a plugin's file.
			const trace = name === "Bun" ? "" : "App.svelte:11:46\n";
			expect(result.stdout).toBe(`awaited 1 1|b\n${trace}`);
			const warnings = result.errors.filter((line) => line.startsWith("  at "));
			expect(warnings).toEqual([`  at ${path.join(folder, "App.svelte")}:4:15`]);
			const production = run(command!, [...args, path.join(folder, "main.ts")], {
				cwd: plugin,
				env: { NODE_ENV: "production" },
			});
			expect(production).toMatchObject({ status: 0, errors: [] });
		},
		30_000,
	);

	it.each([NODE, BUN].filter(({ command }) => command !== null))(
		"$name reads svelte.config.js when the app is started by its folder",
		({ command, args }) => {
			const { stdout } = run(command!, [...args, "."], { cwd: folder });
			expect(stdout).toContain("awaited 1 1|b\n");
		},
		30_000,
	);
});
