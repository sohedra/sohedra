// The loaders, on the runtime each is for: the fixture app compiles through them, renders on
// OpenTUI's test renderer and updates, and `render` runs it on a real terminal renderer until it
// ends. Bun's runs only where Bun is installed; CI has a lane with it.

import { execFileSync, spawnSync } from "node:child_process";
import path from "node:path";
import { pathToFileURL } from "node:url";

import { describe, expect, it } from "vitest";

const root = path.resolve(import.meta.dirname, "../..");
const app = (file: string): string => path.join(root, "tests/fixtures/app", file);

const FRAMES = `┌──────────────────┐
│Count: 1          │
│- a               │
│- b               │
│Hello world       │
└──────────────────┘
---
┌──────────────────┐
│Count: 2          │
│- a               │
│- b               │
│- c               │
│Hello world       │
└──────────────────┘
`;

/** The environment an app starts with: Vitest's `NODE_ENV=test` would turn on Svelte's development build. */
const { NODE_ENV: _testEnvironment, ...environment } = process.env;

/** How each runtime runs a file through its loader. */
const RUNTIMES: { name: string; command: string | null; args: string[] }[] = [
	{
		name: "Node.js",
		command: process.execPath,
		args: [
			"--experimental-ffi",
			"--disable-warning=ExperimentalWarning",
			"--import",
			// `--import` takes a URL: Windows' `D:\…` path would read as the scheme `d:`.
			pathToFileURL(path.join(root, "src/build/node-hooks.ts")).href,
		],
	},
	{
		name: "Bun",
		command: findBun(),
		args: [
			"--preload",
			path.join(root, "src/build/bun-plugin.ts"),
			"--conditions=svelte-custom-renderer",
			"--conditions=development",
		],
	},
];

/**
 * What a run wrote to its error output, without Node's notices that FFI and type stripping are
 * experimental: OpenTUI's console repeats them, past `--disable-warning`.
 */
function errorsOf(output: string): string[] {
	return output
		.split(/\r?\n/)
		.filter((line) => line !== "" && !line.includes("is an experimental feature"));
}

/** Bun's path; null where it isn't installed, unless `REQUIRE_BUN` (CI's Bun lane) asks for it. */
function findBun(): string | null {
	try {
		return execFileSync("bun", ["--print", "process.execPath"], { encoding: "utf8" }).trim();
	} catch (error) {
		if (process.env["REQUIRE_BUN"] === "true") throw error;
		return null;
	}
}

describe.each(RUNTIMES)("on $name", ({ command, args }) => {
	it.runIf(command)(
		"a component renders, updates and unmounts",
		() => {
			const run = spawnSync(command!, [...args, app("main.ts")], {
				cwd: root,
				env: environment,
				encoding: "utf8",
			});
			expect(errorsOf(run.stderr)).toEqual([]);
			expect(run.status).toBe(0);
			expect(run.stdout).toBe(FRAMES);
		},
		30_000,
	);

	it.runIf(command).each([
		{ ending: "unmounting", flags: [] },
		{ ending: "its renderer being destroyed", flags: ["--destroy"] },
		{ ending: "a component that throws while it starts", flags: ["--throw"] },
	])(
		"an app on a real terminal renderer ends by $ending, and the process exits",
		({ flags }) => {
			const run = spawnSync(command!, [...args, app("cli.ts"), ...flags], {
				cwd: root,
				env: environment,
				encoding: "utf8",
				stdio: ["ignore", "pipe", "pipe"],
				timeout: 20_000,
			});
			expect(errorsOf(run.stderr)).toEqual([]);
			expect(run.status).toBe(0);
		},
		30_000,
	);

	it.runIf(command)(
		"runs Svelte's development build, whose errors carry their code",
		() => {
			const run = spawnSync(command!, [...args, path.join(root, "tests/fixtures/dev/main.ts")], {
				cwd: root,
				env: environment,
				encoding: "utf8",
			});
			expect(errorsOf(run.stderr)).toEqual([]);
			expect(run.stdout).toBe("state_unsafe_mutation\n");
		},
		30_000,
	);
});
