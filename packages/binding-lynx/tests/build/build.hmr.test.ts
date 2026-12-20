import { spawn } from "node:child_process";
import type { ChildProcess } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

import { afterAll, beforeAll, expect, it, rstest } from "@rstest/core";

import { BundlePage } from "../kit/kit-bundle.ts";
import type { LazySections } from "../kit/kit-bundle.ts";

// The server starts slowly on a busy machine.
rstest.setConfig({ testTimeout: 40_000 });

const PORT = "3061";
const PACKAGE = path.resolve(import.meta.dirname, "../..");

const MAIN = `
	import { mountPage } from "@sohedra/lynx-next";
	import "./app.css";
	import App from "./App.svelte";
	mountPage(App);
`;
const APP = `
	<script>
		import Child from "./Child.svelte";
		let taps = $state(0);
	</script>
	<view class="app" ontap={() => taps++}><text>App: {taps}</text></view>
	<Child />
	<text class="last">%last%</text>
	<style>.last { font-family: first-font }</style>
`;
const CHILD = `
	<script>
		import { name } from "./name.ts";
		let taps = $state(0);
	</script>
	<view class="child" ontap={() => taps++}><text>{name}: {taps}</text></view>
`;

/** Puts a file's text in the markup, as a preprocessor that reads other files. */
const CONFIG = `
	import fs from "node:fs";
	const file = new URL("./src/last.txt", import.meta.url);
	export default {
		preprocess: {
			markup: ({ content }) => ({
				code: content.replace("%last%", () => fs.readFileSync(file, "utf8")),
				dependencies: content.includes("%last%") ? [file.pathname] : [],
			}),
		},
	};
`;

let dir = "";
let server: ChildProcess;
let output = "";
let page: BundlePage;

function write(file: string, content: string): void {
	fs.writeFileSync(path.join(dir, "src", file), content);
}

function moduleWithRunes(name: string): string {
	return `const names = $state({ first: "${name}" as string }); export const name = names.first;`;
}

/** The texts on screen, in order. */
function texts(): string {
	return page.engine
		.markup()
		.replaceAll(/<[^>]*>/g, " ")
		.replaceAll(/\s+/g, " ")
		.trim();
}

/** The lazy bundles the dev server has, each by its address. */
function lazyBundles(): ReadonlyMap<string, LazySections> {
	const folder = `${output}.lazy`;
	const files = fs.existsSync(folder) ? fs.readdirSync(folder) : [];
	return new Map(
		files.map((file) => {
			// Boundary: `build-app.ts` wrote the encoder's options there.
			const { customSections } = JSON.parse(fs.readFileSync(path.join(folder, file), "utf8")) as {
				readonly customSections: LazySections;
			};
			const name = file.replace(/\.json$/, "");
			return [`http://127.0.0.1:${PORT}/lazy-bundle/${name}`, customSections];
		}),
	);
}

function openPage(): void {
	// Boundary: `build-app.ts` wrote the encoder's options there.
	const { lepusCode, manifest } = JSON.parse(fs.readFileSync(`${output}.json`, "utf8")) as {
		readonly lepusCode: { readonly root: string };
		readonly manifest: Readonly<Record<string, string>>;
	};
	page = new BundlePage({
		bundles: {
			get: (address) => lazyBundles().get(address),
			has: (address) => lazyBundles().has(address),
		},
	});
	page.run({
		mainThread: lepusCode.root,
		background: manifest["/.lynx/main/background.js"] ?? "",
	});
}

/** Loads the page again, as Lynx does when the dev client asks for it. */
function reopenPage(): void {
	page.close();
	openPage();
}

beforeAll(() => {
	dir = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), "sohedra-hmr-")));
	output = path.join(dir, "dist");
	fs.mkdirSync(path.join(dir, "src"));
	fs.mkdirSync(path.join(dir, "node_modules/@sohedra"), { recursive: true });
	fs.symlinkSync(PACKAGE, path.join(dir, "node_modules/@sohedra/lynx-next"));
	fs.symlinkSync(path.join(PACKAGE, "node_modules/svelte"), path.join(dir, "node_modules/svelte"));
	write("main.ts", MAIN);
	write("app.css", ".app { font-family: page-font }");
	write("last.txt", "Last");
	write("../svelte.config.js", CONFIG);
	write("App.svelte", APP);
	write("Child.svelte", CHILD);
	write("name.ts", `export const name = "Child";`);

	server = spawn(process.execPath, ["tests/build/build-app.ts", "development", output, dir, PORT], {
		cwd: PACKAGE,
		env: { ...process.env, NODE_ENV: "development" },
		stdio: "ignore",
	});
});

afterAll(() => {
	page?.close();
	server.kill();
	fs.rmSync(dir, { recursive: true, force: true });
});

// The tests below edit this page one after the other.
it("opens a page from the dev server", async () => {
	await expect.poll(() => fs.existsSync(`${output}.json`), { timeout: 30_000 }).toBe(true);
	openPage();
	page.send("app", "tap", {});
	page.send("child", "tap", {});
	await expect.poll(texts).toBe("App: 1 Child: 1 Last");
});

it("replaces an edited component and keeps the rest of the page", async () => {
	write("Child.svelte", CHILD.replace("{name}:", "Edited {name}:"));
	await expect.poll(texts, { timeout: 10_000 }).toBe("App: 1 Edited Child: 0 Last");

	page.send("child", "tap", {});
	await expect.poll(texts).toBe("App: 1 Edited Child: 1 Last");
});

it("puts edited CSS in place and keeps the component's state", async () => {
	write("App.svelte", APP.replace("first-font", "second-font"));
	await expect.poll(() => page.styleSheets, { timeout: 10_000 }).toHaveLength(1);
	expect(page.styleSheets[0]?.includes("second-font")).toBe(true);
	expect(texts()).toBe("App: 1 Edited Child: 1 Last");
});

it("puts an edited CSS file that the app's entry imports in place", async () => {
	write("app.css", ".app { font-family: new-font }");
	await expect
		.poll(() => page.styleSheets.at(-1)?.includes("new-font"), { timeout: 10_000 })
		.toBe(true);
	expect(texts()).toBe("App: 1 Edited Child: 1 Last");
	expect(page.asksForReload).toBe(false);
});

it("replaces a component when a module it imports is edited", async () => {
	write("name.ts", `export const name = "Moved";`);
	await expect.poll(texts, { timeout: 10_000 }).toBe("App: 1 Edited Moved: 0 Last");
});

it("replaces a component when a module with runes is edited", async () => {
	write("names.svelte.ts", moduleWithRunes("Shared"));
	write("name.ts", `export { name } from "./names.svelte.ts";`);
	await expect.poll(texts, { timeout: 10_000 }).toBe("App: 1 Edited Shared: 0 Last");

	write("names.svelte.ts", moduleWithRunes("Renamed"));
	await expect.poll(texts, { timeout: 10_000 }).toBe("App: 1 Edited Renamed: 0 Last");
});

it("goes on after a build that failed", async () => {
	write("Child.svelte", CHILD.replace("{taps}", "{taps"));
	await expect.poll(() => page.devServerMessages.at(-1), { timeout: 10_000 }).toContain("errors");
	expect(texts()).toBe("App: 1 Edited Renamed: 0 Last");

	write("Child.svelte", CHILD.replace("{name}:", "Fixed {name}:"));
	await expect.poll(texts, { timeout: 10_000 }).toBe("App: 1 Fixed Renamed: 0 Last");
});

it("gives an edited component the globals the page's script has", async () => {
	const script = "let taps = $state(0);";
	write("Child.svelte", CHILD.replace(script, `${script} queueMicrotask(() => { taps = 7; });`));
	await expect.poll(texts, { timeout: 10_000 }).toBe("App: 1 Renamed: 7 Last");
	expect(page.reported).toEqual([]);
});

it("replaces a component when a file its preprocessor read is edited", async () => {
	write("last.txt", "Final");
	await expect.poll(texts, { timeout: 10_000 }).toBe("App: 0 Renamed: 7 Final");
});

/** A child with a main-thread function that writes `title`, and the text `label` beside it. */
function childWithFunction(title: string, label: string): string {
	const imports = `import { show } from "./show.ts" with { runtime: "shared" };`;
	const listener = `main-thread:ontap={(event) => { "main thread"; show(event, "${title}"); }}`;
	return CHILD.replace("<script>", `<script>${imports}`)
		.replace("ontap=", `${listener} ontap=`)
		.replace("{name}:", `${label} {name}:`);
}

function moduleThatShows(attribute: string): string {
	return `export const show = (event: any, text: string): void => {
		event.currentTarget.setAttribute("${attribute}", text);
	};`;
}

function markupOnceTapped(): string {
	page.tap("child");
	return page.engine.markup();
}

function markupOnceReopened(): string {
	reopenPage();
	return markupOnceTapped();
}

/** Taps the child on the main thread until its function has written `expected`. */
async function childWrites(expected: string): Promise<void> {
	await expect.poll(markupOnceTapped, { timeout: 10_000 }).toContain(expected);
}

it("runs a new main-thread function, and keeps the rest of the page", async () => {
	page.send("app", "tap", {});
	await expect.poll(texts).toBe("App: 1 Renamed: 7 Final");
	write("show.ts", moduleThatShows("title"));
	write("Child.svelte", childWithFunction("one", "With"));
	await childWrites('title="one"');
	expect(texts()).toContain("App: 1 With Renamed:");
});

it("runs an edited main-thread function", async () => {
	write("Child.svelte", childWithFunction("two", "With"));
	await childWrites('title="two"');
	expect(texts()).toContain("App: 1 With Renamed:");
});

it("runs a main-thread function again when a module it imports is edited", async () => {
	write("show.ts", moduleThatShows("alt"));
	await childWrites('alt="two"');
	expect(texts()).toContain("App: 1 With Renamed:");
});

function moduleWithFunction(title: string): string {
	return `export const shown = (event: any): void => {
		"main thread";
		event.currentTarget.setAttribute("title", "${title}");
	};`;
}

it("runs an edited function of a module that isn't a component", async () => {
	write("shown.ts", moduleWithFunction("from a module"));
	const child = CHILD.replace("<script>", `<script>import { shown } from "./shown.ts";`);
	write("Child.svelte", child.replace("ontap=", "main-thread:ontap={shown} ontap="));
	await childWrites('title="from a module"');

	write("shown.ts", moduleWithFunction("edited"));
	await childWrites('title="edited"');
	expect(texts()).toContain("App: 1 Renamed:");
});

it("goes on after a component has both threads' code and its CSS edited at once", async () => {
	write("App.svelte", APP.replace("first-font", "third-font"));
	write("Child.svelte", childWithFunction("three", "Both"));
	await childWrites('alt="three"');
	await expect
		.poll(() => page.styleSheets.at(-1)?.includes("third-font"), { timeout: 10_000 })
		.toBe(true);
	expect(texts()).toContain("Both Renamed:");
	expect(page.asksForReload).toBe(false);
	expect(page.reported).toEqual([]);
});

it("loads the first lazy component of a running page, then replaces it when it is edited", async () => {
	write("Lazy.svelte", CHILD.replace("child", "lazy").replace("{name}", "Lazy"));
	const lazy = `{#await import("./Lazy.svelte") then { default: Lazy }}<Lazy />{/await}`;
	write("App.svelte", APP.replace("<Child />", `<Child />${lazy}`));
	await expect.poll(texts, { timeout: 10_000 }).toContain("Lazy: 0");

	const edited = childWithFunction("lazily", "Edited").replace('"child"', '"lazy"');
	write("Lazy.svelte", edited.replace("{name}", "Lazy"));
	await expect.poll(texts, { timeout: 10_000 }).toContain("Edited Lazy: 0");
	page.tap("lazy");
	expect(page.engine.markup()).toContain('alt="lazily"');
	expect(page.asksForReload).toBe(false);
	expect(page.reported).toEqual([]);
});

it("loads the page again when the main thread can't run the new code", async () => {
	const thrown = `if (typeof __CreatePage === "function") throw new Error("not here");`;
	write("show.ts", `${thrown} ${moduleThatShows("title")}`);
	await expect.poll(() => page.asksForReload, { timeout: 10_000 }).toBe(true);

	write("show.ts", moduleThatShows("title"));
	await expect.poll(markupOnceReopened, { timeout: 10_000 }).toContain('title="three"');
});

it("loads the page again for an edit of the app's entry", async () => {
	expect(page.asksForReload).toBe(false);
	write("main.ts", `${MAIN} export const edited = true;`);
	await expect.poll(() => page.asksForReload, { timeout: 10_000 }).toBe(true);
});
