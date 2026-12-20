import { execFile } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { promisify } from "node:util";

import { afterAll, beforeAll, expect, it } from "@rstest/core";

import { BundlePage } from "../kit/kit-bundle.ts";

const PACKAGE = path.resolve(import.meta.dirname, "../..");

const FILES = {
	"svelte.config.js": `
		export default {
			preprocess: {
				style: ({ content, attributes }) => {
					if (attributes.lang === "brand") return { code: content.replace("$brand", "teal") };
				},
			},
			compilerOptions: {
				runes: false,
				experimental: { async: true },
				warningFilter: ({ code }) => code !== "state_referenced_locally",
			},
		};
	`,
	"src/main.ts": `
		import { mountPage } from "@sohedra/lynx-next";
		import App from "./App.svelte";
		mountPage(App);
	`,
	"src/App.svelte": `
		<script>
			let { name = "loaded" } = $props();
			const first = name;
			const load = () => new Promise((done) => setTimeout(() => done(first), 0));
		</script>
		<svelte:boundary>
			<text class="brand">{await load()}</text>
			{#snippet pending()}<text>pending</text>{/snippet}
		</svelte:boundary>
		<style lang="brand">.brand { color: $brand }</style>
	`,
};

let dir = "";
let encoded = "";
let printed = "";

async function build(app: string): Promise<string> {
	const { stdout, stderr } = await promisify(execFile)(
		process.execPath,
		["tests/build/build-app.ts", "production", path.join(app, "dist"), app],
		{ cwd: PACKAGE, env: { ...process.env, NODE_ENV: "production", BUILD_CACHE: "on" } },
	);
	return stdout + stderr;
}

beforeAll(async () => {
	dir = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), "sohedra-config-")));
	for (const [file, content] of Object.entries(FILES)) {
		fs.mkdirSync(path.dirname(path.join(dir, file)), { recursive: true });
		fs.writeFileSync(path.join(dir, file), content);
	}
	fs.mkdirSync(path.join(dir, "node_modules/@sohedra"), { recursive: true });
	fs.symlinkSync(PACKAGE, path.join(dir, "node_modules/@sohedra/lynx-next"));
	fs.symlinkSync(path.join(PACKAGE, "node_modules/svelte"), path.join(dir, "node_modules/svelte"));
	printed = await build(dir);
	encoded = fs.readFileSync(path.join(dir, "dist.json"), "utf8");
}, 60_000);

afterAll(() => fs.rmSync(dir, { recursive: true, force: true }));

it("compiles with the config's options on both threads", async () => {
	// Boundary: `build-app.ts` wrote the encoder's options there.
	const { lepusCode, manifest } = JSON.parse(encoded) as {
		readonly lepusCode: { readonly root: string };
		readonly manifest: Readonly<Record<string, string>>;
	};
	const page = new BundlePage();
	page.run({
		mainThread: lepusCode.root,
		background: manifest["/.lynx/main/background.js"] ?? "",
	});

	expect(page.firstFrame).toContain("pending");
	await expect.poll(() => page.engine.markup()).toContain("loaded");
	expect(page.reported).toEqual([]);
	expect(printed).not.toContain("state_referenced_locally");
});

it("runs the config's preprocessors on a component's styles", () => {
	expect(encoded).toContain(`"name":"color","value":"teal"`);
});

it("says which option of the config it doesn't follow", () => {
	expect(printed).toContain("compilerOptions.runes is false");
});

it("fails for a config without a default export", async () => {
	const app = path.join(dir, "empty");
	fs.mkdirSync(path.join(app, "src"), { recursive: true });
	fs.writeFileSync(path.join(app, "src/main.ts"), "");
	fs.writeFileSync(path.join(app, "svelte.config.js"), "export const preprocess = [];");
	await expect(build(app)).rejects.toThrow("svelte.config.js has no default export");
}, 30_000);

it("builds again with an edited config, not from the cache", async () => {
	const config = path.join(dir, "svelte.config.js");
	fs.writeFileSync(config, FILES["svelte.config.js"].replace("teal", "navy"));
	await build(dir);
	expect(fs.readFileSync(path.join(dir, "dist.json"), "utf8")).toContain(`"value":"navy"`);
}, 30_000);

it("shows the place of an error in the component as the app wrote it", async () => {
	const line = `<text span-count={2} enable ontap={() => {}}>{$state.foo}</text>`;
	fs.writeFileSync(path.join(dir, "src/App.svelte"), `\n${line}`);
	const error: unknown = await build(dir).catch((reason: unknown) => reason);
	expect(String(error)).toContain(`src/App.svelte:2:${line.indexOf("{$state") + 1}`);
	expect(String(error)).toContain(`2: ${line}`);
	expect(String(error)).not.toContain("__sohedra");
}, 30_000);
