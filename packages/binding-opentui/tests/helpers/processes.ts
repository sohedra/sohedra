import { execFileSync, spawnSync } from "node:child_process";
import path from "node:path";
import { pathToFileURL } from "node:url";

export const packageFolder: string = path.resolve(import.meta.dirname, "../..");

/** The environment an app starts with: Vitest's `NODE_ENV=test` and `VITEST` are not an app's. */
const { NODE_ENV: _mode, VITEST: _vitest, ...appEnvironment } = process.env;
export const environment: NodeJS.ProcessEnv = appEnvironment;

/** How a runtime runs a file through its loader. */
export interface Runtime {
	name: string;
	/** Null where the runtime isn't installed. */
	command: string | null;
	args: string[];
}

export const NODE: Runtime = {
	name: "Node.js",
	command: process.execPath,
	args: [
		"--experimental-ffi",
		"--disable-warning=ExperimentalWarning",
		"--import",
		// `--import` takes a URL: Windows' `D:\…` path would read as the scheme `d:`.
		pathToFileURL(path.join(packageFolder, "src/build/node-hooks.ts")).href,
	],
};

export const BUN: Runtime = {
	name: "Bun",
	command: findBun(),
	args: ["--preload", path.join(packageFolder, "src/build/bun-plugin.ts")],
};

/** Bun's path; null where it isn't installed, unless `REQUIRE_BUN` asks for it. */
function findBun(): string | null {
	try {
		return execFileSync("bun", ["--print", "process.execPath"], { encoding: "utf8" }).trim();
	} catch (error) {
		if (process.env["REQUIRE_BUN"] === "true") throw error;
		return null;
	}
}

export interface Run {
	status: number | null;
	stdout: string;
	/** What it wrote to its error output, by line, without the runtime's notices. */
	errors: string[];
}

/** Runs a command to its end. */
export function run(
	command: string,
	args: string[],
	options: { cwd?: string; env?: NodeJS.ProcessEnv } = {},
): Run {
	const { status, stdout, stderr } = spawnSync(command, args, {
		cwd: options.cwd ?? packageFolder,
		env: { ...environment, ...options.env },
		encoding: "utf8",
		stdio: ["ignore", "pipe", "pipe"],
		timeout: 20_000,
	});
	return { status, stdout, errors: errorsOf(stderr) };
}

/** OpenTUI's console repeats Node's notices of what is experimental, past `--disable-warning`. */
function errorsOf(output: string): string[] {
	return output
		.split(/\r?\n/)
		.filter((line) => line !== "" && !line.includes("is an experimental feature"));
}
