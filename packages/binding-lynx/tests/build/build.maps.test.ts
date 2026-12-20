import { execFile } from "node:child_process";
import fs from "node:fs";
import { SourceMap } from "node:module";
import type { SourceMapPayload } from "node:module";
import os from "node:os";
import path from "node:path";
import { promisify } from "node:util";

import { afterAll, beforeAll, describe, expect, it } from "@rstest/core";

const PACKAGE = path.resolve(import.meta.dirname, "../..");

/** Each `MARK` is looked up in the scripts, and followed back to the file it is in here. */
const FILES: Readonly<Record<string, string>> = {
	"main.ts": `
import { mountPage } from "@sohedra/lynx-next";
import App from "./App.svelte";
mountPage(App);
`,
	"state.svelte.ts": `interface Options {
	readonly start: number;
}

export function counter({ start }: Options): { readonly count: number } {
	let count: number = $state(start);
	if (count > 5) throw new Error("MARK_MODULE");
	return {
		get count(): number {
			return count;
		},
	};
}
`,
	"move.ts": `import type { counter } from "./state.svelte.ts";

type Text = ReturnType<typeof counter> | string;

export const move = (event: { text: Text }): void => {
	"main thread";
	event.text = "MARK_MOVE";
};

export function after(): string {
	if (String(move).length < 0) throw new Error("MARK_AFTER");
	return "";
}
`,
	"NoScript.svelte": `<view
	id={[
		"MARK_VALUE",
	].join()}
	enable
	title="
		a {Math.random() + "MARK_PART"}
		b"
	span-count={2}>
	<text {...{
		title: "MARK_SPREAD",
	}}>{Math.random() + "MARK_TEXT"}</text>
</view>
<style>#a { color: red }</style>
`,
	"App.svelte": `<!-- $NOTICE -->
<script lang="ts">
	import { runOnBackground } from "@sohedra/lynx-next";
	import NoScript from "./NoScript.svelte";
	import { after, move } from "./move.ts";
	import { counter } from "./state.svelte.ts";

	function tap(event: { text: string }): void {
		"main thread";
		event.text = state.count + "MARK_TAP";
		runOnBackground(() => {
			state.add("MARK_GIVEN");
		})();
	}
	const state = counter({ start: 0 });
	function name(): string {
		return after() + state.count + "MARK_SCRIPT";
	}
</script>

<text enable ontap={() => { throw new Error("MARK_HANDLER"); }}>{name()}</text>
<view main-thread:ontap={tap} main-thread:onlongpress={move} />
<NoScript />
`,
};

const CONFIG = `
	const NOTICE = "\\n\\n\\n -->\\n<!-- ";
	const markup = ({ content, filename }) => {
		const at = content.indexOf("$NOTICE");
		if (at < 0) return;
		const lines = content.split("\\n").length;
		const mappings = "AAAA;;;;AAAA" + ";AACA".repeat(lines - 1);
		const map = { version: 3, sources: [filename], names: [], mappings };
		return { code: content.replace("$NOTICE", NOTICE), map };
	};
	export default { preprocess: { markup } };
`;

interface Artifact {
	readonly kind: string;
	readonly path: string;
	readonly debugSources: readonly { readonly map?: SourceMapPayload }[];
}

let dir = "";
let artifacts: readonly Artifact[] = [];

beforeAll(async () => {
	dir = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), "sohedra-maps-")));
	fs.mkdirSync(path.join(dir, "src"));
	fs.mkdirSync(path.join(dir, "node_modules/@sohedra"), { recursive: true });
	fs.symlinkSync(PACKAGE, path.join(dir, "node_modules/@sohedra/lynx-next"));
	fs.symlinkSync(path.join(PACKAGE, "node_modules/svelte"), path.join(dir, "node_modules/svelte"));
	fs.writeFileSync(path.join(dir, "svelte.config.js"), CONFIG);
	for (const [name, content] of Object.entries(FILES)) {
		fs.writeFileSync(path.join(dir, "src", name), content);
	}
	const output = path.join(dir, "dist");
	await promisify(execFile)(
		process.execPath,
		["tests/build/build-app.ts", "development", output, dir],
		{ cwd: PACKAGE, env: { ...process.env, NODE_ENV: "development", SOURCE_MAP: "full" } },
	);
	const metadata = fs.readFileSync(path.join(output, ".lynx/main/debug-metadata.json"), "utf8");
	// Boundary: Lynx's plugin for the debug metadata wrote it.
	({ artifacts } = JSON.parse(metadata) as { artifacts: readonly Artifact[] });
}, 60_000);

afterAll(() => fs.rmSync(dir, { recursive: true, force: true }));

/** `file:line` of each mark that the script `kind` has, by its map. */
function places(kind: string): Record<string, string> {
	const artifact = artifacts.find((each) => each.kind === kind);
	const payload = artifact?.debugSources.find(({ map }) => map !== undefined)?.map;
	if (artifact === undefined || payload === undefined) throw new Error(`No map of ${kind}.`);
	const map = new SourceMap(payload);
	const found: Record<string, string> = {};
	const script = fs.readFileSync(path.join(dir, "dist", artifact.path), "utf8");
	for (const [index, line] of script.split("\n").entries()) {
		const [mark] = /MARK_\w+/.exec(line) ?? [];
		if (mark !== undefined) {
			const entry = map.findEntry(index, line.indexOf(mark));
			if (!("originalSource" in entry)) throw new Error(`${mark} has no place.`);
			found[mark] = `${path.basename(entry.originalSource)}:${entry.originalLine + 1}`;
		}
	}
	return found;
}

/** The same, by the files themselves. */
function written(marks: readonly string[]): Record<string, string> {
	const entries = marks.map((mark) => {
		const [name, content] = Object.entries(FILES).find(([, text]) => text.includes(mark)) ?? [];
		const line = content?.split("\n").findIndex((text) => text.includes(mark)) ?? -1;
		return [mark, `${name}:${line + 1}`];
	});
	// Boundary: `Object.fromEntries` types an array's pairs as `any`.
	return Object.fromEntries(entries) as Record<string, string>;
}

describe("The source maps", () => {
	const rendered = [
		"MARK_AFTER",
		"MARK_MODULE",
		"MARK_VALUE",
		"MARK_PART",
		"MARK_SPREAD",
		"MARK_TEXT",
		"MARK_SCRIPT",
	];

	it("lead from the main thread's script to the lines the app wrote", () => {
		expect(places("main-thread")).toEqual(written([...rendered, "MARK_MOVE", "MARK_TAP"]));
	});

	it("lead from the background's script to the lines the app wrote", () => {
		expect(places("background")).toEqual(written([...rendered, "MARK_HANDLER", "MARK_GIVEN"]));
	});

	it.each(["main-thread", "background"])("hold the app's files as written in the %s's", (kind) => {
		const artifact = artifacts.find((each) => each.kind === kind);
		const map = artifact?.debugSources.find((each) => each.map !== undefined)?.map;
		const contents = new Map(
			map?.sources.map((source, index) => [path.basename(source ?? ""), map.sourcesContent[index]]),
		);
		expect(contents.get("App.svelte")).toBe(FILES["App.svelte"]);
		expect(contents.get("move.ts")).toBe(FILES["move.ts"]);
		expect(contents.get("state.svelte.ts")).toBe(FILES["state.svelte.ts"]);
		// Without its CSS, whose edits must not change the script.
		expect(contents.get("NoScript.svelte")).toBe(FILES["NoScript.svelte"]?.split("<style>")[0]);
	});
});
