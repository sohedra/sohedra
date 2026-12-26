import { afterAll, beforeAll, expect, it } from "@rstest/core";

import { TestApp } from "../helpers/test-app.ts";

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
		import { mountPage } from "@sohedra/svelte-lynx";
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

const CACHED = { BUILD_CACHE: "on" };

// The tests below go on with this app one after the other.
const app = new TestApp(FILES);
let printed = "";

beforeAll(async () => {
	printed = await app.build("production", CACHED);
});

afterAll(() => app.remove());

it("compiles with the config's options on both threads", async () => {
	const page = app.openPage();
	expect(page.firstFrame).toContain("pending");
	await expect.poll(() => page.engine.markup()).toContain("loaded");
	expect(page.reported).toEqual([]);
	expect(printed).not.toContain("state_referenced_locally");
});

it("runs the config's preprocessors on a component's styles", () => {
	expect(app.encoded).toContain(`"name":"color","value":"teal"`);
});

it("says which option of the config it doesn't follow", () => {
	expect(printed).toContain("compilerOptions.runes is false");
});

it("fails for a config without a default export", async () => {
	const empty = new TestApp({
		"src/main.ts": "",
		"svelte.config.js": "export const preprocess = [];",
	});
	await expect(empty.build()).rejects.toThrow("svelte.config.js has no default export");
	empty.remove();
});

it("fails for the web, which has a bundle format of its own", async () => {
	const web = new TestApp({ "src/main.ts": "" });
	await expect(web.build("production", { ENVIRONMENT: "web" })).rejects.toThrow(
		"@sohedra/svelte-lynx doesn't build for the web",
	);
	web.remove();
});

it("builds again with an edited config, not from the cache", async () => {
	app.write("svelte.config.js", FILES["svelte.config.js"].replace("teal", "navy"));
	await app.build("production", CACHED);
	expect(app.encoded).toContain(`"value":"navy"`);
});

it("shows the place of an error in the component as the app wrote it", async () => {
	const line = `<text span-count={2} enable ontap={() => {}}>{$state.foo}</text>`;
	app.write("src/App.svelte", `\n${line}`);
	const error: unknown = await app.build("production", CACHED).catch((reason: unknown) => reason);
	expect(String(error)).toContain(`src/App.svelte:2:${line.indexOf("{$state") + 1}`);
	expect(String(error)).toContain(`2: ${line}`);
	expect(String(error)).not.toContain("__sohedra");
});
